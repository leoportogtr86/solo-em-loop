import type { Segment } from './domain.ts';

export type Rewind = { source: 'buffer' | 'network'; deadline: number };

export function beginRewind(now: number, source: Rewind['source'] = 'buffer'): Rewind {
  return { source, deadline: now + (source === 'buffer' ? 750 : 12000) };
}

export function inspectRewind(
  rewind: Rewind, range: Segment, now: number, position: number, canSettle: boolean
): 'settled' | 'wait' | 'retry' | 'timeout' {
  // Observing B again is not proof of a successful seek. Leave a margin for short loops.
  const nearStart = range.a + Math.min(0.4, (range.b - range.a) / 2);
  if (canSettle && Number.isFinite(position) && position <= nearStart) return 'settled';
  if (now < rewind.deadline) return 'wait';
  return rewind.source === 'buffer' ? 'retry' : 'timeout';
}
