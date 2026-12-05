import { describe, expect, it } from 'vitest';
import { href, parseRoute, routeParam } from './router';

describe('parseRoute', () => {
  it('defaults to library for empty or unknown hashes', () => {
    expect(parseRoute('')).toBe('library');
    expect(parseRoute('#/')).toBe('library');
    expect(parseRoute('#/nope')).toBe('library');
  });
  it('reads known routes, ignoring extra path and query', () => {
    expect(parseRoute('#/player')).toBe('player');
    expect(parseRoute('#/lyrics/12')).toBe('lyrics');
    expect(parseRoute('#/settings?x=1')).toBe('settings');
    expect(parseRoute('#saved')).toBe('saved');
  });
  it('round-trips with href', () => {
    for (const r of ['library', 'player', 'lyrics', 'saved', 'settings'] as const) {
      expect(parseRoute(href(r))).toBe(r);
    }
  });
});

describe('routeParam', () => {
  it('reads a query value from the hash', () => {
    expect(routeParam('#/player?id=101a%20a%20kiss', 'id')).toBe('101a a kiss');
    expect(routeParam('#/player', 'id')).toBeNull();
  });
});
