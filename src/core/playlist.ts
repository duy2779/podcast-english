// Previous / next episode, in title order (101a → 101b → … → 102a).

export interface Adjacent {
  prev: string | null;
  next: string | null;
}

export function adjacentIds(episodes: readonly { id: string; title: string }[], current: string | null): Adjacent {
  const sorted = [...episodes].sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
  const i = sorted.findIndex((e) => e.id === current);
  if (i < 0) return { prev: null, next: null };
  return { prev: sorted[i - 1]?.id ?? null, next: sorted[i + 1]?.id ?? null };
}
