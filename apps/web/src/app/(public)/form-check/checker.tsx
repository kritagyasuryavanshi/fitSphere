'use client';

import {selectBackend,forgetBackend,diagnostics,recover,recheckWindows,resample} from '@/lib/adaptive-video';
import type {SamplingAudit} from '@/lib/form-check';
import { background, appleMobile, missingVideo, playSamples, readClip, recordedSetup, seek, seekSamples, targetFps, poorCoverage } from '@/lib/recorded-check';
import { Tag } from '@fitsphere/ui';
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Icon } from '@/components/layout/icons';
import { FIRST_HINT, positionHint, readiness } from '@/lib/live-ready';
import { analyse, CHECKER_VERSION, faultsOf, inFrame, liveCount,type Finding, type Frame, type Movement, type MovementInfo, type Point, type Report, type RepResult, setupCheck, trimIdle } from '@/lib/form-check';
import { type Attempt, attemptOf, canAdvise, compareAttempts, failureText, labelOf, limitsOf, priority, rawChecks, setupCues, timeline, viewOf } from '@/lib/form-check-feedback';

// shortcut: the WASM runtime and the model load from public CDNs (pinned versions); self-host them if a CDN is blocked.
const LOCAL_WASM = '/form-engine-1.3.0';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const MODEL_NAME = 'pose_landmarker_lite/float16/1';
const MAX_SECONDS = 60;
// A file selected before React attaches onChange cannot be replayed reliably.
const subscribeHydration = () => () => {};
const browserReady = () => true;
const serverReady = () => false;
// Shoulders, arms, torso and legs: the joints the rules read.
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]] as const;

/** The pose model, on the GPU where the phone has a usable one, else the CPU (slower, but it works). */
async function loadMarker(wasm = WASM) {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
  const files = await FilesetResolver.forVisionTasks(wasm);
  const make = (delegate: 'GPU' | 'CPU') => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numPoses: 1 });
  return make('GPU').catch(() => make('CPU'));
}

/** read: how the frames were read, for the admin's timing note. */
type State =
  | { step: 'idle' }
  | { step: 'loading' }
  | { step: 'reading'; done: number; retry?:boolean }
  | { step: 'done'; report: Report; cut: boolean; frames: Frame[]; read: string; stills?: { rep: number; shots: Still[] } }
  | { step: 'failed'; reason?: string };

/** Seconds since `from` (a performance.now() reading), to one decimal. */
const since = (from: number) => ((performance.now() - from) / 1000).toFixed(1);
const clockNow = () => performance.now();

function draw(canvas: HTMLCanvasElement | null, pose: Point[] | null) {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawPose(ctx, pose);
}

