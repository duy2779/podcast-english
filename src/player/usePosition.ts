import { useEffect, useState } from 'preact/hooks';
import { locate } from '../core/sync';
import type { Segment } from '../core/transcript';
import { currentTime, usePlayer } from './engine';

export interface Position {
  segment: number;
  word: number;
}

/** Line and word being spoken. Polls every animation frame while playing,
 *  because `timeupdate` fires only ~4×/s and word highlights would lag. */
export function usePosition(segments: readonly Segment[] | undefined): Position {
  const { playing, time } = usePlayer();
  const [pos, setPos] = useState<Position>({ segment: -1, word: -1 });

  useEffect(() => {
    if (!segments?.length) return;
    let raf = 0;
    const tick = () => {
      const next = locate(segments, currentTime());
      setPos((prev) => (prev.segment === next.segment && prev.word === next.word ? prev : next));
      if (playing) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [segments, playing, time]);

  return pos;
}
