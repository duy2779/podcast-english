import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { closeDb, countSavedWords, type SavedWord } from './db';
import { findSaved, listSaved, removeSaved, saveWord, setNote } from './savedWords';

const item = (word: string, savedAt: number): Omit<SavedWord, 'id'> => ({
  word,
  episodeId: 'e1',
  episodeTitle: 'Ep 1',
  segmentIndex: 0,
  time: 1,
  end: 2,
  sentence: `a ${word}`,
  words: ['a', word],
  wordIndex: 1,
  savedAt,
});

beforeEach(async () => {
  await closeDb();
  indexedDB.deleteDatabase('podcast-english');
});

describe('saved words', () => {
  it('saves, lists newest first, finds and removes', async () => {
    await saveWord(item('routine', 1));
    const b = await saveWord(item('dramatic', 2));
    expect((await listSaved()).map((x) => x.word)).toEqual(['dramatic', 'routine']);
    expect(await findSaved('dramatic')).toMatchObject({ id: b.id, word: 'dramatic' });
    await removeSaved(b.id!);
    expect(await findSaved('dramatic')).toBeUndefined();
    expect(await countSavedWords()).toBe(1);
  });

  it('keeps one record per word', async () => {
    const a = await saveWord(item('routine', 1));
    const again = await saveWord(item('routine', 5));
    expect(again.id).toBe(a.id);
    expect(await countSavedWords()).toBe(1);
  });

  it('saves a phrase with its own meaning, and edits the meaning', async () => {
    const p = await saveWord({ ...item('look forward to', 1), wordCount: 3, note: 'mong chờ' });
    expect(await findSaved('look forward to')).toMatchObject({ wordCount: 3, note: 'mong chờ' });
    await setNote(p.id!, '  rất mong  ');
    expect((await findSaved('look forward to'))?.note).toBe('rất mong');
    await setNote(p.id!, ' ');
    expect((await findSaved('look forward to'))?.note).toBeUndefined();
  });

  it('survives an app restart', async () => {
    await saveWord(item('habit', 1));
    await closeDb();
    expect(await findSaved('habit')).toMatchObject({ sentence: 'a habit' });
  });
});
