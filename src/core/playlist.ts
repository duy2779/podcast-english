// Previous / next episode, in title order (101a → 101b → … → 102a).

export interface Adjacent {
  prev: string | null;
  next: string | null;
}

/** Within this many seconds of the start, "previous" goes to the previous episode; later, it restarts this one. */
export const RESTART_SECONDS = 3;

/** What the previous button does, like a music player: restart the episode, or go to the one before. */
export function prevAction(time: number, hasPrev: boolean): 'restart' | 'previous' {
  return time > RESTART_SECONDS || !hasPrev ? 'restart' : 'previous';
}

export function adjacentIds(episodes: readonly { id: string; title: string }[], current: string | null): Adjacent {
  const sorted = [...episodes].sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
  const i = sorted.findIndex((e) => e.id === current);
  if (i < 0) return { prev: null, next: null };
  return { prev: sorted[i - 1]?.id ?? null, next: sorted[i + 1]?.id ?? null };
}
