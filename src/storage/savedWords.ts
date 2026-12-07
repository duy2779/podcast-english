import { db, type SavedWord } from './db';

/** Saved words, newest first. */
export async function listSaved(): Promise<SavedWord[]> {
  const all = await (await db()).getAll('savedWords');
  return all.sort((a, b) => b.savedAt - a.savedAt);
}

export async function findSaved(word: string): Promise<SavedWord | undefined> {
  return (await db()).getFromIndex('savedWords', 'byWord', word);
}

/** Saves a word; when it is already saved, returns the existing record. */
export async function saveWord(x: Omit<SavedWord, 'id'>): Promise<SavedWord> {
  const existing = await findSaved(x.word);
  if (existing) return existing;
  const id = await (await db()).add('savedWords', x as SavedWord);
  return { ...x, id };
}

/** Sets the user's own meaning; an empty one is removed. */
export async function setNote(id: number, note: string): Promise<void> {
  const d = await db();
  const x = await d.get('savedWords', id);
  if (!x) return;
  const text = note.trim();
  if (text) x.note = text;
  else delete x.note;
  await d.put('savedWords', x);
}

export async function removeSaved(id: number): Promise<void> {
  await (await db()).delete('savedWords', id);
}
