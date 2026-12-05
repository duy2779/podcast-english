// Dictionary lookups: dictionaryapi.dev, cached in IndexedDB so a word looked up once works offline.
import { type DictEntry, lookupCandidates, parseEntries } from '../core/dictionary';
import { db } from './db';

const API = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
/** Re-check words that were not found after this long (the API may have added them). */
const NOT_FOUND_TTL = 30 * 24 * 3600 * 1000;

interface Cached {
  entry: DictEntry | null;
  at: number;
}

export type Lookup =
  | { kind: 'ok'; entry: DictEntry }
  | { kind: 'notfound' }
  /** No network and the word is not in the cache. */
  | { kind: 'offline' };

async function fromCache(word: string): Promise<Cached | undefined> {
  return (await (await db()).get('dictionary', word)) as Cached | undefined;
}

/** Looks a normalized word up: cache first, then the API (trying simple base forms). */
export async function lookup(word: string, fetcher: typeof fetch = fetch): Promise<Lookup> {
  const cached = await fromCache(word).catch(() => undefined);
  if (cached?.entry) return { kind: 'ok', entry: cached.entry };
  if (cached && Date.now() - cached.at < NOT_FOUND_TTL) return { kind: 'notfound' };

  for (const candidate of lookupCandidates(word)) {
    let res: Response;
    try {
      res = await fetcher(API + encodeURIComponent(candidate));
    } catch {
      return cached ? { kind: 'notfound' } : { kind: 'offline' };
    }
    if (res.status === 404) continue;
    if (!res.ok) return { kind: 'offline' };
    const entry = parseEntries(await res.json().catch(() => null));
    if (!entry) continue;
    await save(word, entry);
    return { kind: 'ok', entry };
  }
  await save(word, null);
  return { kind: 'notfound' };
}

async function save(word: string, entry: DictEntry | null) {
  const value: Cached = { entry, at: Date.now() };
  await (await db()).put('dictionary', value, word).catch(() => {});
}
