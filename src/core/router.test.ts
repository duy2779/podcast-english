import { describe, expect, it } from 'vitest';
import { href, parseRoute } from './router';

describe('parseRoute', () => {
  it('defaults to library for empty or unknown hashes', () => {
    expect(parseRoute('')).toBe('library');
    expect(parseRoute('#/')).toBe('library');
    expect(parseRoute('#/nope')).toBe('library');
  });
  it('reads known routes, ignoring extra path and query', () => {
    expect(parseRoute('#/player')).toBe('player');
    expect(parseRoute('#/lyrics/12')).toBe('lyrics');
    expect(parseRoute('#/word?w=habit')).toBe('word');
    expect(parseRoute('#saved')).toBe('saved');
  });
  it('round-trips with href', () => {
    for (const r of ['library', 'player', 'lyrics', 'word', 'saved'] as const) {
      expect(parseRoute(href(r))).toBe(r);
    }
  });
});
