import {
  analyse,
  trimIdle,
  inFrame,
  type Frame,
  type Movement,
  type Report,
  type SamplingAudit,
  type RepWindow,
} from './form-check';
import { background, playSamples, poorCoverage } from './recorded-check';

type Backend = 'GPU' | 'CPU';
let preferred: Backend | undefined;
export function winner(cpu: number, gpu: number): Backend {
  return gpu < cpu * 0.9 ? 'GPU' : 'CPU';
}

// Never feed timing probes to scoring. Terminate each probe before allocating another model.
export async function selectBackend(signal: AbortSignal, capture: () => ImageBitmap) {
  if (preferred) return preferred;
  async function time(delegate: Backend) {
    const probe = background(signal, delegate);
    try {
      await probe.send();
      await probe.send(capture(), 0);
      const times: number[] = [];
      let visible = 0;
      for (let i = 1; i <= 3; i++) {
        const t = performance.now();
        if (await probe.send(capture(), i * 100)) visible++;
        times.push(performance.now() - t);
      }
      return { ms: times.sort((a, b) => a - b)[1]!, visible };
    } catch {
      signal.throwIfAborted();
      return { ms: Infinity, visible: 0 };
    } finally {
      probe.close();
    }
  }
  const cpu = await time('CPU');
  signal.throwIfAborted();
  const gpu = await time('GPU');
  signal.throwIfAborted();
  if (!isFinite(cpu.ms) && !isFinite(gpu.ms)) throw Error('No worker backend');
  preferred =
    cpu.visible === gpu.visible ? winner(cpu.ms, gpu.ms) : cpu.visible > gpu.visible ? 'CPU' : 'GPU';
  return preferred;
}
export function forgetBackend() {
  preferred = undefined;
}

export function recheckWindows(audit: SamplingAudit, end: number) {
  const ranges: { start: number; stop: number }[] = [];
  for (const w of audit.windows) {
    if (!w.reason) continue;
    const start = Math.max(0, w.from - 0.45),
      stop = Math.min(end, w.to + 0.45);
    const last = ranges.at(-1);
    if (last && start <= last.stop) last.stop = stop;
    else ranges.push({ start, stop });
  }
  return ranges;
}

export async function resample(
  v: HTMLVideoElement,
  signal: AbortSignal,
  backend: Backend,
  capture: () => ImageBitmap,
  ranges: ReturnType<typeof recheckWindows>,
  fps: number,
  seek: (v: HTMLVideoElement, t: number) => Promise<boolean>,
) {
  const fresh: Frame[] = [];
  const cancel = new AbortController();
  const abort = () => cancel.abort();
  signal.throwIfAborted();
  signal.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, 14500);
  try {
    // One fresh tracker per contiguous interval, with a short lead-in.
    for (const { start, stop } of ranges) {
      cancel.signal.throwIfAborted();
      if (!(await seek(v, start))) break;
      cancel.signal.throwIfAborted();
      const tracker = background(cancel.signal, backend);
      try {
        await tracker.send();
        cancel.signal.throwIfAborted();
        await playSamples(
          v,
          stop,
          fps,
          cancel.signal,
          async (t) => {
            const pose = await tracker.send(capture(), Math.round(1000 * t));
            fresh.push({ t, pose });
          },
          { from: start, limit: 0.75 },
        );
      } finally {
        tracker.close();
      }
    }
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
    v.pause();
  }
  return fresh;
}

function sameRep(a: RepWindow, b: RepWindow, step: number) {
  const tolerance = Math.min(0.15, step * 1.5, (a.to - a.from) * 0.2);
  return (
    Math.abs(a.turn - b.turn) <= tolerance &&
    Math.abs(a.from - b.from) <= tolerance &&
    Math.abs(a.to - b.to) <= tolerance
  );
}

// Accept only independently observed repetitions with matching timestamps. Never infer a missing pose.
export function recover(
  m: Movement,
  raw: Frame[],
  aspect: number,
  end: number,
  first: SamplingAudit,
  before: Report,
  fresh: Frame[],
) {
  const repeat: SamplingAudit = { step: first.step, windows: [], strictRange: first.strictRange ?? false };
  const independent = analyse(m, fresh, aspect, repeat);
  if ('error' in independent || repeat.side !== first.side) return;
  const eligible = first.windows.filter(
    (w) => w.reason && repeat.windows.filter((b) => !b.reason && sameRep(w, b, first.step)).length === 1,
  );
  if (!eligible.length) return;
  const frames = raw.slice();
  for (const f of fresh) {
    if (!inFrame(m, f.pose) || !eligible.some((w) => f.t > w.from && f.t < w.to)) continue;
    const idx = frames.findIndex((x) => x.t >= f.t);
    if (idx <= 0) continue;
    const next = frames[idx]!,
      prev = frames[idx - 1]!;
    const nearest = next.t - f.t < f.t - prev.t ? idx : idx - 1;
    // Replace an untracked frame only at the same media time. Keep every reliable original.
    if (Math.abs(frames[nearest]!.t - f.t) < 0.001 && !frames[nearest]!.pose) frames[nearest] = f;
    else if (Math.min(next.t - f.t, f.t - prev.t) >= first.step * 0.65 && next.t - prev.t >= first.step * 1.6)
      frames.splice(idx, 0, f);
  }
  if (poorCoverage(m, frames, end)) return;
  const final: SamplingAudit = { step: first.step, windows: [], strictRange: first.strictRange ?? false };
  const report = analyse(m, trimIdle(m,frames), aspect, final);
  if ('error' in report || first.side !== final.side || first.windows.length !== final.windows.length) return;
  const recovered: number[] = [];
  for (const [i, a] of first.windows.entries()) {
    const b = final.windows[i]!;
    if (!sameRep(a, b, first.step) || (!a.reason && b.reason)) return;
    if (a.reason && !b.reason) {
      if (!eligible.includes(a)) return;
      recovered.push(a.n);
    }
  }
  if (!recovered.length) return;
  if (!('error' in before)) {
    for (const p of before.perRep) {
      const q = report.perRep.find((x) => x.n === p.n);
      if (
        !q ||
        p.t !== q.t ||
        p.from !== q.from ||
        p.to !== q.to ||
        p.angle !== q.angle ||
        p.faults.join('|') !== q.faults.join('|')
      )
        return;
    }
  }
  return { frames, report, recovered, audit: final };
}

export function diagnostics(audit: SamplingAudit) {
  return audit.windows
    .filter((w) => w.reason)
    .map(
      (w) =>
        'Rep ' +
        w.n +
        (w.reason === 'sampling' ? ' had too few video samples.' : ' had gaps in joint tracking.'),
    )
    .join(' ');
}
