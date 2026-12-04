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
  word: string;
  episodeId: string;
  segmentIndex: number;
  time: number;
  sentence: string;
  savedAt: number;
}

interface Schema extends DBSchema {
  episodes: { key: string; value: Episode };
  dictionary: { key: string; value: unknown };
  savedWords: { key: number; value: SavedWord; indexes: { byWord: string; byEpisode: string } };
}

const NAME = 'podcast-english';
let dbPromise: Promise<IDBPDatabase<Schema>> | null = null;

export function db(): Promise<IDBPDatabase<Schema>> {
  dbPromise ??= openDB<Schema>(NAME, 1, {
    upgrade(d) {
      d.createObjectStore('episodes', { keyPath: 'id' });
      d.createObjectStore('dictionary');
      const sw = d.createObjectStore('savedWords', { keyPath: 'id', autoIncrement: true });
      sw.createIndex('byWord', 'word');
      sw.createIndex('byEpisode', 'episodeId');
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
  const all = await (await db()).getAll('episodes');
  return all.sort((a, b) => b.addedAt - a.addedAt || a.title.localeCompare(b.title, undefined, { numeric: true }));
}

export async function getEpisode(id: string): Promise<Episode | undefined> {
  return (await db()).get('episodes', id);
}

export async function putEpisode(ep: Episode): Promise<void> {
  await (await db()).put('episodes', ep);
}

export async function deleteEpisode(id: string): Promise<void> {
  await (await db()).delete('episodes', id);
}

export async function savePosition(id: string, position: number): Promise<void> {
  const d = await db();
  const tx = d.transaction('episodes', 'readwrite');
  const ep = await tx.store.get(id);
  if (ep) await tx.store.put({ ...ep, position });
  await tx.done;
}

export async function countSavedWords(): Promise<number> {
  return (await db()).count('savedWords');
}

/** Asks the browser not to evict our data. Returns true when storage is persistent. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted?.()) return true;
  return navigator.storage.persist().catch(() => false);
}
