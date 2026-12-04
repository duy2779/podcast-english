import { describe, expect, it } from 'vitest';
import { estimateWords, parseSubtitles } from './srt';

describe('estimateWords', () => {
  it('splits time by letter count', () => {
    expect(estimateWords('a bbb', 0, 4)).toEqual([{ w: 'a', s: 0, e: 1 }, { w: 'bbb', s: 1, e: 4 }]);
  });
  it('gives punctuation-only tokens a minimum weight', () => {
    const w = estimateWords('yes — no', 0, 3);
    expect(w.map((x) => x.w)).toEqual(['yes', '—', 'no']);
    expect(w[1].e - w[1].s).toBeGreaterThan(0);
    expect(w[2].e).toBe(3);
  });
  it('returns nothing for empty text', () => {
    expect(estimateWords('   ', 0, 1)).toEqual([]);
  });
});

const SRT = `1
00:00:01,000 --> 00:00:03,500
Most of us think
change has to be dramatic.

2
00:00:04,000 --> 00:01:05,250
<i>Small</i> habits.
`;

const VTT = `WEBVTT

NOTE a comment

00:01.000 --> 00:03.500 align:start
Hello <b>world</b>

intro
01:00:00.000 --> 01:00:02.000
Bye.
`;

describe('parseSubtitles', () => {
  it('reads SRT with CRLF and multi-line cues', () => {
    const t = parseSubtitles(SRT.replace(/\n/g, '\r\n'), 'episode-12.srt');
    expect(t.title).toBe('episode-12');
    expect(t.estimated).toBe(true);
    expect(t.segments).toHaveLength(2);
    expect(t.segments[0]).toMatchObject({ start: 1, end: 3.5, text: 'Most of us think change has to be dramatic.' });
    expect(t.segments[0].words).toHaveLength(9);
    expect(t.segments[1]).toMatchObject({ start: 4, end: 65.25, text: 'Small habits.' });
    expect(t.duration).toBe(65.25);
  });
  it('reads VTT with short times, settings, cue ids and notes', () => {
    const t = parseSubtitles(VTT, 'x.vtt');
    expect(t.segments.map((s) => [s.start, s.end, s.text])).toEqual([
      [1, 3.5, 'Hello world'],
      [3600, 3602, 'Bye.'],
    ]);
  });
  it('rejects a file without any cue', () => {
    expect(() => parseSubtitles('hello', 'a.srt')).toThrow(/phụ đề/);
  });
});
