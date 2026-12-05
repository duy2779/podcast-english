import { describe, expect, it } from 'vitest';
import { adjacentIds, prevAction } from './playlist';

const eps = [
  { id: '101c', title: '101c Day' },
  { id: '101a', title: '101a A Kiss (main)' },
  { id: '102a', title: '102a Next' },
  { id: '101b', title: '101b A Kiss (vb)' },
  { id: '10x', title: '10 Ten' },
];

describe('adjacentIds', () => {
  it('orders episodes by title, numbers in natural order', () => {
    expect(adjacentIds(eps, '101a')).toEqual({ prev: '10x', next: '101b' });
    expect(adjacentIds(eps, '101c')).toEqual({ prev: '101b', next: '102a' });
  });
  it('has no prev for the first and no next for the last', () => {
    expect(adjacentIds(eps, '10x')).toEqual({ prev: null, next: '101a' });
    expect(adjacentIds(eps, '102a')).toEqual({ prev: '101c', next: null });
  });
  it('returns nothing for an unknown id', () => {
    expect(adjacentIds(eps, 'nope')).toEqual({ prev: null, next: null });
    expect(adjacentIds(eps, null)).toEqual({ prev: null, next: null });
  });
});

describe('prevAction', () => {
  it('restarts the episode once past the first seconds', () => {
    expect(prevAction(42, true)).toBe('restart');
    expect(prevAction(3.5, true)).toBe('restart');
  });
  it('goes to the previous episode near the start', () => {
    expect(prevAction(0, true)).toBe('previous');
    expect(prevAction(2.9, true)).toBe('previous');
  });
  it('restarts when there is no previous episode', () => {
    expect(prevAction(1, false)).toBe('restart');
  });
});
