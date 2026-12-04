import { describe, expect, it } from 'vitest';
import { parseTranscriptJson, TranscriptError } from './transcript';
import sampleRaw from '../../samples/sample.json?raw';

const base = {
  version: 1,
  language: 'en',
  title: 'Ep',
  audioFile: 'ep.mp3',
  duration: 10,
  segments: [
    { start: 1, end: 2, text: 'Hi there.', words: [{ w: 'Hi', s: 1, e: 1.4 }, { w: 'there.', s: 1.5, e: 2 }] },
  ],
};
const parse = (o: unknown) => parseTranscriptJson(JSON.stringify(o));

describe('parseTranscriptJson', () => {
  it('reads a valid file', () => {
    const t = parse(base);
    expect(t.title).toBe('Ep');
    expect(t.segments[0].words[1]).toEqual({ w: 'there.', s: 1.5, e: 2 });
    expect(t.estimated).toBe(false);
  });
  it('reads the sample file', () => {
    const t = parseTranscriptJson(sampleRaw);
    expect(t.segments.length).toBeGreaterThan(3);
    for (const s of t.segments) expect(s.words.length).toBeGreaterThan(0);
  });
  it('accepts a UTF-8 BOM', () => {
    expect(parseTranscriptJson('\uFEFF' + JSON.stringify(base)).title).toBe('Ep');
  });
  it('fills defaults for missing optional fields', () => {
    const t = parse({ version: 1, segments: base.segments });
    expect(t.language).toBe('en');
    expect(t.title).toBe('');
    expect(t.duration).toBe(2);
  });
  it('estimates word times when a line has no words', () => {
    const t = parse({ ...base, segments: [{ start: 0, end: 4, text: 'aa bb' }] });
    expect(t.estimated).toBe(true);
    expect(t.segments[0].words).toEqual([{ w: 'aa', s: 0, e: 2 }, { w: 'bb', s: 2, e: 4 }]);
  });
  it('sorts lines and words by time', () => {
    const t = parse({
      ...base,
      segments: [
        { start: 5, end: 6, text: 'b', words: [{ w: 'b', s: 5, e: 6 }] },
        { start: 1, end: 3, text: 'x y', words: [{ w: 'y', s: 2, e: 3 }, { w: 'x', s: 1, e: 2 }] },
      ],
    });
    expect(t.segments.map((s) => s.start)).toEqual([1, 5]);
    expect(t.segments[0].words.map((w) => w.w)).toEqual(['x', 'y']);
  });
  it('rejects broken input with a clear message', () => {
    expect(() => parseTranscriptJson('{oops')).toThrow(TranscriptError);
    expect(() => parse([])).toThrow(/đối tượng/);
    expect(() => parse({ ...base, version: 2 })).toThrow(/version/);
    expect(() => parse({ ...base, segments: 'x' })).toThrow(/segments/);
    expect(() => parse({ ...base, segments: [{ start: 'a', end: 2, text: 'x' }] })).toThrow(/segments\[0\]\.start/);
    expect(() => parse({ ...base, segments: [{ start: 3, end: 2, text: 'x' }] })).toThrow(/segments\[0\]/);
    expect(() =>
      parse({ ...base, segments: [{ start: 1, end: 2, text: 'x', words: [{ w: 'x', s: 1 }] }] }),
    ).toThrow(/segments\[0\]\.words\[0\]\.e/);
  });
});
