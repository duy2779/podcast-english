import { describe, expect, it } from 'vitest';
import { formatBytes } from './storageInfo';

describe('formatBytes', () => {
  it('uses Vietnamese decimals and sensible units', () => {
    expect(formatBytes(0)).toBe('0 KB');
    expect(formatBytes(512)).toBe('1 KB');
    expect(formatBytes(2_400_000)).toBe('2,3 MB');
    expect(formatBytes(150 * 1024 * 1024)).toBe('150 MB');
    expect(formatBytes(1.25 * 1024 ** 3)).toBe('1,3 GB');
  });
  it('handles unknown values', () => {
    expect(formatBytes(NaN)).toBe('—');
    expect(formatBytes(-1)).toBe('—');
  });
});
