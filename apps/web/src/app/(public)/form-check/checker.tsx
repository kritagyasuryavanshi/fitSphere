'use client';

import { Tag } from '@fitsphere/ui';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/layout/icons';
import { analyse, type Finding, type Frame, type Movement, type MovementInfo, type Point, type Report } from '@/lib/form-check';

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

/** 8.5 seconds as "0:08". */
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** "Depth: 1 of 3 reps stopped short." as ["Depth", "1 of 3 reps stopped short."]. */
const split = (f: Finding) => {
  const i = f.text.indexOf(':');
  return [f.text.slice(0, i), f.text.slice(i + 1).trim()] as const;
};

/** Seek and wait for the frame, so each detection reads the right moment. A browser may skip `seeked` for a no-op seek, hence the timer. */
function seek(video: HTMLVideoElement, t: number) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 3000);
    video.addEventListener('seeked', () => (clearTimeout(timer), resolve()), { once: true });
    video.currentTime = t;
  });
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="m-0 flex items-center gap-3 text-[20px] font-semibold">
        <span aria-hidden="true" className="inline-flex size-8 flex-none items-center justify-center rounded-pill bg-ink text-[15px] text-paper">
          {n}
        </span>
        {title}
      </h2>
      {children}
    </div>
  );
}

/** list: the movements this person may pick (movementsFor), so admins also get the ones waiting for calibration. */
export function Checker({ initial, list }: { initial?: Movement; list: MovementInfo[] }) {
  const [movement, setMovement] = useState<Movement>(initial ?? 'squat');
  const [src, setSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [ratio, setRatio] = useState(9 / 16);
  const [state, setState] = useState<State>({ step: 'idle' });
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const frames = useRef<Frame[]>([]);

  useEffect(() => () => void (src && URL.revokeObjectURL(src)), [src]);
  // On a phone the results sit below the video, out of sight: bring them up when they arrive.
  useEffect(() => {
    if (state.step === 'done') document.getElementById('result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [state.step]);

  function choose(file: File | undefined) {
    if (!file) return;
    setSrc(URL.createObjectURL(file));
    setFileName(file.name);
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
      setState({ step: 'done', report: analyse(movement, out, v.videoWidth / v.videoHeight), cut: v.duration > MAX_SECONDS });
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
  const percent = state.step === 'reading' ? state.done : state.step === 'loading' ? 0 : null;
  const info = list.find((m) => m.id === movement)!;
  const name = info.name;

  return (
    <div className="flex flex-col gap-12">
      <Step n={1} title="Pick the movement">
        <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0" disabled={busy}>
          <legend className="sr-only">Movement</legend>
          {list.map((m) => (
            <label
              key={m.id}
              className={`inline-flex min-h-12 cursor-pointer items-center rounded-pill px-6 text-[16px] font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-disabled:cursor-not-allowed ${m.id === movement ? 'bg-ink text-paper' : 'border border-line-strong hover:border-ink'}`}
            >
              <input
                type="radio"
                name="movement"
                value={m.id}
                checked={m.id === movement}
                onChange={() => {
                  setMovement(m.id);
                  if (state.step === 'done') setState({ step: 'done', report: analyse(m.id, frames.current, ratio), cut: state.cut });
                }}
                className="sr-only"
              />
              {m.name}
              {m.calibrated ? null : <span className="ml-2 text-[12px] font-normal opacity-70">Not calibrated</span>}
            </label>
          ))}
        </fieldset>
      </Step>

      <Step n={2} title="Add your video">
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="How to film">
<<<<<<< HEAD
          {[info.camera === 'front' ? 'Facing the camera' : 'Side on to the camera', '2 to 3 metres away', 'Whole body in frame', info.hold ? 'Hold 10 to 30 seconds' : '2 to 5 reps'].map((tip) => (
=======
          {[info.camera === 'front' ? 'Facing the camera' : 'Side on to the camera', '2 to 3 metres away', 'Whole body in frame', '2 to 5 reps'].map((tip) => (
>>>>>>> origin/main
            <li key={tip}>
              <Tag>{tip}</Tag>
            </li>
          ))}
        </ul>
        <label
          htmlFor="form-video"
          className={`group flex cursor-pointer items-center gap-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-disabled:cursor-not-allowed ${
            src ? 'self-start rounded-pill border border-line-strong py-2 pl-2 pr-6 hover:border-ink' : 'min-h-[168px] flex-col justify-center border-2 border-dashed border-line-strong bg-mist p-8 text-center hover:border-ink'
          }`}
        >
          <input ref={input} id="form-video" type="file" accept="video/*" disabled={busy} onChange={(e) => choose(e.target.files?.[0])} className="sr-only" />
          <span aria-hidden="true" className={`inline-flex flex-none items-center justify-center rounded-pill bg-ink text-paper ${src ? 'size-10' : 'size-14'}`}>
            <Icon name="play" size={src ? 20 : 26} />
          </span>
          {src ? (
            <span className="flex min-w-0 flex-col">
              <span className="max-w-[40ch] truncate text-[15px] font-medium">{fileName}</span>
              <span className="text-[14px] text-muted underline underline-offset-4">Change video</span>
            </span>
          ) : (
            <span className="flex flex-col gap-1">
              <span className="text-[20px] font-semibold">Choose a video</span>
              <span className="text-[15px] text-ink-soft">Film now, or pick one from your phone. Up to 60 seconds.</span>
            </span>
          )}
        </label>
      </Step>

      {src ? (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-12">
          <div className="flex flex-col gap-4 lg:sticky lg:top-24">
            {/* The box takes the video's own shape, so the skeleton on the canvas lines up with the body. */}
            <div className="relative mx-auto w-full overflow-hidden bg-ink" style={{ aspectRatio: ratio, maxWidth: `calc(70svh * ${ratio})` }}>
              <video
                ref={video}
                src={src}
                muted
                playsInline
                controls={!busy}
                preload="metadata"
                onLoadedMetadata={(e) => e.currentTarget.videoWidth && setRatio(e.currentTarget.videoWidth / e.currentTarget.videoHeight)}
                className="block size-full"
                aria-label="Your video"
              />
              <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
              {percent !== null ? (
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-paper/25">
                  <div className="h-full bg-volt transition-[width] duration-300" style={{ width: `${percent}%` }} />
                </div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={run}
              disabled={busy}
              className="inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-pill bg-volt px-6 text-[18px] font-semibold text-ink transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:translate-y-px disabled:cursor-not-allowed disabled:opacity-70"
            >
              {state.step === 'loading' ? 'Loading the checker…' : state.step === 'reading' ? `Reading your video… ${state.done}%` : state.step === 'done' ? 'Check again' : 'Check my form'}
            </button>
          </div>

          <div aria-live="polite" className="flex flex-col gap-6">
            {state.step === 'idle' ? (
              <div className="flex flex-col gap-2 bg-mist p-6">
                <p className="m-0 text-[18px] font-semibold">Ready when you are</p>
                <p className="m-0 text-[16px] text-ink-soft">Press Check my form. The checker reads your {name.toLowerCase()} {info.hold ? 'second by second' : 'rep by rep'}, in about 10 to 30 seconds.</p>
              </div>
            ) : null}
            {busy ? (
              <div className="flex flex-col gap-2 bg-mist p-6">
                <p className="m-0 font-display text-[64px] uppercase leading-[0.9]">{percent ?? 0}%</p>
                <p className="m-0 text-[16px] text-ink-soft">{state.step === 'loading' ? 'Loading the checker. The first run downloads it once.' : 'Tracking your joints, frame by frame.'}</p>
              </div>
            ) : null}
            {state.step === 'failed' ? <p className="m-0 bg-danger-soft p-6 text-[16px] text-danger">The checker could not run. Check your connection, then try again. An older phone may not support it.</p> : null}
            {state.step === 'done' ? (
              'error' in state.report ? (
                <p className="m-0 bg-mist p-6 text-[16px]">{state.report.error}</p>
              ) : (
                <Results report={state.report} name={name} cut={state.cut} show={show} again={() => input.current?.click()} />
              )
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Results({ report, name, cut, show, again }: { report: Exclude<Report, { error: string }>; name: string; cut: boolean; show: (t: number) => void; again: () => void }) {
  const faults = report.findings.filter((f) => !f.ok);
  const wins = report.findings.filter((f) => f.ok);
  return (
    <section aria-labelledby="result" className="flex flex-col gap-10">
      <div className="flex flex-col gap-6 bg-ink p-6 text-paper md:p-8">
        <div className="flex items-end gap-4">
          <p className="m-0 font-display text-[88px] uppercase leading-[0.8] md:text-[112px]">
            {report.good}
            <span className="text-faint">/{report.reps}</span>
          </p>
          <div className="flex flex-col gap-1 pb-1">
            <h2 id="result" className="m-0 text-[20px] font-semibold">
              {report.hold ? 'Seconds in good position' : `Clean ${report.good === 1 ? 'rep' : 'reps'}`}
            </h2>
            <p className="m-0 text-[15px] text-faint">
              {report.hold ? `${report.reps} seconds of ${name.toLowerCase()} held` : `${report.reps} ${name.toLowerCase()} ${report.reps === 1 ? 'rep' : 'reps'} found`}
            </p>
          </div>
        </div>
        {/* A hold has no reps: the seconds above and the findings below say it all. */}
        {report.hold ? null : <RepGrid report={report} show={show} />}
      </div>


      {faults.length ? (
        <div className="flex flex-col gap-4">
          <h3 className="m-0 text-[24px] font-semibold">What to fix</h3>
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {faults.map((f) => {
              const [label, cue] = split(f);
              return (
                <li key={f.text} className="flex flex-col gap-4 bg-warning-soft p-5 md:p-6">
                  <div className="flex flex-wrap items-center gap-3">
                    <h4 className="m-0 text-[20px] font-semibold">{label}</h4>
                    {f.reps?.length ? <Tag variant="warning">{`${f.reps.length === 1 ? 'Rep' : 'Reps'} ${f.reps.join(', ')}`}</Tag> : null}
                    {f.t !== undefined ? (
                      <button
                        type="button"
                        onClick={() => show(f.t!)}
                        aria-label={`Show me: ${label}`}
                        className="ml-auto inline-flex min-h-11 items-center rounded-pill border border-ink px-5 text-[15px] font-medium hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        Show me
                      </button>
                    ) : null}
                  </div>
                  <p className="m-0 text-[17px] leading-[1.5]">{cue}</p>
                  {f.tip ? (
                    <div className="flex flex-col gap-1 bg-paper p-4">
                      <p className="m-0 text-[14px] font-semibold text-warning">How to improve</p>
                      <p className="m-0 text-[16px] leading-[1.5]">{f.tip}</p>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {wins.length ? (
        <div className="flex flex-col gap-4">
          <h3 className="m-0 text-[24px] font-semibold">What went well</h3>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {wins.map((f) => {
              const [label, text] = split(f);
              return (
                <li key={f.text} className="flex items-start gap-3 text-[16px] leading-[1.5]">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 size-6 flex-none rounded-pill bg-success-soft p-1 text-success" fill="none" stroke="currentColor" strokeWidth={3}>
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                  <span>
                    <span className="font-semibold">{label}.</span> {text}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-4 border-t border-line pt-6">
        <button type="button" onClick={again} className="inline-flex min-h-12 items-center rounded-pill bg-ink px-7 text-[16px] font-medium text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          Check another video
        </button>
        {cut ? <p className="m-0 text-[14px] text-muted">Only the first {MAX_SECONDS} seconds were checked.</p> : null}
      </div>
    </section>
  );
}

function RepGrid({ report, show }: { report: Exclude<Report, { error: string }>; show: (t: number) => void }) {
  return (
    <>
        <ol className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-2 p-0">
          {report.perRep.map((r) => (
            <li key={r.n}>
              <button
                type="button"
                onClick={() => show(r.t)}
                aria-label={`Show me rep ${r.n}: ${r.faults.length ? `fix ${r.faults.join(' and ')}` : 'good'}`}
                className={`flex w-full flex-col items-start gap-1 p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper ${
                  r.faults.length ? 'border border-paper/30 hover:border-paper' : 'bg-volt text-ink hover:bg-paper'
                }`}
              >
                <span className="flex w-full items-center justify-between text-[13px] font-medium opacity-80">
                  Rep {r.n}
                  <span className="tabular-nums">{clock(r.t)}</span>
                </span>
                <span className="text-[17px] font-semibold">{r.faults.length ? r.faults.join(', ') : 'Good'}</span>
                <span className="flex flex-col text-[13px] tabular-nums opacity-80">
                  <span>
                    {report.joint} {r.angle}°
                  </span>
                  <span className="flex flex-wrap gap-x-2">
                    {report.phaseNames.map((p, i) => (
                      <span key={p} className="whitespace-nowrap">
                        {p} {r.phases[i]!.toFixed(1)} s
                      </span>
                    ))}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="m-0 text-[14px] text-faint">Tap a rep to see it on your video. The angle is your {report.joint.toLowerCase()} at the turning point; the seconds are how long each half of the rep took.</p>
    </>
  );
}
