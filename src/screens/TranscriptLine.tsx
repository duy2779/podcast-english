import { Fragment } from 'preact';
import { memo } from 'preact/compat';
import type { Segment } from '../core/transcript';

export type LineState = 'past' | 'current' | 'future';

/** One transcript line. Only the current line gets word highlights; memo keeps
 *  the other lines from re-rendering on every word change. */
export const LineText = memo(function LineText({
  seg,
  state,
  word,
  onWord,
}: {
  seg: Segment;
  state: LineState;
  word: number;
  /** When set, the current line's words are buttons (tap a word → dictionary). */
  onWord?: (index: number) => void;
}) {
  if (state !== 'current') return <span class={`line-text ${state}`}>{seg.text}</span>;
  return (
    <span class="line-text current">
      {seg.words.map((w, i) => {
        const cls = i < word ? 'w said' : i === word ? 'w now' : 'w';
        return (
          <Fragment key={i}>
            {i > 0 && ' '}
            {onWord ? (
              <button class={cls} onClick={() => onWord(i)}>
                {w.w}
              </button>
            ) : (
              <span class={cls}>{w.w}</span>
            )}
          </Fragment>
        );
      })}
    </span>
  );
});

export function lineState(i: number, current: number): LineState {
  return i < current ? 'past' : i === current ? 'current' : 'future';
}
