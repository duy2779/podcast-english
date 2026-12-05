import { useEffect, useState } from 'preact/hooks';
import { type Adjacent, adjacentIds } from '../core/playlist';
import { href, type Route } from '../core/router';
import { listEpisodes } from '../storage/db';
import { getState, load, play } from './engine';

/** Previous / next episode ids around `id`, in title order. */
export function useAdjacent(id: string | null): Adjacent {
  const [adj, setAdj] = useState<Adjacent>({ prev: null, next: null });
  useEffect(() => {
    let live = true;
    listEpisodes()
      .then((eps) => live && setAdj(adjacentIds(eps, id)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [id]);
  return adj;
}

/** Switches to another episode on the same screen, from its start, and keeps playing if it was playing. */
export async function goToEpisode(id: string, route: Route): Promise<void> {
  const wasPlaying = getState().playing;
  if (!(await load(id, { fromStart: true }))) return;
  location.replace(`${href(route)}?id=${encodeURIComponent(id)}`);
  if (wasPlaying) play();
}
