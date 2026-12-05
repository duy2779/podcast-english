import type { Route } from '../core/router';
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

/** "Previous episode" or "next episode" button; disabled at either end of the library. */
export function TrackButton({ dir, id, route, size = 24 }: { dir: 'prev' | 'next'; id: string | null; route: Route; size?: number }) {
  const adj = useAdjacent(id);
  const target = adj[dir];
  return (
    <button
      class="track-btn"
      disabled={!target}
      onClick={() => target && goToEpisode(target, route)}
      aria-label={dir === 'prev' ? 'Tập trước' : 'Tập sau'}
    >
      <TrackIcon dir={dir} size={size} />
    </button>
  );
}
