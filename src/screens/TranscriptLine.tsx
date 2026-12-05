import { Fragment } from 'preact';
import { memo } from 'preact/compat';
import type { Segment } from '../core/transcript';

export type LineState = 'past' | 'current' | 'future';

/** One transcript line. Only the current line gets word highlights; memo keeps
 *  the other lines from re-rendering on every word change. */
export const LineText = memo(function LineText({ seg, state, word }: { seg: Segment; state: LineState; word: number }) {
  if (state !== 'current') return <span class={`line-text ${state}`}>{seg.text}</span>;
  return (
    <span class="line-text current">
      {seg.words.map((w, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span class={i < word ? 'w said' : i === word ? 'w now' : 'w'}>{w.w}</span>
        </Fragment>
      ))}
    </span>
  );
});

export function lineState(i: number, current: number): LineState {
  return i < current ? 'past' : i === current ? 'current' : 'future';
}
