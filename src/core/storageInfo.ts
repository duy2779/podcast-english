/** 2_400_000 → "2,3 MB". One decimal under 10, none above. */
export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '—';
  const units = ['KB', 'MB', 'GB'];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  if (n > 0 && v < 1 && i === 0) v = 1;
  const s = v < 10 && i > 0 ? v.toFixed(1).replace(/\.0$/, '') : String(Math.round(v));
  return `${s.replace('.', ',')} ${units[i]}`;
}
