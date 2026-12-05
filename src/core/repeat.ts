// Pure helpers for "repeat this line" (A-B loop) and the transcript font size.
import type { Segment } from './transcript';

export interface LoopRange {
  start: number;
  end: number;
}

const PAD_BEFORE = 0.1;
const PAD_AFTER = 0.2;
/** How far outside the loop a seek may land before the loop is cancelled. */
const DRIFT = 0.5;

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Loop range for one line, padded so the first and last word are not clipped. */
export function loopRange(seg: Pick<Segment, 'start' | 'end'>): LoopRange {
  return { start: round(Math.max(0, seg.start - PAD_BEFORE)), end: round(seg.end + PAD_AFTER) };
}

/** Where to jump back to once playback reaches the end of the loop, else null. */
export function loopRestart(r: LoopRange, t: number): number | null {
  return t >= r.end ? r.start : null;
}

/** True when a seek lands clearly outside the loop (the user moved elsewhere). */
export function outsideLoop(r: LoopRange, t: number): boolean {
  return t < r.start - DRIFT || t > r.end + DRIFT;
}

export const FONT = { min: 20, max: 34, step: 2, default: 26 } as const;

const clampFont = (n: number) => Math.min(FONT.max, Math.max(FONT.min, n));

export function stepFontSize(size: number, dir: 1 | -1): number {
  return clampFont(size + dir * FONT.step);
}

export function parseFontSize(saved: string | null): number {
  const n = Number(saved);
  return saved !== null && Number.isFinite(n) && n > 0 ? clampFont(n) : FONT.default;
}
