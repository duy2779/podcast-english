import { progressRatio } from './format';

export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
export const SKIP_SECONDS = 15;

/** Next speed in the list (wraps to the slowest). */
export function nextSpeed(current: number): number {
  return SPEEDS.find((s) => s > current + 1e-6) ?? SPEEDS[0];
}

export function formatRate(rate: number): string {
  return `${Number.isInteger(rate) ? rate.toFixed(1) : String(rate)}×`;
}

export function clampTime(t: number, duration: number): number {
  if (!Number.isFinite(t) || t < 0) return 0;
  return Number.isFinite(duration) && duration > 0 ? Math.min(t, duration) : t;
}

export function skipTime(t: number, delta: number, duration: number): number {
  return clampTime(t + delta, duration);
}

/** Where to start playing: the saved position, or 0 when the episode was finished. */
export function resumeAt(position: number, duration: number): number {
  return progressRatio(position, duration) >= 0.97 ? 0 : clampTime(position, duration);
}

export function remainingLabel(t: number, duration: number): string {
  if (!Number.isFinite(duration) || duration <= 0) return '';
  const left = duration - t;
  if (left < 1) return 'Đã nghe xong';
  return `Còn ${Math.ceil(left / 60)} phút`;
}
