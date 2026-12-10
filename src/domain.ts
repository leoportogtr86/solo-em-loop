const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const VIDEO_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'www.youtube-nocookie.com'];
export const MIN_LOOP = 0.8;

export type Segment = { a: number; b: number };
export type SavedSegment = Segment & { id: string; name: string; note: string; rate: number };
export type Mode = 'loop' | 'training';
export type Phase = { kind: 'idle' } | { kind: 'listening' } | { kind: 'resting'; until: number };
export type Action = { phase: Phase; effect?: 'pause' | 'restart' };

export function videoId(input: string): string | null {
  try {
    const raw = input.trim();
    const url = new URL(raw.includes('://') ? raw : 'https://' + raw);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) return null;
    const [, route, id, extra] = url.pathname.split('/');
    const value = url.hostname === 'youtu.be' && !id ? route
      : !VIDEO_HOSTS.includes(url.hostname) ? null
      : route === 'watch' && !id ? url.searchParams.get('v')
      : ['embed', 'shorts', 'live'].includes(route) && !extra ? id : null;
    return value && VIDEO_ID.test(value) ? value : null;
  } catch { return null; }
}

export function validSegment(a: number | null, b: number | null, duration: number): Segment | null {
  if (a === null || b === null || ![a,b,duration].every(Number.isFinite)) return null;
  return a >= 0 && b <= duration && b - a >= MIN_LOOP - 1e-8 ? { a, b } : null;
}

export function timeCode(seconds: number): string {
  const units = Math.max(0, Math.round(seconds * 10));
  return String(Math.floor(units / 600)).padStart(2, '0') + ':' + (units % 600 / 10).toFixed(1).padStart(4, '0');
}

export function step(phase: Phase, now: number, atEnd: boolean, mode: Mode, restSeconds: number): Action {
  if (phase.kind === 'resting' && now >= phase.until) return { phase: { kind: 'listening' }, effect: 'restart' };
  if (phase.kind !== 'listening' || !atEnd) return { phase };
  return mode === 'training'
    ? { phase: { kind: 'resting', until: now + restSeconds * 1000 }, effect: 'pause' }
    : { phase, effect: 'restart' };
}
