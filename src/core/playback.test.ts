import { describe, expect, it } from 'vitest';
import { SPEEDS, clampTime, formatRate, nextSpeed, remainingLabel, resumeAt, skipTime } from './playback';

describe('nextSpeed', () => {
  it('cycles through the speed list and wraps', () => {
    expect(SPEEDS).toEqual([0.5, 0.75, 1, 1.25, 1.5, 2]);
    expect(nextSpeed(1)).toBe(1.25);
    expect(nextSpeed(2)).toBe(0.5);
  });
  it('snaps an unknown speed to the next larger one', () => {
    expect(nextSpeed(1.1)).toBe(1.25);
    expect(nextSpeed(9)).toBe(0.5);
  });
});

describe('formatRate', () => {
  it('shows one decimal at least', () => {
    expect(formatRate(1)).toBe('1.0×');
    expect(formatRate(0.75)).toBe('0.75×');
    expect(formatRate(2)).toBe('2.0×');
  });
});

describe('clampTime / skipTime', () => {
  it('keeps time inside [0, duration]', () => {
    expect(clampTime(-3, 100)).toBe(0);
    expect(clampTime(120, 100)).toBe(100);
    expect(clampTime(NaN, 100)).toBe(0);
  });
  it('allows any positive time when duration is unknown', () => {
    expect(clampTime(50, NaN)).toBe(50);
  });
  it('skips ±15 seconds', () => {
    expect(skipTime(10, -15, 100)).toBe(0);
    expect(skipTime(90, 15, 100)).toBe(100);
    expect(skipTime(30, 15, 100)).toBe(45);
  });
});

describe('resumeAt', () => {
  it('resumes from the saved position', () => {
    expect(resumeAt(42, 600)).toBe(42);
  });
  it('starts over when the episode was finished', () => {
    expect(resumeAt(595, 600)).toBe(0);
  });
  it('starts at 0 with no position', () => {
    expect(resumeAt(0, 600)).toBe(0);
  });
});

describe('remainingLabel', () => {
  it('rounds up to whole minutes', () => {
    expect(remainingLabel(60, 1200)).toBe('Còn 19 phút');
    expect(remainingLabel(1170, 1200)).toBe('Còn 1 phút');
  });
  it('handles the end and unknown durations', () => {
    expect(remainingLabel(1200, 1200)).toBe('Đã nghe xong');
    expect(remainingLabel(0, NaN)).toBe('');
  });
});
