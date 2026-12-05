import { describe, expect, it } from 'vitest';
import { resolveVi, shardOf, type ViShard } from './viDict';

const shards: Record<string, ViShard> = {
  k: {
    kiss: [['Danh từ', ['Cái hôn.']], ['Ngoại động từ', ['Hôn.']]],
    kissed: 'kiss',
  },
  s: { story: [['Danh từ', ['Chuyện, câu chuyện.']]], stories: 'storey', storey: 'story' },
  l: { lip: [['Danh từ', ['Môi.']]] },
  r: { rode: 'ride', ride: 'rode' },
};
const loader = async (name: string) => shards[name] ?? {};

describe('shardOf', () => {
  it('uses the first letter, "_" for anything else', () => {
    expect(shardOf('Kiss')).toBe('k');
    expect(shardOf("'cause")).toBe('_');
  });
});

describe('resolveVi', () => {
  it('finds a word directly', async () => {
    expect(await resolveVi('kiss', loader)).toEqual({ word: 'kiss', senses: shards.k.kiss });
  });

  it('follows a "form of" link to the base word', async () => {
    expect((await resolveVi('kissed', loader))?.word).toBe('kiss');
  });

  it('follows at most two links', async () => {
    expect((await resolveVi('stories', loader))?.word).toBe('story');
  });

  it('tries simple base forms when the word itself is missing', async () => {
    expect((await resolveVi('lips', loader))?.word).toBe('lip');
  });

  it('is case-insensitive', async () => {
    expect((await resolveVi('Kiss', loader))?.word).toBe('kiss');
  });

  it('returns null for unknown words and link loops', async () => {
    expect(await resolveVi('zzz', loader)).toBeNull();
    expect(await resolveVi('rode', loader)).toBeNull();
  });

  it('throws when a shard cannot be loaded', async () => {
    await expect(resolveVi('kiss', () => Promise.reject(new Error('offline')))).rejects.toThrow();
  });
});
