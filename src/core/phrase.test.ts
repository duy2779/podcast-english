import { describe, expect, it } from 'vitest';
import { MAX_PHRASE, extendSelection, inSelection, phraseKey } from './phrase';

describe('phraseKey', () => {
  it('uses the word key for a single word', () => {
    expect(phraseKey(['Change', "Habit's,"], 1, 1)).toBe('habit');
  });
  it('joins the words of a phrase, lowercase, without edge punctuation', () => {
    expect(phraseKey(['I', 'Look', 'forward', 'to,', 'it.'], 1, 3)).toBe('look forward to');
    expect(phraseKey(['“It’s', 'time”'], 0, 2)).toBe("it's time");
  });
});

describe('extendSelection', () => {
  const sel = { start: 2, count: 1 };
  it('grows with the word just before or just after', () => {
    expect(extendSelection(sel, 3, 10)).toEqual({ start: 2, count: 2 });
    expect(extendSelection(sel, 1, 10)).toEqual({ start: 1, count: 2 });
  });
  it('shrinks when tapping the first or last word of a phrase', () => {
    expect(extendSelection({ start: 2, count: 3 }, 2, 10)).toEqual({ start: 3, count: 2 });
    expect(extendSelection({ start: 2, count: 3 }, 4, 10)).toEqual({ start: 2, count: 2 });
  });
  it('keeps a single word when tapping it again', () => {
    expect(extendSelection(sel, 2, 10)).toEqual(sel);
  });
  it('starts over on a word that is not next to the selection', () => {
    expect(extendSelection({ start: 2, count: 3 }, 8, 10)).toEqual({ start: 8, count: 1 });
    expect(extendSelection({ start: 2, count: 3 }, 3, 10)).toEqual({ start: 3, count: 1 });
  });
  it('stops growing at the maximum length', () => {
    expect(extendSelection({ start: 0, count: MAX_PHRASE }, MAX_PHRASE, 20)).toEqual({ start: 0, count: MAX_PHRASE });
  });
  it('ignores taps outside the sentence', () => {
    expect(extendSelection(sel, 10, 10)).toEqual(sel);
  });
});

describe('inSelection', () => {
  it('tells whether a word index is part of the selection', () => {
    expect([1, 2, 3, 4].map((i) => inSelection({ start: 2, count: 2 }, i))).toEqual([false, true, true, false]);
  });
});
