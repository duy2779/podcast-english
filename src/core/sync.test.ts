import { describe, expect, it } from 'vitest';
import { findSegmentIndex, findWordIndex, locate, previewWindow } from './sync';
import type { Segment } from './transcript';

const seg = (start: number, end: number, words: [string, number, number][]): Segment => ({
  start, end, text: words.map((w) => w[0]).join(' '),
  words: words.map(([w, s, e]) => ({ w, s, e })),
});
const segments = [
  seg(1, 3, [['One', 1, 1.5], ['two', 1.6, 2.2], ['three.', 2.3, 3]]),
  seg(4, 5, [['Four', 4, 4.4], ['five.', 4.5, 5]]),
  seg(5, 7, [['Six', 5, 6], ['seven.', 6.2, 7]]),
];

describe('findSegmentIndex', () => {
  it('returns -1 before the first line or for no lines', () => {
    expect(findSegmentIndex(segments, 0)).toBe(-1);
    expect(findSegmentIndex([], 10)).toBe(-1);
  });
  it('finds the line being spoken', () => {
    expect(findSegmentIndex(segments, 1)).toBe(0);
    expect(findSegmentIndex(segments, 2.9)).toBe(0);
    expect(findSegmentIndex(segments, 4.2)).toBe(1);
    expect(findSegmentIndex(segments, 6)).toBe(2);
  });
  it('keeps the previous line during a gap and after the end', () => {
    expect(findSegmentIndex(segments, 3.5)).toBe(0);
    expect(findSegmentIndex(segments, 99)).toBe(2);
  });
  it('switches exactly at the next start when lines touch', () => {
    expect(findSegmentIndex(segments, 5)).toBe(2);
  });
  it('works on many lines', () => {
    const many = Array.from({ length: 5000 }, (_, i) => seg(i, i + 0.9, [['x', i, i + 0.5]]));
    expect(findSegmentIndex(many, 3210.95)).toBe(3210);
  });
});

describe('findWordIndex', () => {
  it('finds the word being spoken, -1 before the first word', () => {
    const w = segments[0].words;
    expect(findWordIndex(w, 0.5)).toBe(-1);
    expect(findWordIndex(w, 1.2)).toBe(0);
    expect(findWordIndex(w, 1.55)).toBe(0);
    expect(findWordIndex(w, 1.6)).toBe(1);
    expect(findWordIndex(w, 9)).toBe(2);
  });
});

describe('locate', () => {
  it('returns line and word indexes together', () => {
    expect(locate(segments, 4.6)).toEqual({ segment: 1, word: 1 });
    expect(locate(segments, 0)).toEqual({ segment: -1, word: -1 });
  });
});

describe('previewWindow', () => {
  it('returns the line before, the current line and the line after', () => {
    expect(previewWindow(10, 4)).toEqual([3, 4, 5]);
  });
  it('clamps at the edges and before the first line', () => {
    expect(previewWindow(10, 0)).toEqual([0, 1, 2]);
    expect(previewWindow(10, -1)).toEqual([0, 1, 2]);
    expect(previewWindow(10, 9)).toEqual([7, 8, 9]);
    expect(previewWindow(2, 1)).toEqual([0, 1]);
    expect(previewWindow(0, -1)).toEqual([]);
  });
});
