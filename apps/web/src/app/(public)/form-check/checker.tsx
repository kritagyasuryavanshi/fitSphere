'use client';

import { useEffect, useRef, useState } from 'react';
import { analyse, type Frame, type Movement, movements, type Point, type Report } from '@/lib/form-check';

// shortcut: the WASM runtime and the model load from public CDNs (pinned versions); self-host them if a CDN is blocked.
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const FPS = 10;
const MAX_SECONDS = 60;
// Shoulders, arms, torso and legs: the joints the rules read.
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]] as const;

type State = { step: 'idle' } | { step: 'loading' } | { step: 'reading'; done: number } | { step: 'done'; report: Report; cut: boolean } | { step: 'failed' };

function draw(canvas: HTMLCanvasElement | null, pose: Point[] | null) {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!pose) return;
  ctx.lineWidth = Math.max(3, canvas.width / 150);
  ctx.strokeStyle = '#d4ff00';
  ctx.fillStyle = '#e5142a';
  for (const [a, b] of BONES) {
    const p = pose[a]!;
    const q = pose[b]!;
    if ((p.visibility ?? 1) < 0.5 || (q.visibility ?? 1) < 0.5) continue;
    ctx.beginPath();
    ctx.moveTo(p.x * canvas.width, p.y * canvas.height);
    ctx.lineTo(q.x * canvas.width, q.y * canvas.height);
    ctx.stroke();
  }
  for (const i of new Set(BONES.flat())) {
    const p = pose[i]!;
    if ((p.visibility ?? 1) < 0.5) continue;
    ctx.beginPath();
    ctx.arc(p.x * canvas.width, p.y * canvas.height, ctx.lineWidth * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Seek and wait for the frame, so each detection reads the right moment. A browser may skip `seeked` for a no-op seek, hence the timer. */
function seek(video: HTMLVideoElement, t: number) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 3000);
    video.addEventListener('seeked', () => (clearTimeout(timer), resolve()), { once: true });
    video.currentTime = t;
  });
}

export function Checker({ initial }: { initial?: Movement }) {
  const [movement, setMovement] = useState<Movement>(initial ?? 'squat');
  const [src, setSrc] = useState<string | null>(null);
  const [state, setState] = useState<State>({ step: 'idle' });
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frames = useRef<Frame[]>([]);

  useEffect(() => () => void (src && URL.revokeObjectURL(src)), [src]);

  function choose(file: File | undefined) {
    if (!file) return;
    setSrc(URL.createObjectURL(file));
    setState({ step: 'idle' });
    frames.current = [];
    draw(canvas.current, null);
  }

  async function run() {
    const v = video.current;
    if (!v) return;
    setState({ step: 'loading' });
    let marker: import('@mediapipe/tasks-vision').PoseLandmarker | undefined;
    try {
      const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
      const files = await FilesetResolver.forVisionTasks(WASM);
      const make = (delegate: 'GPU' | 'CPU') => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numPoses: 1 });
      // Some phones and browsers have no usable GPU path; the CPU is slower but works.
      marker = await make('GPU').catch(() => make('CPU'));
      v.pause();
      if (canvas.current) Object.assign(canvas.current, { width: v.videoWidth, height: v.videoHeight });
      const end = Math.min(v.duration, MAX_SECONDS);
      const out: Frame[] = [];
      for (let i = 0; i / FPS <= end; i++) {
        const t = i / FPS;
        await seek(v, t);
        const pose = marker.detectForVideo(v, Math.round(t * 1000)).landmarks[0] ?? null;
        out.push({ t, pose });
        draw(canvas.current, pose);
        if (i % 5 === 0) setState({ step: 'reading', done: Math.round((t / end) * 100) });
      }
      frames.current = out;
      setState({ step: 'done', report: analyse(movement, out), cut: v.duration > MAX_SECONDS });
    } catch (e) {
      console.error('form check failed', e);
      setState({ step: 'failed' });
    } finally {
      marker?.close();
    }
  }

  async function show(t: number) {
    const v = video.current;
    if (!v) return;
    await seek(v, t);
    const nearest = frames.current.reduce<Frame | null>((best, f) => (!best || Math.abs(f.t - t) < Math.abs(best.t - t) ? f : best), null);
    draw(canvas.current, nearest?.pose ?? null);
    v.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  const busy = state.step === 'loading' || state.step === 'reading';

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0" disabled={busy}>
        <legend className="mb-3 text-[16px] font-medium">1. Pick the movement</legend>
        {movements.map((m) => (
          <label key={m.id} className={`inline-flex min-h-11 cursor-pointer items-center rounded-pill px-5 text-[16px] font-medium has-focus-visible:outline-2 ${m.id === movement ? 'bg-ink text-paper' : 'border border-line-strong'}`}>
            <input type="radio" name="movement" value={m.id} checked={m.id === movement} onChange={() => {
                setMovement(m.id);
                if (state.step === 'done') setState({ step: 'done', report: analyse(m.id, frames.current), cut: state.cut });
              }} className="sr-only" />
            {m.name}
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col gap-3">
        <label htmlFor="form-video" className="text-[16px] font-medium">2. Film or choose a video</label>
        <p className="m-0 text-[15px] text-ink-soft">Stand side on to the camera, 2 to 3 metres away, whole body in frame. Do 2 to 5 reps.</p>
        <input id="form-video" type="file" accept="video/*" disabled={busy} onChange={(e) => choose(e.target.files?.[0])} className="text-[15px] file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-pill file:border-0 file:bg-ink file:px-5 file:text-[16px] file:font-medium file:text-paper" />
      </div>

      {src ? (
        <div className="relative w-full max-w-[560px] self-start bg-ink">
          <video ref={video} src={src} muted playsInline controls={!busy} preload="metadata" className="block h-auto w-full" aria-label="Your video" />
          <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
        </div>
      ) : null}

      {src ? (
        <button type="button" onClick={run} disabled={busy} className="inline-flex min-h-12 items-center self-start rounded-pill bg-volt px-6 text-[17px] font-semibold text-ink disabled:opacity-60">
          {state.step === 'loading' ? 'Loading the checker…' : state.step === 'reading' ? `Reading your video… ${state.done}%` : '3. Check my form'}
        </button>
      ) : null}

      <div aria-live="polite">
        {state.step === 'failed' ? <p className="m-0 bg-danger-soft p-4 text-[16px] text-danger">The checker could not run. Check your connection, then try again. An older phone may not support it.</p> : null}
        {state.step === 'done' ? (
          'error' in state.report ? (
            <p className="m-0 bg-mist p-4 text-[16px]">{state.report.error}</p>
          ) : (
            <section aria-labelledby="result" className="flex flex-col gap-4">
              <h2 id="result" className="m-0 text-[24px] font-semibold">
                {state.report.reps} {state.report.reps === 1 ? 'rep' : 'reps'} found
              </h2>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {state.report.findings.map((f) => (
                  <li key={f.text} className={`flex flex-wrap items-start gap-3 p-4 text-[16px] leading-[1.5] ${f.ok ? 'bg-success-soft' : 'bg-warning-soft'}`}>
                    <span className="font-semibold">{f.ok ? 'Good' : 'Fix'}</span>
                    <span className="min-w-0 flex-1">{f.text}</span>
                    {f.t !== undefined ? (
                      <button type="button" onClick={() => show(f.t!)} className="min-h-11 font-medium underline underline-offset-4">
                        Show me
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
              {state.cut ? <p className="m-0 text-[14px] text-muted">Only the first {MAX_SECONDS} seconds were checked.</p> : null}
            </section>
          )
        ) : null}
      </div>
    </div>
  );
}
