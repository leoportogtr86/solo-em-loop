import type { Segment } from './domain.ts';

const MAX_REWIND_WAIT_MS = 12000;

export function rewindDeadline(now: number): number {
  return now + MAX_REWIND_WAIT_MS;
}

export function inspectRewind(
  deadline: number, range: Segment, now: number, position: number, playing: boolean
): 'settled' | 'wait' | 'timeout' {
  // With a short loop or a delayed sample, playback can already be past A.
  if (playing && Number.isFinite(position) && position >= 0 && position < range.b) return 'settled';
  return now < deadline ? 'wait' : 'timeout';
}
