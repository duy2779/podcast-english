import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Transcript } from '../core/transcript';

export interface Episode {
  id: string;
  title: string;
  audio: Blob;
  audioName: string;
  transcript: Transcript | null;
  transcriptName: string | null;
  /** Seconds. */
  duration: number;
  /** Last listening position in seconds. */
  position: number;
  addedAt: number;
}

export interface SavedWord {
  id?: number;
  /** Normalized lookup key ("habit", "look forward to"). One record per word or phrase. */
  word: string;
  episodeId: string;
  /** Episode title when saved, shown even if the episode is later deleted. */
  episodeTitle: string;
  segmentIndex: number;
  /** Sentence start and end in seconds. */
  time: number;
  end: number;
  /** Sentence as displayed, and its words, so the dictionary sheet can be rebuilt. */
  sentence: string;
  words: string[];
  /** Index of the tapped word (first word of a phrase) in `words`. */
  wordIndex: number;
  /** Words in a phrase ("look forward to" = 3). Missing for words saved before phrases (= 1). */
  wordCount?: number;
  /** Meaning written by the user. */
  note?: string;
  ipa?: string;
  savedAt: number;
}

interface Schema extends DBSchema {
  episodes: { key: string; value: Episode };
  /** Listening position per episode id, kept apart so saving it never rewrites the audio Blob
   *  (on iOS, re-putting the record replaces the Blob file and the playing audio stalls). */
  positions: { key: string; value: number };
  dictionary: { key: string; value: unknown };
  savedWords: { key: number; value: SavedWord; indexes: { byWord: string; byEpisode: string } };
}

const NAME = 'podcast-english';
let dbPromise: Promise<IDBPDatabase<Schema>> | null = null;

export function db(): Promise<IDBPDatabase<Schema>> {
  dbPromise ??= openDB<Schema>(NAME, 2, {
    upgrade(d, oldVersion) {
      if (oldVersion < 1) {
        d.createObjectStore('episodes', { keyPath: 'id' });
        d.createObjectStore('dictionary');
        const sw = d.createObjectStore('savedWords', { keyPath: 'id', autoIncrement: true });
        sw.createIndex('byWord', 'word');
        sw.createIndex('byEpisode', 'episodeId');
      }
      if (oldVersion < 2) d.createObjectStore('positions');
    },
  });
  return dbPromise;
}

/** Closes the connection (used by tests to simulate an app restart). */
export async function closeDb(): Promise<void> {
  if (dbPromise) (await dbPromise).close();
  dbPromise = null;
}

/** Episodes, newest first by addedAt then by title. */
export async function listEpisodes(): Promise<Episode[]> {
  const d = await db();
  const [all, keys, values] = await Promise.all([d.getAll('episodes'), d.getAllKeys('positions'), d.getAll('positions')]);
  const pos = new Map(keys.map((k, i) => [k, values[i]]));
  for (const ep of all) ep.position = pos.get(ep.id) ?? ep.position;
  return all.sort((a, b) => b.addedAt - a.addedAt || a.title.localeCompare(b.title, undefined, { numeric: true }));
}

export async function getEpisode(id: string): Promise<Episode | undefined> {
  const d = await db();
  const [ep, position] = await Promise.all([d.get('episodes', id), d.get('positions', id)]);
  if (ep && position !== undefined) ep.position = position;
  return ep;
}

export async function putEpisode(ep: Episode): Promise<void> {
  await (await db()).put('episodes', ep);
}

export async function deleteEpisode(id: string): Promise<void> {
  const tx = (await db()).transaction(['episodes', 'positions'], 'readwrite');
  await Promise.all([tx.objectStore('episodes').delete(id), tx.objectStore('positions').delete(id), tx.done]);
}

export async function savePosition(id: string, position: number): Promise<void> {
  await (await db()).put('positions', position, id);
}

export async function countSavedWords(): Promise<number> {
  return (await db()).count('savedWords');
}

export interface StorageSummary {
  episodes: number;
  /** Total size of the imported audio files, in bytes. */
  audioBytes: number;
  savedWords: number;
  /** Words looked up online and kept for offline use. */
  dictionary: number;
}

export async function storageSummary(): Promise<StorageSummary> {
  const d = await db();
  const [eps, savedWords, dictionary] = await Promise.all([d.getAll('episodes'), d.count('savedWords'), d.count('dictionary')]);
  return { episodes: eps.length, audioBytes: eps.reduce((sum, e) => sum + (e.audio?.size ?? 0), 0), savedWords, dictionary };
}

/** Asks the browser not to evict our data. Returns true when storage is persistent. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted?.()) return true;
  return navigator.storage.persist().catch(() => false);
}
