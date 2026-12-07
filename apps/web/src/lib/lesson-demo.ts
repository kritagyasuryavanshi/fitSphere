// How-to-perform data: the clip window of the lesson video, key positions and do/don't pairs.

export type Position = { label: string; cue: string; at: number | null };
export type Fault = { wrong: string; right: string };

/** Seconds from "42", "0:42" or "1:02:05"; null for blank, NaN for anything unreadable. */
export function parseClock(input: string): number | null {
  const s = input.trim();
  if (!s) return null;
  if (!/^\d{1,5}(:\d{1,2}){0,2}$/.test(s)) return NaN;
  const parts = s.split(':').map(Number);
  if (parts.slice(1).some((p) => p > 59)) return NaN;
  return parts.reduce((total, p) => total * 60 + p, 0);
}

/** 42 -> "0:42", 3725 -> "1:02:05". */
export function formatClock(seconds: number | null): string {
  if (seconds == null) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** The clip window rules save_content_demo checks again: end after start, at most 2 minutes. */
export function clipError(start: number | null, end: number | null): string | null {
  if (Number.isNaN(start) || Number.isNaN(end)) return 'Write times as seconds or minutes:seconds, like 42 or 0:42.';
  if (end == null) return null;
  if (end <= (start ?? 0)) return 'The end must come after the start.';
  if (end - (start ?? 0) > 120) return 'Keep the clip to 2 minutes or less. 5 to 10 seconds of the movement works best.';
  return null;
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Positions from the database json; anything malformed is dropped. */
export function toPositions(raw: unknown): Position[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((p) => ({
      label: text(p?.label, 40),
      cue: text(p?.cue, 200),
      at: typeof p?.at === 'number' && p.at >= 0 ? Math.floor(p.at) : null,
    }))
    .filter((p) => p.label)
    .slice(0, 4);
}

export function toFaults(raw: unknown): Fault[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((f) => ({ wrong: text(f?.wrong, 200), right: text(f?.right, 200) }))
    .filter((f) => f.wrong || f.right)
    .slice(0, 6);
}

/** The YouTube embed for a muted loop of just the movement. */
export function loopEmbedUrl(id: string, start: number | null, end: number | null, origin?: string) {
  const q = new URLSearchParams({ autoplay: '1', mute: '1', playsinline: '1', rel: '0', controls: '0', modestbranding: '1', enablejsapi: '1' });
  if (start) q.set('start', String(start));
  if (end) q.set('end', String(end));
  if (origin) q.set('origin', origin);
  return `https://www.youtube-nocookie.com/embed/${id}?${q}`;
}
