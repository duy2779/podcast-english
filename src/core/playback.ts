import { progressRatio } from './format';

export const SKIP_SECONDS = 15;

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
