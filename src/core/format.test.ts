import { describe, expect, it } from 'vitest';
import { episodeBadge, formatDuration, progressLabel } from './format';

describe('formatDuration', () => {
  it('formats m:ss and h:mm:ss', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(1491.6)).toBe('24:51');
    expect(formatDuration(3723)).toBe('1:02:03');
    expect(formatDuration(NaN)).toBe('--:--');
  });
});

describe('progressLabel', () => {
  it('describes listening progress', () => {
    expect(progressLabel(0, 100)).toBe('Chưa nghe');
    expect(progressLabel(31, 100)).toBe('Đã nghe 31%');
    expect(progressLabel(98, 100)).toBe('Đã nghe xong');
    expect(progressLabel(5, 0)).toBe('Chưa nghe');
  });
});

describe('episodeBadge', () => {
  it('uses a leading episode number, else initials', () => {
    expect(episodeBadge('101a A Kiss (main)')).toBe('101a');
    expect(episodeBadge('Episode 12 – Small habits')).toBe('12');
    expect(episodeBadge('small talk')).toBe('ST');
    expect(episodeBadge('x')).toBe('X');
  });
});
