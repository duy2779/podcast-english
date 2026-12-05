import type { Segment, Word } from './transcript';

/** Index of the last item whose start ≤ t, or -1. Items must be sorted by start. */
function lastStartingBefore<T>(items: readonly T[], t: number, start: (x: T) => number): number {
  let lo = 0;
  let hi = items.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (start(items[mid]) <= t) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

/** Line being spoken at time t. During a gap the previous line stays current. */
export const findSegmentIndex = (segments: readonly Segment[], t: number) =>
  lastStartingBefore(segments, t, (s) => s.start);

/** Word being spoken at time t inside one line. */
export const findWordIndex = (words: readonly Word[], t: number) =>
  lastStartingBefore(words, t, (w) => w.s);

export function locate(segments: readonly Segment[], t: number): { segment: number; word: number } {
  const segment = findSegmentIndex(segments, t);
  const word = segment < 0 ? -1 : findWordIndex(segments[segment].words, t);
  return { segment, word };
}

/** Indices of up to 3 lines around `current` (before, current, after) for the player's preview card. */
export function previewWindow(count: number, current: number): number[] {
  if (count <= 0) return [];
  const size = Math.min(3, count);
  const first = Math.max(0, Math.min(current - 1, count - size));
  return Array.from({ length: size }, (_, i) => first + i);
}
