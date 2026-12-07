import { describe, expect, it } from 'vitest';
import { filterSaved, savedSegment, sourceLabel } from './savedWords';
import type { SavedWord } from '../storage/db';

const w = (word: string, sentence: string, savedAt = 0): SavedWord => ({
  word,
  episodeId: 'e1',
  episodeTitle: '101a Daily habits',
  segmentIndex: 2,
  time: 12.4,
  end: 15.2,
  sentence,
  words: sentence.split(' '),
  wordIndex: 1,
  savedAt,
});

describe('filterSaved', () => {
  const list = [w('dramatic', 'Change has to be dramatic.'), w('routine', 'A whole new Routine.')];

  it('returns everything for an empty query', () => {
    expect(filterSaved(list, '  ')).toHaveLength(2);
  });

  it('matches the word or the sentence, ignoring case', () => {
    expect(filterSaved(list, 'DRAM').map((x) => x.word)).toEqual(['dramatic']);
    expect(filterSaved(list, 'whole new routine').map((x) => x.word)).toEqual(['routine']);
  });

  it('matches the meaning written by the user', () => {
    const own = { ...w('look forward to', 'I look forward to it.'), note: 'mong chờ' };
    expect(filterSaved([own, ...list], 'mong cho').map((x) => x.word)).toEqual(['look forward to']);
  });

  it('ignores accents and curly quotes in the query', () => {
    expect(filterSaved(list, 'dràmatic').map((x) => x.word)).toEqual(['dramatic']);
    expect(filterSaved([w("can't", "I can't stop.")], 'can’t')).toHaveLength(1);
  });
});

describe('savedSegment', () => {
  it('rebuilds a segment the dictionary sheet can show', () => {
    const seg = savedSegment(w('has', 'Change has to be dramatic.'));
    expect(seg).toMatchObject({ start: 12.4, end: 15.2, text: 'Change has to be dramatic.' });
    expect(seg.words.map((x) => x.w)).toEqual(['Change', 'has', 'to', 'be', 'dramatic.']);
  });
});

describe('sourceLabel', () => {
  it('shows the episode and the sentence time', () => {
    expect(sourceLabel(w('x', 'x'))).toBe('101a Daily habits · 0:12');
  });
});
