import { describe, expect, it } from 'vitest';
import { FONT, loopRange, loopRestart, outsideLoop, parseFontSize, stepFontSize } from './repeat';

const seg = { start: 12.4, end: 16.85, text: 'x', words: [] };

describe('loopRange', () => {
  it('pads the line a little on both sides', () => {
    expect(loopRange(seg)).toEqual({ start: 12.3, end: 17.05 });
  });
  it('never starts before 0', () => {
    expect(loopRange({ ...seg, start: 0.05 }).start).toBe(0);
  });
});

describe('loopRestart', () => {
  const r = { start: 12.3, end: 17.05 };
  it('returns the loop start once playback reaches the end', () => {
    expect(loopRestart(r, 17.05)).toBe(12.3);
    expect(loopRestart(r, 18)).toBe(12.3);
  });
  it('returns null inside the loop', () => {
    expect(loopRestart(r, 15)).toBeNull();
  });
});

describe('outsideLoop', () => {
  const r = { start: 12.3, end: 17.05 };
  it('detects a seek that leaves the line', () => {
    expect(outsideLoop(r, 5)).toBe(true);
    expect(outsideLoop(r, 30)).toBe(true);
  });
  it('allows the loop jump itself and small drift', () => {
    expect(outsideLoop(r, 12.3)).toBe(false);
    expect(outsideLoop(r, 17.3)).toBe(false);
  });
});

describe('font size', () => {
  it('steps by 2 and stays in range', () => {
    expect(stepFontSize(26, 1)).toBe(28);
    expect(stepFontSize(26, -1)).toBe(24);
    expect(stepFontSize(FONT.max, 1)).toBe(FONT.max);
    expect(stepFontSize(FONT.min, -1)).toBe(FONT.min);
  });
  it('parses a saved value or falls back to the default', () => {
    expect(parseFontSize('30')).toBe(30);
    expect(parseFontSize(null)).toBe(FONT.default);
    expect(parseFontSize('abc')).toBe(FONT.default);
    expect(parseFontSize('99')).toBe(FONT.max);
  });
});
