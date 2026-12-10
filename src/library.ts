import { validSegment, type SavedSegment } from './domain.ts';

const prefix = 'solo-em-loop/segments/v1/';

export function readSegments(video: string): SavedSegment[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(prefix + video) ?? '[]');
    return Array.isArray(data) ? data.filter((row): row is SavedSegment =>
      row && typeof row.id === 'string' && typeof row.name === 'string' &&
      typeof row.note === 'string' && Number.isFinite(row.rate) &&
      !!validSegment(row.a, row.b, Number.MAX_SAFE_INTEGER)
    ) : [];
  } catch { return []; }
}

export function writeSegments(video: string, rows: SavedSegment[]): boolean {
  try {
    localStorage.setItem(prefix + video, JSON.stringify(rows));
    return true;
  } catch { return false; }
}
