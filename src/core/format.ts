const pad = (n: number) => String(n).padStart(2, '0');

/** 1491 → "24:51", 3723 → "1:02:03". */
export function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '--:--';
  const t = Math.floor(sec);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function progressRatio(position: number, duration: number): number {
  return duration > 0 ? Math.min(1, Math.max(0, position / duration)) : 0;
}

export function progressLabel(position: number, duration: number): string {
  const r = progressRatio(position, duration);
  if (r <= 0) return 'Chưa nghe';
  if (r >= 0.97) return 'Đã nghe xong';
  return `Đã nghe ${Math.round(r * 100)}%`;
}

/** Short label for the episode tile: a leading/explicit episode number, else initials. */
export function episodeBadge(title: string): string {
  const num = /^(\d+[a-z]?)\b/i.exec(title) ?? /\b(?:ep(?:isode)?|tập)\.?\s*(\d+)/i.exec(title);
  if (num) return num[1];
  const letters = title.split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase());
  return letters.slice(0, 2).join('') || '?';
}
