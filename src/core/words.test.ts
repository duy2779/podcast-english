import { describe, expect, it } from 'vitest';
import { normalizeWord } from './words';

describe('normalizeWord', () => {
  it('lowercases and strips surrounding punctuation', () => {
    expect(normalizeWord('Most')).toBe('most');
    expect(normalizeWord('dramatic.')).toBe('dramatic');
    expect(normalizeWord('"Hello,')).toBe('hello');
    expect(normalizeWord('(really?!)')).toBe('really');
    expect(normalizeWord('—so…')).toBe('so');
  });
  it("drops possessive 's and s'", () => {
    expect(normalizeWord("James's")).toBe('james');
    expect(normalizeWord("habit's")).toBe('habit');
    expect(normalizeWord('habit’s,')).toBe('habit');
    expect(normalizeWord("parents'")).toBe('parents');
  });
  it('keeps inner hyphens and apostrophes', () => {
    expect(normalizeWord('well-known')).toBe('well-known');
    expect(normalizeWord("Don't")).toBe("don't");
    expect(normalizeWord('can’t')).toBe("can't");
  });
  it('returns empty string when there is no letter', () => {
    expect(normalizeWord('...')).toBe('');
    expect(normalizeWord('42')).toBe('');
    expect(normalizeWord('')).toBe('');
  });
});
