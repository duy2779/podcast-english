import type { Route } from '../core/router';
import { RESTART_SECONDS, prevAction } from '../core/playlist';
import { currentTime, seek, usePlayer } from '../player/engine';
import { goToEpisode, useAdjacent } from '../player/useAdjacent';

function TrackIcon({ dir, size }: { dir: 'prev' | 'next'; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {dir === 'prev' ? (
        <>
          <rect x="5" y="5" width="2.4" height="14" rx="1" />
          <path d="M19 5.8v12.4a.8.8 0 0 1-1.25.66L9.3 12.66a.8.8 0 0 1 0-1.32l8.45-6.2A.8.8 0 0 1 19 5.8z" />
        </>
      ) : (
        <>
          <rect x="16.6" y="5" width="2.4" height="14" rx="1" />
          <path d="M5 5.8v12.4a.8.8 0 0 0 1.25.66l8.45-6.2a.8.8 0 0 0 0-1.32l-8.45-6.2A.8.8 0 0 0 5 5.8z" />
        </>
      )}
    </svg>
  );
}

/** Previous / next episode, both starting from the beginning.
 *  Previous first restarts the current episode (once past its first seconds), like a music player.
 *  Disabled when there is nothing to do. */
export function TrackButton({ dir, id, route, size = 24 }: { dir: 'prev' | 'next'; id: string | null; route: Route; size?: number }) {
  const adj = useAdjacent(id);
  const { time } = usePlayer();
  const target = adj[dir];
  const canRestart = dir === 'prev' && !!id && time > RESTART_SECONDS;
  const onClick = () => {
    if (dir === 'prev' && prevAction(currentTime(), !!target) === 'restart') seek(0);
    else if (target) goToEpisode(target, route);
  };
  return (
    <button
      class="track-btn"
      disabled={!target && !canRestart}
      onClick={onClick}
      aria-label={dir === 'prev' ? 'Tập trước' : 'Tập sau'}
    >
      <TrackIcon dir={dir} size={size} />
    </button>
  );
}