/** The skeleton on top of whatever the canvas already shows (a video frame, for the tracking stills). */
function drawPose(ctx: CanvasRenderingContext2D, pose: Point[] | null) {
  const canvas = ctx.canvas;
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

const nearestPose = (frames: Frame[], t: number) => frames.reduce<Frame | null>((best, f) => (!best || Math.abs(f.t - t) < Math.abs(best.t - t) ? f : best), null)?.pose ?? null;

type Still = { label: string; src: string };
/**
 * Three stills of one rep (its start, turning point and end) with the skeleton drawn on, so the person can check the dots sit on
 * their joints before trusting the verdict. The rep with the first fault, else the first rep. Drawn on the phone; never uploaded.
 */
async function stillsFor(v: HTMLVideoElement, frames: Frame[], report: Exclude<Report, { error: string }>): Promise<{ rep: number; shots: Still[] }> {
  const faulty = report.findings.find((f) => !f.ok && f.reps?.length)?.reps?.[0];
  const rep = report.perRep.find((r) => r.n === faulty) ?? report.perRep[0];
  if (!rep || !v.videoWidth) return { rep: 0, shots: [] };
  const w = Math.min(360, v.videoWidth);
  const h = Math.round((w * v.videoHeight) / v.videoWidth);
  const shots: Still[] = [];
  for (const [label, t] of [['Start', rep.from], ['Turning point', rep.t], ['End', rep.to]] as const) {
    if (!(await seek(v, t))) continue;
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const ctx = c.getContext('2d');
    if (!ctx) continue;
    ctx.drawImage(v, 0, 0, w, h);
    drawPose(ctx, nearestPose(frames, t));
    shots.push({ label, src: c.toDataURL('image/jpeg', 0.8) });
  }
  return { rep: rep.n, shots };
}

/** 8.5 seconds as "0:08". */
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** "Depth: 1 of 3 reps stopped short." as ["Depth", "1 of 3 reps stopped short."]. */
const split = (f: Finding) => {
  const i = f.text.indexOf(':');
  return [f.text.slice(0, i), f.text.slice(i + 1).trim()] as const;
};

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 md:gap-4">
      {/* On the smallest phones the choices speak for themselves, so the way to start fits on the first screen. */}
      <h2 className="m-0 flex items-center gap-3 text-[20px] font-semibold max-[359px]:sr-only">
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
/** admin: shows Save test clip after a check. */
export function Checker({ initial, list, admin = false, trial = false, adaptive = true, strictRange = false }: { strictRange?: boolean; adaptive?: boolean; trial?: boolean; initial?: Movement; list: MovementInfo[]; admin?: boolean }) {
  const [movement, setMovement] = useState<Movement>(initial ?? 'squat');
  const [src, setSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [ratio, setRatio] = useState(9 / 16);
  const [state, setState] = useState<State>({ step: 'idle' });
  // video: check a filmed or chosen clip. live: count reps with the camera as they happen, then check the set.
  const [mode, setMode] = useState<'video' | 'live'>('video');
  const [testPass,setTestPass]=useState(0);
  const [liveBusy, setLiveBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const hydrated = useSyncExternalStore(subscribeHydration, browserReady, serverReady);
  const frames = useRef<Frame[]>([]);

  useEffect(() => () => void (src && URL.revokeObjectURL(src)), [src]);
  // On a phone the results sit below the video, out of sight: bring them up when they arrive.
  useEffect(() => {
    if (state.step === 'done') document.getElementById(testPass === 2 ? 'phone-results' : 'result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [state.step,testPass]);

  // Counts from the last checked clip of each movement, in memory only. A clip never compares with itself, so checking it again is not a new try.
  const [clip, setClip] = useState('');
  const [previous, setPrevious] = useState<Partial<Record<Movement, { clip: string; attempt: Attempt }>>>({});
  const latest = useRef<{ clip: string; attempt: Attempt } | null>(null);
  function remember(m: Movement, report: Report) {
    const picked = list.find((x) => x.id === m);
    if (picked && !('error' in report)) latest.current = { clip, attempt: attemptOf(picked, report) };
  }

  function choose(file: File | undefined) {
    if (!file) return;
    const next = `${file.name}|${file.size}|${file.lastModified}`;
    const last = latest.current;
    if (last && last.clip !== next) {
      setPrevious((p) => ({ ...p, [last.attempt.movement]: last }));
      latest.current = null;
    }
    setClip(next);
    setSrc(URL.createObjectURL(file));
    setFileName(file.name);
    setState({ step: 'idle' });
    frames.current = [];
    draw(canvas.current, null);
  }

  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  // Only prepare after local file selection. No image is sent before Start.
  const prepared = useRef<{controller:AbortController; worker:ReturnType<typeof background>; ready:Promise<boolean>} | null>(null);
  useEffect(()=>{
    if(!adaptive || !src || mode!=='video' || !appleMobile(navigator.userAgent,navigator.maxTouchPoints))return;
    const controller=new AbortController();
    try {
      const worker=background(controller.signal,'CPU');
      prepared.current={controller,worker,ready:worker.send().then(()=>true,()=>{worker.close();return false;})};
    } catch {return;}
    const release=()=>{
      if(prepared.current?.controller===controller){
        prepared.current=null;
        controller.abort();
      }
    };
    const expiry=setTimeout(release,60000);
    return ()=>{clearTimeout(expiry);release();};
  },[adaptive,src,mode]);
  const [testSummary,setTestSummary]=useState('');
  const [copyLabel,setCopyLabel]=useState('Copy results');

  async function run(pass:0|1|2=0, first=''):Promise<void> {
    const v = video.current;
    if (!v || active.current) return;
    const warm=prepared.current;
    prepared.current=null;
    const controller = warm?.controller ?? new AbortController();
    active.current = controller;
    const {signal} = controller;
    setTestPass(pass);
    setTestSummary(first);
    setCopyLabel('Copy results');
    let lastTick=clockNow(), maxDelay=0;
    const tick=()=>{
      const now=clockNow();
      maxDelay=Math.max(maxDelay,now-lastTick-100);
      lastTick=now;
    };
    const pulse=pass?setInterval(tick,100):undefined;
    setState({step:'loading'});
    let worker: ReturnType<typeof background> | undefined=warm?.worker;
    const startTime=clockNow();
    let stage='model setup',restarted='',setup=0;
    const ios=adaptive && appleMobile(navigator.userAgent,navigator.maxTouchPoints);
    let marker: import('@mediapipe/tasks-vision').PoseLandmarker | undefined;
    let after: (() => void) | undefined;
    try {
      v.pause();
      if (!v.videoWidth || !Number.isFinite(v.duration) || !v.duration) throw Error('Video metadata unavailable');
      const end = Math.min(v.duration, MAX_SECONDS);
      const aspect = v.videoWidth / v.videoHeight;
      const scale = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
      const width = Math.max(1,Math.round(v.videoWidth * scale));
      const height = Math.max(1,Math.round(v.videoHeight * scale));
      if (canvas.current) Object.assign(canvas.current, {width,height});
      const backup = Object.assign(document.createElement('canvas'),{width,height});
      let surface: OffscreenCanvas | undefined;
      const started = clockNow();
      const out: Frame[] = [];
      const fps = targetFps(movement);
      let shown = -1;
      let backend: 'CPU'|'GPU'|undefined;
      const capture=()=>{
        const ctx=surface?.getContext('2d');
        if(!ctx || !surface) throw Error('Canvas unavailable');
        ctx.drawImage(v,0,0,width,height);
        return surface.transferToImageBitmap();
      };
      const detect = async (ms:number) => {
        if (worker && surface) {
          try {
            return await worker.send(capture(),ms);
          } catch {
            // Replace the failed worker with a fresh instance. The outstanding video frame
            // cannot be reconstructed, so restart the pass rather than mislabel a later image.
            throw new Error('Worker stopped');
          }
        }
        signal.throwIfAborted();
        const ctx = backup.getContext('2d');
        if (!ctx) throw Error('Canvas unavailable');
        ctx.drawImage(v,0,0,width,height);
        marker ??= await loadMarker(LOCAL_WASM);
        signal.throwIfAborted();
        await new Promise(resolve => setTimeout(resolve,0));
        signal.throwIfAborted();
        return marker.detectForVideo(backup,ms).landmarks[0] ?? null;
      };
      try {
        surface = new OffscreenCanvas(width,height);
        if(adaptive){
          if(!(await seek(v,0,signal)))throw Error('Frame unavailable');
          signal.throwIfAborted();
          backend=ios?'CPU':await selectBackend(signal,capture);
          signal.throwIfAborted();
        }
        if(!warm || !(await warm.ready)){
          signal.throwIfAborted();
          worker = background(signal,backend);
          await worker.send();
        }
      } catch {
        if(adaptive)forgetBackend();
        worker?.close();
        worker = undefined;
        signal.throwIfAborted();
      }
      setup=clockNow()-startTime;
      const readFrame = async (t:number) => {
        const pose = await detect(Math.round(t*1000));
        signal.throwIfAborted();
        out.push({t,pose});
        draw(canvas.current,pose);
        const done = Math.floor(t/end*100);
        if(done > shown) setState({step:'reading',done:(shown=done)});
      };
      // Playback can fail while a frame is still being read. The retry waits for it, so it cannot reach the new tracker or frames.
      let inflight:Promise<void> = Promise.resolve();
      const read = (t:number) => {
        const job = readFrame(t);
        inflight = job.catch(()=>undefined);
        return job;
      };
      const firstFrame = async () => {
        stage='video start';
        if (!(await seek(v,0,signal))) throw Error('First frame unavailable');
        signal.throwIfAborted();
        stage='first frame';
        await read(0);
        stage='video sampling';
        signal.throwIfAborted();
      };
      const seeking = await readClip({
        signal,
        seekOnly: !('requestVideoFrameCallback' in v),
        hidden: () => document.hidden,
        play: async () => {
          await firstFrame();
          await playSamples(v,end,fps,signal,read,adaptive ? {limit:worker?2:1,monitor:true} : undefined);
        },
        seekAll: async () => {
          await firstFrame();
          await seekSamples(end,fps,signal,t=>seek(v,t,signal),read,()=>document.hidden);
        },
        // Compatibility mode has always accepted a lighter pass, so there only a clip that would be refused is read again.
        incomplete: () => missingVideo(out,end,fps) && (adaptive || poorCoverage(movement,out,end)),
        reset: async (error) => {
          const known = error instanceof Error && ['Incomplete frame sequence','Playback stalled','Video skipped frames','Worker stopped'].includes(error.message);
          const blocked = error instanceof DOMException && error.name === 'NotAllowedError';
          if (!worker && !adaptive && !known && !blocked) throw error;
          restarted=' Retried frame by frame after '+(known?(error as Error).message:stage)+'.';
          v.pause();
          if(adaptive)forgetBackend();
          worker?.close();
          worker = undefined;
          await inflight;
          signal.throwIfAborted();
          marker?.close();
          marker = undefined;
          shown = -1;
          out.length = 0;
          setState({step:'loading'});
          if(adaptive && backend && surface){
            stage='worker restart';
            worker=background(signal,'CPU');
            backend='CPU';
            await worker.send();
          }
        },
      });
      signal.throwIfAborted();
      let kept = trimIdle(movement,out);
      const problem = recordedSetup(movement,out,aspect);
      // The frame-by-frame pass must meet the same coverage as playback.
      let missing=(adaptive || restarted!=='') && missingVideo(out,end,fps);
      let sparse = poorCoverage(movement,out,end);
      let audit:SamplingAudit = {step:0,windows:[],strictRange};
      let report:Report = problem ? {error:problem} : analyse(movement,kept,aspect,adaptive?audit:undefined);
      let retry='';
      const mode=worker ? (backend ? backend+' worker' : 'worker') : 'compatibility mode';
      if(adaptive && worker && backend && !seeking && audit.windows.some(w=>w.reason)){
        const ranges=recheckWindows(audit,end);
        worker.close();
        worker=undefined;
        setState({step:'reading',done:100,retry:true});
        retry=' Recheck could not confirm additional reps.';
        try{
          const fresh=await resample(v,signal,backend,capture,ranges,fps,(x,t)=>seek(x,t,signal));
          signal.throwIfAborted();
          const result=recover(movement,out,aspect,end,audit,report,fresh);
          if(result){
            kept=trimIdle(movement,result.frames);
            report=result.report;
            audit=result.audit;
            sparse=false;
            missing=missingVideo(result.frames,end,fps);
            retry=' Confirmed on recheck: '+result.recovered.join(', ')+'.';
          }
        }catch{signal.throwIfAborted();}
      }
      if(missing || (adaptive && sparse))report={error:missing?'Video frames were skipped even after retrying. No score was saved. Keep this tab visible and try again.':'The video played, but body tracking had gaps. Check the full-body view and lighting.'};
      else if(sparse)report={error:'Tracking was interrupted. Keep the page open and your full body visible. Try a shorter clip.'};
      frames.current = kept;
      const done = {
        step: 'done',
        report,
        cut: v.duration > MAX_SECONDS,
        frames: kept,
        read: `Read ${out.length} frames of ${end.toFixed(1)} s of video in ${since(started)} s using ${mode}.${adaptive?' Setup '+(setup/1000).toFixed(1)+' s.':''}${restarted}${retry} ${diagnostics(audit)}`,
      } as const;
      if(pass){
        tick();
        const outcome='error' in report ? report.error : report.hold ? report.reps+' s held' :
          report.reps+' reps, '+report.good+' clean, '+report.unclear.length+' unclear, '+report.frames.seen+'/'+report.frames.total+' clear frames';
        const summary='Run '+pass+' - '+outcome+'. '+done.read.trim()+' Max timer delay '+Math.round(maxDelay)+' ms.';
        if(pass===1){
          after=()=>void run(2,movement+' / FitSphere phone test 3\n'+summary);
        }else{
          setTestSummary(first+'\n'+summary);
        }
      }
      if(pass!==1){
        setState(done);
        remember(movement, report);
        after = () => void addStills(report, kept);
      }
    } catch (e) {
      if(signal.aborted) return;
      console.error('form check failed', e);
      const reason=failureText(e,stage,document.hidden);
      if(pass){
        const summary='Run '+pass+' - Could not complete '+stage+'. '+reason+restarted+' Elapsed '+since(startTime)+' s.';
        if(pass===1)after=()=>void run(2,movement+' / FitSphere phone test 3\n'+summary);
        else setTestSummary(first+'\n'+summary);
      }
      if(pass!==1)setState({step:'failed',reason:adaptive?reason:undefined});
    } finally {
      clearInterval(pulse);
      worker?.close();
      marker?.close();
      active.current = null;
    }
    // After the model is closed, to keep memory down on a phone.
    after?.();
  }

  /**
   * The tracking stills, from a second hidden video so "Show me" taps on the visible one cannot interleave with its seeks. They
   * land only if the same report is still on screen (no new video, check or movement since). A failure only skips them.
   */
  async function addStills(report: Report, out: Frame[]) {
    if (!src || 'error' in report || report.hold) return;
    const cap = Object.assign(document.createElement('video'), { src, muted: true, playsInline: true, preload: 'auto' });
    try {
      await new Promise<void>((ok, fail) => {
        const timer = setTimeout(fail, 5000);
        cap.onloadeddata = () => (clearTimeout(timer), ok());
        cap.onerror = () => (clearTimeout(timer), fail());
      });
      const stills = await stillsFor(cap, out, report);
      setState((s) => (s.step === 'done' && s.report === report ? { ...s, stills } : s));
    } catch (e) {
      console.warn('tracking stills skipped', e);
    } finally {
      cap.removeAttribute('src');
      cap.load();
    }
  }

  async function show(t: number) {
    const v = video.current;
    if (!v) return;
    await seek(v, t);
    draw(canvas.current, nearestPose(frames.current, t));
    v.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  const busy = state.step === 'loading' || state.step === 'reading' || liveBusy;
  const percent = state.step === 'reading' ? state.done : state.step === 'loading' ? 0 : null;
  const info = list.find((m) => m.id === movement)!;
  const name = info.name;
  const before = previous[movement];

  return (
    <div className="flex flex-col gap-5 md:gap-12">
      <Step n={1} title="Pick the movement">
        {/* Phone: three on a row, so the way to start is on the first screen too. */}
        <fieldset className="m-0 grid grid-cols-3 gap-2 border-0 p-0 sm:flex sm:flex-wrap" disabled={busy}>
          <legend className="sr-only">Movement</legend>
          {list.map((m) => (
            <label
              key={m.id}
              className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-pill px-2 text-center text-[15px] font-medium leading-tight transition-colors sm:px-6 sm:text-[16px] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-disabled:cursor-not-allowed ${m.id === movement ? 'bg-ink text-paper' : 'border border-line-strong hover:border-ink'}`}
            >
              <input
                type="radio"
                name="movement"
                value={m.id}
                checked={m.id === movement}
                onChange={() => {
                  setMovement(m.id);
                  if (state.step === 'done') {
                    const report = analyse(m.id, frames.current, ratio, {step:0,windows:[],strictRange});
                    setState({ ...state, report, stills: undefined });
                    remember(m.id, report);
                    void addStills(report, frames.current);
                  }
                }}
                className="sr-only"
              />
              {m.name}
              {m.calibrated ? null : <span className="ml-2 text-[12px] font-normal opacity-70">Not calibrated</span>}
            </label>
          ))}
        </fieldset>
      </Step>

      <Step n={2} title={mode === 'live' ? 'Count live' : 'Add your video'}>
        <fieldset className="m-0 grid grid-cols-2 gap-2 border-0 p-0 sm:flex sm:flex-wrap" disabled={busy}>
          <legend className="sr-only">How to check</legend>
          {(
            [
              ['video', 'Use a video'],
              ['live', 'Use the camera'],
            ] as const
          ).map(([id, label]) => (
            <label
              key={id}
              className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-pill px-3 text-center text-[15px] font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-disabled:cursor-not-allowed ${id === mode ? 'bg-ink text-paper' : 'border border-line-strong hover:border-ink'}`}
            >
              <input type="radio" name="mode" value={id} checked={id === mode} onChange={() => setMode(id)} className="sr-only" />
              {label}
            </label>
          ))}
        </fieldset>
        {mode === 'live' ? null : (
        <label
          htmlFor="form-video"
          className={`group flex cursor-pointer items-center gap-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-disabled:cursor-not-allowed ${
            src ? 'self-start rounded-pill border border-line-strong py-2 pl-2 pr-6 hover:border-ink' : 'justify-center rounded-card border-2 border-dashed border-line-strong bg-mist p-3 hover:border-ink md:min-h-[168px] md:flex-col md:p-8 md:text-center'
          }`}
        >
          <input ref={input} id="form-video" type="file" accept="video/*" disabled={!hydrated || busy} onChange={(e) => choose(e.target.files?.[0])} className="sr-only" />
          <span aria-hidden="true" className={`inline-flex flex-none items-center justify-center rounded-pill bg-ink text-paper ${src ? 'size-10' : 'size-11 md:size-14'}`}>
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
        )}
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="How to film">
          {[info.camera === 'front' ? 'Facing the camera' : 'Side on to the camera', '2 to 3 metres away', 'Whole body in frame', info.hold ? 'Hold 10 to 30 seconds' : mode === 'live' ? 'Prop the phone up' : '2 to 5 reps'].map((tip) => (
            <li key={tip}>
              <Tag>{tip}</Tag>
            </li>
          ))}
        </ul>
        <ul className="m-0 flex max-w-[70ch] flex-col gap-1 pl-5 text-[16px] leading-[1.5] text-ink-soft" aria-label={`Setup for ${name.toLowerCase()}`}>
          {setupCues[movement].map((cue) => (
            <li key={cue}>{cue}</li>
          ))}
        </ul>
      </Step>

      {mode === 'live' ? <LiveCheck info={info} admin={admin} onBusy={setLiveBusy} onVideo={() => setMode('video')} /> : null}

      {src && mode === 'video' ? (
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
            {strictRange ? <p className="text-sm text-muted">Range of motion preview · recorded video only. Estimates can vary with camera angle.</p> : null}
            {trial ? <p className="text-sm text-muted">{adaptive?'Phone test 3 - Automatic processing':'Phone test - Adaptive video check'}</p> : null}
            <button
              type="button"
              onClick={busy ? () => {
                active.current?.abort();
                video.current?.pause(); draw(canvas.current,null);
                setState({step:'idle'});
              } : () => void run()}
              className="inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-pill bg-volt px-6 text-[18px] font-semibold text-ink transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:translate-y-px disabled:cursor-not-allowed disabled:opacity-70"
            >
              {state.step === 'loading' ? 'Cancel - Loading checker' : state.step === 'reading' && state.retry ? 'Cancel - Rechecking uncertain reps' : state.step === 'reading' ? `Cancel - Checking ${state.done}%` : state.step === 'done' ? 'Check again' : 'Check my form'}
            </button>
            {trial && adaptive && !busy ? (
              <button type="button" onClick={()=>void run(1)} className="min-h-12 rounded-pill border border-ink px-4 font-semibold">Run twice</button>
            ) : null}
            {trial && adaptive && busy && testPass ? <p role="status">Run {testPass} of 2. Keep this page open.</p> : null}
            {trial && adaptive && !busy && testSummary && (state.step==='done'||state.step==='failed') ? (
              <div id="phone-results" className="rounded-card bg-mist p-4">
                <h3 className="font-semibold">Phone test results</h3>
                <p className="whitespace-pre-line select-text text-sm">{testSummary}</p>
                <button type="button" className="min-h-12 underline" onClick={async()=>{
                  try{ await navigator.clipboard.writeText(testSummary); setCopyLabel('Copied'); }
                  catch{ setCopyLabel('Select the results above to copy'); }
                }}>{copyLabel}</button>
              </div>
            ) : null}
          </div>

          <div aria-live="polite" className="flex flex-col gap-6">
            {state.step === 'idle' ? (
              <div className="flex flex-col gap-2 bg-mist p-6 rounded-card">
                <p className="m-0 text-[18px] font-semibold">Ready when you are</p>
                <p className="m-0 text-[16px] text-ink-soft">Press Check my form. The checker reads your {name.toLowerCase()} {info.hold ? 'second by second' : 'rep by rep'}. Keep this page open. Short clips with 2 to 5 reps finish sooner.</p>
              </div>
            ) : null}
            {busy ? (
              <div className="flex flex-col gap-2 bg-mist p-6 rounded-card">
                <p className="m-0 font-display text-[64px] uppercase leading-[0.9]">{percent ?? 0}%</p>
                <p className="m-0 text-[16px] text-ink-soft">{state.step === 'loading' ? 'Loading the checker. The first run downloads it once.' : state.step==='reading' && state.retry ? 'Checking uncertain reps again.' : 'Tracking your joints, frame by frame.'}</p>
              </div>
            ) : null}
            {state.step === 'failed' ? <p className="m-0 bg-danger-soft p-6 text-[16px] text-danger">{state.reason ?? 'The checker could not run. Check your connection, then try again. An older phone may not support it.'}</p> : null}
            {state.step === 'done' ? (
              'error' in state.report ? (
                <div className="flex flex-col items-start gap-4 rounded-card bg-mist p-6">
                  <p className="m-0 text-[16px]">{state.report.error}</p>
                  <button type="button" onClick={() => input.current?.click()} className="inline-flex min-h-12 items-center rounded-pill bg-ink px-7 text-[16px] font-medium text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                    Try another video
                  </button>
                </div>
              ) : (
                <Results adaptive={adaptive} report={state.report} info={info} before={before && before.clip !== clip ? before.attempt : undefined} cut={state.cut} show={show} again={() => input.current?.click()} stills={state.stills} />
              )
            ) : null}
            {trial && state.step === 'done' ? <p className="text-sm text-muted">{state.read}</p> : null}
            {admin && !strictRange && state.step === 'done' && state.frames.length ? <SaveClip info={info} frames={state.frames} aspect={ratio} read={state.read} /> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** "Bottom" as "at the bottom", "Way down" as "on the way down", for the sentence that names the rep to improve. */
const inWords = (moment: string) => {
  const m = moment.toLowerCase();
  if (m.startsWith('way ')) return `on the ${m}`;
  if (m.startsWith('through')) return m;
  return ['bottom', 'top', 'start'].includes(m) ? `at the ${m}` : `at ${m}`;
};

/** The strongest rep and the one that needs attention, in a sentence, when the set supports naming them. */
function RepSummary({ report, info }: { report: Exclude<Report, { error: string }>; info: MovementInfo }) {
  const items = timeline(info, report);
  const strong = items.find((i) => i.mark === 'strongest');
  const weak = items.find((i) => i.mark === 'attention')?.rep;
  const top = priority(info, report);
  const note = weak?.notes.find((x) => top && x.label === labelOf(top));
  if (!strong && !note) return null;
  return (
    <p className="m-0 text-[17px] leading-[1.5]">
      {strong ? <>Rep {strong.n} was your strongest: nothing flagged, and the furthest range. </> : null}
      {weak && note ? (
        <>
          Rep {weak.n} needs attention {inWords(note.moment)}: {note.text}.
        </>
      ) : null}
    </p>
  );
}

/** How well the camera saw the set, and what this result cannot tell. */
function Confidence({ report, info }: { report: Exclude<Report, { error: string }>; info: MovementInfo }) {
  const { title, text } = viewOf(info, report);
  return (
    <section aria-labelledby="confidence" className="flex flex-col gap-3 rounded-card bg-mist p-5 md:p-6">
      <h3 id="confidence" className="m-0 text-[20px] font-semibold">How sure is this? {title}</h3>
      <p className="m-0 text-[16px] leading-[1.5] text-ink-soft">
        {text} {report.frames.seen} of {report.frames.total} frames showed the joints this check needs. This rates the view, not how accurate the verdict is.
      </p>
      <ul className="m-0 flex flex-col gap-1 pl-5 text-[15px] leading-[1.5] text-ink-soft">
        {limitsOf(info, report).map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </section>
  );
}

/** This try next to the last one of the same movement. */
function Comparison({ before, now }: { before?: Attempt; now: Attempt }) {
  const result = compareAttempts(before, now);
  if (!result) return null;
  return (
    <section aria-labelledby="comparison" className="flex flex-col gap-3 rounded-card border border-line-strong p-5 md:p-6">
      <h3 id="comparison" className="m-0 text-[20px] font-semibold">Compared with your last try</h3>
      {'why' in result ? (
        <p className="m-0 text-[16px] leading-[1.5]">{result.why}</p>
      ) : (
        <>
          <ul className="m-0 flex flex-col gap-1 pl-5 text-[16px] leading-[1.5]">
            {result.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          <p className="m-0 text-[14px] text-muted">Two short sets can differ by chance or by camera angle. Only these counts are kept, on this page, until you leave it.</p>
        </>
      )}
    </section>
  );
}

function Results({
  adaptive=false,
  report,
  info,
  before,
  cut,
  show,
  again,
  againLabel = 'Check another video',
  stills,
}: {
  adaptive?:boolean;
  report: Exclude<Report, { error: string }>;
  info: MovementInfo;
  before?: Attempt;
  cut: boolean;
  show: (t: number) => void;
  again: () => void;
  againLabel?: string;
  stills?: { rep: number; shots: Still[] };
}) {
  const name = info.name;
  const front = info.camera === 'front';
  const slow = report.slowdown;
  // One correction at a time. Without calibration and an adequate view there is no advice, only what each check returned.
  const advise = canAdvise(info, report);
  const top = priority(info, report);
  const more = advise ? report.findings.filter((f) => !f.ok && f !== top) : [];
  const wins = advise ? report.findings.filter((f) => f.ok) : [];
  return (
    <section aria-labelledby="result" className="flex flex-col gap-10">
      <div className="flex flex-col gap-6 bg-ink p-6 text-paper md:p-8">
        {info.calibrated ? null : <p className="m-0 border border-paper/30 p-3 text-[15px] font-semibold">Diagnostic only. This movement is not calibrated, so these numbers are not a verdict on form.</p>}
        <div className="flex items-end gap-4">
          <p className="m-0 font-display text-[88px] uppercase leading-[0.8] md:text-[112px]">
            {info.calibrated ? (
              <>
                {report.good}
                <span className="text-faint">/{report.reps}</span>
              </>
            ) : (
              report.reps
            )}
          </p>
          <div className="flex flex-col gap-1 pb-1">
            <h2 id="result" className="m-0 text-[20px] font-semibold">
              {!info.calibrated ? (report.hold ? 'Seconds tracked' : `${report.reps === 1 ? 'Rep' : 'Reps'} tracked`) : report.hold ? 'Seconds in good position' : `Clean ${report.good === 1 ? 'rep' : 'reps'}`}
            </h2>
            <p className="m-0 text-[15px] text-faint">
              {report.hold ? `${report.reps} seconds of ${name.toLowerCase()} held` : `${report.reps} ${name.toLowerCase()} ${report.reps === 1 ? 'rep' : 'reps'} found`}
            </p>
          </div>
        </div>
        {/* A hold has no reps: the seconds above and the findings below say it all. */}
        {report.hold ? null : <RepSummary report={report} info={info} />}
        {report.hold ? null : <RepTimeline report={report} info={info} show={show} />}
        <p className="m-0 text-[14px] text-faint">
          {report.frames.seen} of {report.frames.total} frames clearly seen
          {report.hold ? '' : ` · ${report.reps} ${report.reps === 1 ? 'rep' : 'reps'} checked`}
          {report.unclear.length ? ` · ${report.unclear.length} unclear` : ''}
        </p>
      </div>

      {report.unclear.length ? (
        <p className="m-0 rounded-card bg-mist p-5 text-[16px] text-ink-soft">
          <span className="font-semibold text-ink">Couldn&rsquo;t see clearly: {report.unclear.length === 1 ? 'rep' : 'reps'} {report.unclear.join(', ')}.</span> {report.unclear.length === 1 ? 'It is' : 'They are'} left out of the count. {adaptive ? 'See the tracking details below.' : 'Film in good light with the phone held still.'}
        </p>
      ) : null}

      <Comparison before={before} now={attemptOf(info, report)} />

      <Confidence report={report} info={info} />

      {stills?.shots.length ? (
        <div className="flex flex-col gap-3">
          <h3 className="m-0 text-[24px] font-semibold">Check the tracking</h3>
          <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
            {stills.shots.map((s) => (
              <li key={s.label} className="flex flex-col gap-1">
                {/* A data URL drawn on this phone: next/image cannot optimise it, and it never leaves the device. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt={`Rep ${stills.rep}, ${s.label.toLowerCase()}, with the tracked joints drawn on`} className="w-full rounded-card bg-mist" />
                <span className="text-[13px] text-muted">{s.label}</span>
              </li>
            ))}
          </ul>
          <p className="m-0 text-[15px] text-ink-soft">
            Rep {stills.rep}. The dots should sit on your joints. If they do not, film again {front ? 'facing the camera' : 'side on'} in good light, with your whole body in frame.
          </p>
        </div>
      ) : null}

      {slow ? (
        <p className="m-0 rounded-card bg-mist p-5 text-[16px] text-ink-soft">
          <span className="font-semibold text-ink">Lifting time:</span> rep {slow.firstRep} took {slow.first.toFixed(1)} s to come up, rep {slow.lastRep} took {slow.last.toFixed(1)} s ({Math.abs(slow.pct)}% {slow.pct > 0 ? 'longer' : 'shorter'}).
        </p>
      ) : null}

      {advise ? null : (
        <details>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-[16px] font-medium underline underline-offset-4">
            {info.calibrated ? 'What the checks returned, to recheck in a clearer clip' : 'What the checks returned (diagnostic only)'}
          </summary>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 pt-4 text-[16px] leading-[1.5]">
            {rawChecks(report).map(({ label, text, t }) => (
              <li key={`${label} ${text}`} className="flex min-h-11 flex-wrap items-center gap-3">
                <span>
                  <span className="font-semibold">{label}:</span> {text}
                </span>
                {t !== undefined ? (
                  <button type="button" onClick={() => show(t)} aria-label={`Show me: ${label}`} className="inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4">
                    Show me
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      )}

      {top || more.length ? (
        <div className="flex flex-col gap-4">
          {top ? (
            <>
              <h3 className="m-0 text-[24px] font-semibold">Fix this first</h3>
              <FaultList faults={[top]} show={show} />
            </>
          ) : null}
          {more.length ? (
            <details>
              <summary className="inline-flex min-h-11 cursor-pointer items-center text-[16px] font-medium underline underline-offset-4">
                {`${more.length} more for later`}
              </summary>
              <div className="pt-4">
                <FaultList faults={more} show={show} />
              </div>
            </details>
          ) : null}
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
        <div className="flex w-full flex-col gap-1">
          <h3 className="m-0 text-[20px] font-semibold">Try it again</h3>
          <p className="m-0 text-[16px] leading-[1.5] text-ink-soft">
            {top ? `Work on one thing: ${labelOf(top).toLowerCase()}. ` : info.calibrated && !advise ? 'Get a clearer view first: use the setup tips above. ' : ''}
            {report.hold ? 'Hold for 10 to 30 seconds' : 'Do 2 to 5 reps'} {advise ? 'from the same camera spot' : 'in clear view of the camera'}
            {info.calibrated ? `, with ${name.toLowerCase()} still picked${advise ? ', to see both tries side by side' : ''}.` : '. Uncalibrated tries are not compared.'}
          </p>
        </div>
        <button type="button" onClick={again} className="inline-flex min-h-12 items-center rounded-pill bg-ink px-7 text-[16px] font-medium text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          {againLabel}
        </button>
        {cut ? <p className="m-0 text-[14px] text-muted">Only the first {MAX_SECONDS} seconds were checked.</p> : null}
      </div>
    </section>
  );
}

const MARKS = { strongest: 'Strongest rep', attention: 'Needs attention' } as const;

/** The set in the order it happened: a bar for each judged rep, placed by its time, then a card for every rep. */
function RepTimeline({ report, info, show }: { report: Exclude<Report, { error: string }>; info: MovementInfo; show: (t: number) => void }) {
  const items = timeline(info, report);
  // Without advice every rep looks the same: its number, time, angle and raw flags, with no good or bad colour and no notes.
  const advise = canAdvise(info, report);
  const heading = (r: RepResult) => (advise ? r.faults.join(', ') || 'Nothing flagged' : r.faults.length ? `Raw flags: ${r.faults.join(', ')}` : 'No raw flags');
  const from = report.perRep[0]?.from ?? 0;
  const span = Math.max((report.perRep.at(-1)?.to ?? 0) - from, 0.1);
  return (
    <>
        <h3 className="m-0 text-[17px] font-semibold">Your set, rep by rep</h3>
        {/* The cards below carry the same facts, so the bars are for the eye only. */}
        <div aria-hidden="true" className="relative h-3 bg-paper/15">
          {report.perRep.map((r) => (
            <span
              key={r.n}
              className={`absolute inset-y-0 border-x border-ink ${!advise || r.faults.length ? 'bg-paper/60' : 'bg-volt'}`}
              style={{ left: `${((r.from - from) / span) * 100}%`, width: `${((r.to - r.from) / span) * 100}%` }}
            />
          ))}
        </div>
        <ol className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-2 p-0">
          {items.map(({ n, rep: r, mark }) => !r ? (
            <li key={n} className="flex flex-col gap-1 border border-dashed border-paper/30 p-3">
              <span className="text-[13px] font-medium opacity-80">Rep {n}</span>
              <span className="text-[17px] font-semibold">Not judged</span>
              <span className="text-[14px] leading-[1.35]">The camera did not see it clearly.</span>
            </li>
          ) : (
            <li key={n}>
              <button
                type="button"
                onClick={() => show(r.t)}
                aria-label={`Show me rep ${r.n}${mark ? `, ${MARKS[mark].toLowerCase()}` : ''}: ${advise && r.notes.length ? r.notes.map((x) => `${inWords(x.moment)}, ${x.text}`).join('; ') : heading(r).toLowerCase()}. ${report.phaseNames.map((p, i) => `${p} ${r.phases[i]!.toFixed(1)} s`).join(', ')}, total ${(r.to - r.from).toFixed(1)} s`}
                className={`flex w-full flex-col items-start gap-1 p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper ${
                  !advise || r.faults.length ? 'border border-paper/30 hover:border-paper' : 'bg-volt text-ink hover:bg-paper'
                }`}
              >
                <span className="flex w-full items-center justify-between text-[13px] font-medium opacity-80">
                  Rep {r.n}
                  <span className="tabular-nums">{clock(r.t)}</span>
                </span>
                {mark ? <span className={`px-2 py-0.5 text-[13px] font-semibold ${mark === 'strongest' ? 'bg-ink text-paper' : 'bg-paper text-ink'}`}>{MARKS[mark]}</span> : null}
                <span className="text-[17px] font-semibold">{heading(r)}</span>
                {advise && r.notes.length ? (
                  <span className="flex flex-col gap-0.5 text-[14px] leading-[1.35]">
                    {r.notes.map((x) => (
                      <span key={x.label}>
                        <span className="font-semibold">{x.moment}:</span> {x.text}
                      </span>
                    ))}
                  </span>
                ) : null}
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
                    <span className="whitespace-nowrap">Total {(r.to - r.from).toFixed(1)} s</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="m-0 text-[14px] text-faint">Tap a rep to see that moment. The angle is your {report.joint.toLowerCase()} at the turning point; the seconds are how long each half of the rep took.</p>
    </>
  );
}

function FaultList({ faults, show }: { faults: Finding[]; show: (t: number) => void }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-4 p-0">
      {faults.map((f) => {
        const [label, cue] = split(f);
        return (
          <li key={f.text} className="flex flex-col gap-4 rounded-card bg-warning-soft p-5 md:p-6">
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
  );
}

// Live counting: a set can run this long, after a countdown that starts once the camera has a steady view. Positioning gets as long.
const LIVE_SECONDS = 120;
const COUNTDOWN = 5;

type Facing = 'user' | 'environment';
type Live =
  | { step: 'idle' }
  | { step: 'starting' }
  | { step: 'positioning' }
  | { step: 'countdown'; left: number }
  | { step: 'counting' }
  | { step: 'done'; frames: Frame[]; aspect: number }
  | { step: 'failed'; why: string };

/** Say a word out loud, cutting off the last one so the count never lags behind the reps. */
function say(text: string) {
  if (typeof speechSynthesis === 'undefined') return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1.1;
  speechSynthesis.speak(u);
}

function cameraWhy(e: unknown): string {
  const name = e instanceof DOMException ? e.name : '';
  if (name === 'NotAllowedError') return 'Camera access is off. Allow the camera for this site in your browser settings, then tap Start again.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found. Try the other camera, or use a video instead.';
  return 'The camera could not start. Close other apps that use it, then try again.';
}

/**
 * Count reps with the camera while the set happens, then check the set rep by rep. Nothing is recorded: only the pose points of
 * this set stay in memory, so "Show me" draws the stick figure at that moment instead of playing a video.
 *
 * While it runs, the same video and canvas elements fill the screen: only their wrapper's classes change, so the camera never
 * restarts. Both use object-contain with the same pixel size, which keeps the whole picture visible and the skeleton on the body.
 */
function LiveCheck({ info, admin, onBusy, onVideo }: { info: MovementInfo; admin: boolean; onBusy: (busy: boolean) => void; onVideo: () => void }) {
  const [state, setState] = useState<Live>({ step: 'idle' });
  const [count, setCount] = useState(0);
  // hint: how to get into position. notice: something about the camera itself, such as the phone being turned.
  const [hint, setHint] = useState('');
  const [notice, setNotice] = useState('');
  const [voice, setVoice] = useState(true);
  const [facing, setFacing] = useState<Facing>('user');
  const [ratio, setRatio] = useState(9 / 16);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const opened = useRef(false);
  /** The running camera. cancel: off, with no result. stop: off, and check the set if one was being counted. */
  const session = useRef<{ cancel: () => void; stop: () => void; flip: () => void } | null>(null);
  // Leaving the page turns the camera off. Next.js keeps a page it navigates away from alive but hidden, so this also puts the state
  // back to idle: coming back must not show a set that is no longer running.
  useLayoutEffect(
    () => () => {
      opened.current = false;
      session.current?.cancel();
    },
    [],
  );

  const running = state.step === 'starting' || state.step === 'positioning' || state.step === 'countdown' || state.step === 'counting';
  const finished = state.step === 'done';
  // While the camera fills the screen, nothing behind it can scroll, take focus or be read out. Escape works like the Stop button.
  useEffect(() => {
    const root = overlay.current;
    if (!root) return;
    if (!running) {
      if (!opened.current) return;
      opened.current = false;
      if (finished) {
        results.current?.focus({ preventScroll: true });
        results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else startButton.current?.focus();
      return;
    }
    opened.current = true;
    const behind: HTMLElement[] = [];
    for (let el: HTMLElement = root; el !== document.body && el.parentElement; el = el.parentElement)
      for (const other of el.parentElement.children)
        if (other !== el && other instanceof HTMLElement && !other.inert) {
          other.inert = true;
          behind.push(other);
        }
    const page = document.documentElement;
    const scroll = page.style.overflow;
    page.style.overflow = 'hidden';
    root.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') session.current?.stop();
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      page.style.overflow = scroll;
      for (const el of behind) el.inert = false;
    };
  }, [running, finished]);

  const movement = info.id;
  const report = useMemo(() => {
    if (state.step !== 'done') return null;
    const kept = trimIdle(movement, state.frames);
    if (!kept.length) return { error: 'We could not see your whole body. Prop the phone 2 to 3 metres away, step back until your head and feet show, then start again.' } as Report;
    const problem = setupCheck(movement, kept, state.aspect);
    return problem ? ({ error: problem } as Report) : analyse(movement, kept, state.aspect);
  }, [state, movement]);

  // The last set of each movement, as a small summary to compare the next one with.
  const [previous, setPrevious] = useState<Partial<Record<Movement, Attempt>>>({});

  async function start() {
    if (session.current) return;
    if (report && !('error' in report)) {
      const attempt = attemptOf(info, report);
      setPrevious((p) => ({ ...p, [movement]: attempt }));
    }
    // Speaking inside the tap lets an iPhone talk later in the set.
    if (voice) say('Get into position');
    setNotice('');
    if (!navigator.mediaDevices?.getUserMedia) return setState({ step: 'failed', why: 'This browser cannot open the camera here. Use a video instead.' });
    setState({ step: 'starting' });
    setCount(0);
    onBusy(true);

    const v = video.current!;
    const hold = !!info.hold;
    let stream: MediaStream | undefined;
    let marker: Awaited<ReturnType<typeof loadMarker>> | undefined;
    let lock: WakeLockSentinel | undefined;
    let camera = facing;
    let stopped = false;
    let switching = false;
    // Each camera gets its own loop: a frame still due from the last one is ignored.
    let turn = 0;
    let phase: 'positioning' | 'countdown' | 'counting' = 'positioning';
    let aspect = 9 / 16;
    let frames: Frame[] = [];
    let check = readiness(movement);
    let giveUpAt = 0;
    let recordFrom = 0;
    let lastMs = -1;
    let left = 0;
    let shown = 0;
    let lastCount = 0;
    let lastLive = 0;
    let hiddenSince: number | undefined;
    let said = '';
    let saidAt = 0;

    const closeCamera = () => {
      stream?.getTracks().forEach((t) => t.stop());
      stream = undefined;
      v.srcObject = null;
    };
    const release = () => {
      if (stopped) return;
      stopped = true;
      closeCamera();
      lock?.release().catch(() => undefined);
      marker?.close();
      marker = undefined;
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
      session.current = null;
      onBusy(false);
    };
    const cancel = () => {
      if (stopped) return;
      release();
      draw(canvas.current, null);
      setState({ step: 'idle' });
    };
    const fail = (why: string) => {
      if (stopped) return;
      release();
      draw(canvas.current, null);
      setState({ step: 'failed', why });
    };
    const finish = () => {
      if (stopped) return;
      release();
      setState({ step: 'done', frames, aspect });
    };

    /** The canvas takes the camera's own pixel size, so both elements letterbox alike. True when the picture changed shape. */
    const measure = () => {
      if (!v.videoWidth || !v.videoHeight) return false;
      const c = canvas.current;
      if (c && (c.width !== v.videoWidth || c.height !== v.videoHeight)) Object.assign(c, { width: v.videoWidth, height: v.videoHeight });
      const next = v.videoWidth / v.videoHeight;
      if (Math.abs(next / aspect - 1) < 0.02) return false;
      aspect = next;
      setRatio(next);
      return true;
    };
    const open = async (want: Facing) => {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: want, width: { ideal: 720 }, height: { ideal: 1280 } }, audio: false });
      // Stopped while the permission question was open: this camera arrived too late, so turn it off here.
      if (stopped) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      const track = s.getVideoTracks()[0];
      // Fires when the camera is unplugged or taken by another app, not when we stop it.
      track?.addEventListener('ended', () => {
        if (stopped || stream !== s) return;
        if (phase !== 'counting') return fail('The camera stopped. Close other apps that use it, then try again.');
        setNotice('The camera stopped, so the set ended there.');
        finish();
      });
      v.srcObject = s;
      await v.play();
      if (stopped) return;
      const real = track?.getSettings().facingMode;
      camera = real === 'user' || real === 'environment' ? real : want;
      setFacing(camera);
      measure();
    };

    const position = () => {
      phase = 'positioning';
      setState({ step: 'positioning' });
    };
    /** Say a new hint, but let the last one finish; repeat one that still stands. */
    const speakHint = (text: string, now: number) => {
      if (!voice || now - saidAt < (text === said ? 8000 : 2500)) return;
      said = text;
      saidAt = now;
      say(text);
    };

    const step = (pm: NonNullable<typeof marker>) => {
      const now = clockNow();
      if (phase === 'counting' && v.videoWidth && Math.abs(v.videoWidth / v.videoHeight / aspect - 1) >= 0.02) {
        // The angles of one set all need the same picture shape. Keep the reps done so far.
        setNotice('The phone was turned, so the set ended there.');
        return finish();
      }
      if (measure()) position();
      lastMs = Math.max(Math.round(now), lastMs + 1);
      const pose = pm.detectForVideo(v, lastMs).landmarks[0] ?? null;
      draw(canvas.current, pose);

      if (phase !== 'counting') {
        const view = check(pose, now / 1000, aspect);
        if (phase === 'positioning') {
          setHint(view.hint);
          if (view.ready) {
            phase = 'countdown';
            recordFrom = now + COUNTDOWN * 1000;
            left = 0;
            setHint('');
            if (voice) say(`Ready. Starting in ${COUNTDOWN}.`);
          } else if (now >= giveUpAt) {
            return fail('We could not get a steady view of you, so the camera was turned off. Check the setup tips above, then start again.');
          } else speakHint(view.hint, now);
        } else if (view.lost) {
          // Out of view, or turned the wrong way: do not start a set the camera cannot read.
          position();
          setHint(view.hint);
        }
        if (phase !== 'countdown') return;
        if (now < recordFrom) {
          const l = Math.ceil((recordFrom - now) / 1000);
          if (l !== left) setState({ step: 'countdown', left: (left = l) });
          return;
        }
        phase = 'counting';
        setState({ step: 'counting' });
        if (voice) say('Go');
      }

      if (inFrame(movement, pose)) {
        if (hiddenSince !== undefined) setHint('');
        hiddenSince = undefined;
      } else {
        // A joint can hide for a moment in a good rep; only a longer gap is worth a message.
        hiddenSince ??= now;
        if (now - hiddenSince > 600) setHint((h) => h || (positionHint(movement, pose, aspect) ?? ''));
      }
      const t = (now - recordFrom) / 1000;
      frames.push({ t, pose });
      // The rules reread the whole set, so a few times a second is plenty.
      if (now - lastLive > 250) {
        lastLive = now;
        const n = liveCount(movement, frames, aspect);
        // Only up: the side being read can settle mid-set, and a count that drops back reads as a mistake.
        if (n > lastCount) {
          lastCount = n;
          setCount(n);
          // A hold says every 10 seconds; reps say each number.
          if (voice && (!hold || n >= shown + 10)) say(hold ? `${(shown = n - (n % 10))} seconds` : String(n));
        }
      }
      if (t >= LIVE_SECONDS) finish();
    };
    const loop = (id: number) => {
      if (stopped || id !== turn || !marker) return;
      try {
        step(marker);
      } catch (e) {
        console.error('live count failed', e);
        return fail('The checker stopped on this device. Close other tabs and apps, then try again.');
      }
      if (stopped) return;
      if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(() => loop(id));
      else requestAnimationFrame(() => loop(id));
    };

    /** A fresh set on the camera that is now open. */
    const begin = () => {
      const now = clockNow();
      switching = false;
      frames = [];
      check = readiness(movement);
      shown = lastCount = lastLive = 0;
      hiddenSince = undefined;
      said = '';
      saidAt = now;
      giveUpAt = now + LIVE_SECONDS * 1000;
      setCount(0);
      setHint(FIRST_HINT);
      position();
      loop(++turn);
    };

    /** Swap cameras and go back to positioning. Many phones open only one camera at a time, so the old one closes first. */
    const flip = async () => {
      if (stopped || switching || !turn) return;
      switching = true;
      turn++;
      phase = 'positioning';
      const old = camera;
      setNotice('');
      setState({ step: 'starting' });
      closeCamera();
      draw(canvas.current, null);
      try {
        await open(old === 'user' ? 'environment' : 'user');
      } catch {
        if (stopped) return;
        closeCamera();
        try {
          await open(old);
          setNotice('The other camera could not open, so this one stays on.');
        } catch (e) {
          return fail(cameraWhy(e));
        }
      }
      if (!stopped) begin();
    };

    session.current = { cancel, stop: () => (phase === 'counting' ? finish() : cancel()), flip: () => void flip() };
    try {
      await open(camera);
    } catch (e) {
      return fail(cameraWhy(e));
    }
    if (stopped) return;
    try {
      const loaded = await loadMarker();
      if (stopped) return loaded.close();
      marker = loaded;
      const awake = await navigator.wakeLock?.request('screen').catch(() => undefined);
      if (stopped) return void awake?.release().catch(() => undefined);
      lock = awake;
    } catch (e) {
      if (stopped) return;
      console.error('live count failed', e);
      return fail('The checker could not start. Check your connection, then try again. An older phone may not support it.');
    }
    begin();
  }

  function show(t: number) {
    if (state.step !== 'done') return;
    const nearest = state.frames.reduce<Frame | null>((best, f) => (!best || Math.abs(f.t - t) < Math.abs(best.t - t) ? f : best), null);
    draw(canvas.current, nearest?.pose ?? null);
    canvas.current?.parentElement?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  const unit = info.hold ? 'seconds' : count === 1 ? 'rep' : 'reps';
  const mirror = facing === 'user' ? '-scale-x-100' : '';
  const counting = state.step === 'counting';
  const status = {
    starting: 'Getting the camera and the checker ready…',
    positioning: hint,
    countdown: 'Get into your starting position.',
    counting: hint || 'Counting. Stop when your set is done.',
    idle: '',
    done: '',
    failed: '',
  }[state.step];

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-12">
      {/* Running: this same box covers the screen, above the site header (z-40). The picture takes all of it; the controls float in its corners, clear of the head and feet. */}
      <div
        ref={overlay}
        role={running ? 'dialog' : undefined}
        aria-modal={running ? true : undefined}
        aria-label={running ? `Live ${info.name.toLowerCase()} check` : undefined}
        tabIndex={running ? -1 : undefined}
        className={running ? 'fixed inset-0 z-50 bg-ink text-paper outline-none' : 'flex flex-col gap-4 lg:sticky lg:top-24'}
      >
        <div
          className={running ? 'absolute inset-0 overflow-hidden' : 'relative mx-auto w-full overflow-hidden bg-ink'}
          style={running ? undefined : { aspectRatio: ratio, maxWidth: `calc(70svh * ${ratio})` }}
        >
          <video ref={video} muted playsInline autoPlay className={`absolute inset-0 block size-full object-contain ${mirror}`} aria-label="Your camera" />
          <canvas ref={canvas} aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full object-contain ${mirror}`} />
          {state.step === 'countdown' ? (
            <p aria-live="assertive" className="absolute inset-0 m-0 flex items-center justify-center bg-ink/40 text-center text-paper [text-shadow:0_2px_16px_rgb(0_0_0/0.7)]">
              <span className="font-display text-[clamp(160px,45vmin,420px)] leading-none tabular-nums">{state.left}</span>
            </p>
          ) : null}
          {counting ? (
            <p className="pointer-events-none absolute left-[max(12px,env(safe-area-inset-left))] top-[max(12px,env(safe-area-inset-top))] m-0 flex flex-col rounded-card bg-ink/75 px-3 pb-1.5 pt-2.5 text-volt">
              <span aria-live="polite" className="font-display text-[clamp(88px,24vmin,220px)] leading-[0.85] tabular-nums">
                {count}
              </span>
              <span className="text-[16px] font-semibold uppercase tracking-wide">{unit}</span>
            </p>
          ) : null}
          {state.step === 'idle' || state.step === 'failed' ? (
            <p className="absolute inset-0 m-0 flex items-center justify-center p-8 text-center text-[16px] text-faint">Your camera shows here. Nothing is recorded.</p>
          ) : null}
        </div>
        {running ? (
          <>
            {/* Top right, opposite the count, and narrow enough to leave the middle clear. While a set counts well only screen readers get the text. */}
            <div
              role="status"
              className={
                counting && !hint && !notice
                  ? 'sr-only'
                  : 'pointer-events-none absolute right-[max(12px,env(safe-area-inset-right))] top-[max(12px,env(safe-area-inset-top))] flex w-max max-w-[min(42vw,340px)] flex-col gap-1 rounded-card bg-ink/80 px-3 py-2.5 landscape:max-w-[min(28vw,340px)]'
              }
            >
              <p className="m-0 text-[clamp(18px,5vmin,28px)] font-semibold leading-[1.2]">{status}</p>
              {notice ? <p className="m-0 text-[14px] leading-[1.3] text-paper">{notice}</p> : null}
            </div>
            {/* One button in each bottom corner, so the feet stay visible between them. The short label is part of the full name. */}
            <button
              type="button"
              onClick={() => session.current?.stop()}
              aria-label={counting ? 'Stop and check' : 'Stop camera'}
              className="absolute bottom-[max(12px,env(safe-area-inset-bottom))] left-[max(12px,env(safe-area-inset-left))] inline-flex min-h-14 min-w-20 items-center justify-center rounded-pill bg-volt px-5 text-[18px] font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper focus-visible:ring-[6px] focus-visible:ring-ink"
            >
              Stop
            </button>
            {/* aria-disabled, not disabled, so the button keeps the focus while the cameras swap. */}
            <button
              type="button"
              onClick={() => session.current?.flip()}
              aria-label={counting ? 'Flip and restart' : 'Flip camera'}
              aria-disabled={state.step === 'starting'}
              className="absolute bottom-[max(12px,env(safe-area-inset-bottom))] right-[max(12px,env(safe-area-inset-right))] inline-flex min-h-14 min-w-20 items-center justify-center rounded-pill border border-paper/60 bg-ink/80 px-5 text-[18px] font-semibold text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper focus-visible:ring-[6px] focus-visible:ring-ink aria-disabled:text-paper/60"
            >
              Flip
            </button>
          </>
        ) : (
          <>
            <button
              ref={startButton}
              type="button"
              onClick={start}
              className="inline-flex min-h-14 w-full items-center justify-center rounded-pill bg-volt px-6 text-[18px] font-semibold text-ink transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:translate-y-px"
            >
              {state.step === 'done' ? 'Count another set' : 'Start counting'}
            </button>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex min-h-11 items-center gap-2 text-[15px]">
                <input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} />
                Say the count out loud
              </label>
              <button
                type="button"
                onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}
                className="inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4"
              >
                {facing === 'user' ? 'Use the back camera' : 'Use the front camera'}
              </button>
            </div>
          </>
        )}
      </div>

      <div ref={results} tabIndex={-1} aria-live="polite" className="flex scroll-mt-24 flex-col gap-6 outline-none">
        {notice && !running ? <p className="m-0 rounded-card bg-mist p-5 text-[16px]">{notice}</p> : null}
        {state.step === 'idle' || running ? (
          <div className="flex flex-col gap-2 rounded-card bg-mist p-6">
            <p className="m-0 text-[18px] font-semibold">{running ? 'Counting while you train' : 'Count as you go'}</p>
            <p className="m-0 text-[16px] text-ink-soft">
              Prop your phone up {info.camera === 'front' ? 'facing you' : 'side on to you'}, tap Start, and step back. The camera fills the screen and tells you how to get into view. Once it sees you steadily, a {COUNTDOWN}-second countdown starts. The checker counts each {info.hold ? 'second you hold the position' : 'rep as you finish it'}
              {voice ? ' and says it out loud' : ''}. Tap Stop when you are done to see which {info.hold ? 'moments' : 'reps'} could be better. It stops by itself after {LIVE_SECONDS / 60} minutes.
            </p>
          </div>
        ) : null}
        {state.step === 'failed' ? (
          <div className="flex flex-col items-start gap-4 bg-danger-soft p-6">
            <p className="m-0 text-[16px] text-danger">{state.why}</p>
            <button type="button" onClick={onVideo} className="inline-flex min-h-12 items-center rounded-pill bg-ink px-7 text-[16px] font-medium text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
              Use a video instead
            </button>
          </div>
        ) : null}
        {report ? (
          'error' in report ? (
            <p className="m-0 rounded-card bg-mist p-6 text-[16px]">{report.error}</p>
          ) : (
            <Results report={report} info={info} before={previous[movement]} cut={false} show={show} again={start} againLabel="Count another set" />
          )
        ) : null}
        {admin && state.step === 'done' && state.frames.length ? <SaveClip info={info} frames={state.frames} aspect={state.aspect} read={`Live: ${state.frames.length} frames.`} /> : null}
      </div>
    </div>
  );
}

type ClipLabel = 'present' | 'absent' | 'unsure';

/**
 * Admin only: label this clip and download its pose points as a test fixture (docs/plans/form-check-roadmap.md, Phase 1).
 * Nothing is uploaded: the file lands in Downloads and goes into src/lib/__fixtures__/form-check/ by hand. Never the video.
 */
function SaveClip({ info, frames, aspect, read }: { info: MovementInfo; frames: Frame[]; aspect: number; read?: string }) {
  const faults = faultsOf(info.id);
  const [kind, setKind] = useState<'good' | 'bad'>('bad');
  const [labels, setLabels] = useState<Record<string, ClipLabel>>({});
  const [subtle, setSubtle] = useState(false);
  const [final, setFinal] = useState(false);

  function save() {
    const key = `form-check-clip-${info.id}-${kind}`;
    const n = Number(localStorage.getItem(key) ?? 0) + 1;
    localStorage.setItem(key, String(n));
    const fixture = {
      schema: 1,
      movement: info.id,
      view: info.camera,
      aspect,
      model: MODEL_NAME,
      checkerVersion: CHECKER_VERSION,
      frames,
      labels: { kind, subtle, final, faults: Object.fromEntries(faults.map((f) => [f, labels[f] ?? 'unsure'])) },
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(fixture)], { type: 'application/json' }));
    a.download = `${info.id}-${kind}-${n}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <section aria-labelledby="save-clip" className="flex flex-col gap-5 rounded-panel border-2 border-dashed border-line-strong p-6">
      <div className="flex flex-col gap-1">
        <h3 id="save-clip" className="m-0 text-[20px] font-semibold">
          Save test clip
        </h3>
        <p className="m-0 text-[14px] text-muted">Admin only. Downloads the pose points and your labels, never the video. {read}</p>
      </div>
      <fieldset className="m-0 flex flex-wrap gap-x-6 border-0 p-0">
        <legend className="mb-1 text-[15px] font-medium">This clip shows</legend>
        {(['good', 'bad'] as const).map((k) => (
          <label key={k} className="inline-flex min-h-11 items-center gap-2 text-[15px]">
            <input type="radio" name="clip-kind" checked={kind === k} onChange={() => setKind(k)} />
            {k === 'good' ? 'Good form' : 'A fault'}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        {faults.map((f) => (
          <label key={f} className="flex flex-col gap-1 text-[15px] font-medium">
            {f}
            <select
              value={labels[f] ?? 'unsure'}
              onChange={(e) => setLabels({ ...labels, [f]: e.target.value as ClipLabel })}
              className="min-h-11 rounded-xl border border-line-strong bg-paper px-3 text-[15px] font-normal"
            >
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="unsure">Unsure</option>
            </select>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-6">
        <label className="inline-flex min-h-11 items-center gap-2 text-[15px]">
          <input type="checkbox" checked={subtle} onChange={(e) => setSubtle(e.target.checked)} />
          The fault is subtle
        </label>
        <label className="inline-flex min-h-11 items-center gap-2 text-[15px]">
          <input type="checkbox" checked={final} onChange={(e) => setFinal(e.target.checked)} />
          Held out: a final test, never for tuning
        </label>
      </div>
      <button
        type="button"
        onClick={save}
        className="inline-flex min-h-12 items-center self-start rounded-pill bg-ink px-6 text-[16px] font-medium text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        Save test clip
      </button>
    </section>
  );
}
