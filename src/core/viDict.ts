// English→Vietnamese meanings from the offline Wiktionary data built by scripts/build-vi-dict.mjs.
import { lookupCandidates } from './dictionary';

/** Meanings grouped by part of speech (Vietnamese labels, e.g. "Danh từ"). */
export type ViSenses = [pos: string, meanings: string[]][];
/** A word maps to its senses, or (string) to the base word it is an inflected form of. */
export type ViShard = Record<string, ViSenses | string>;

export interface ViEntry {
  /** The headword the meanings belong to (may be a base form: "kissed" → "kiss"). */
  word: string;
  senses: ViSenses;
}

/** File name (without .json) of the shard holding a word. */
export function shardOf(word: string): string {
  const c = word.charAt(0).toLowerCase();
  return c >= 'a' && c <= 'z' ? c : '_';
}

/** Finds a word's Vietnamese meanings, trying simple base forms and following "form of" links.
 *  Throws if a shard cannot be loaded (offline before the data was cached). */
export async function resolveVi(word: string, getShard: (name: string) => Promise<ViShard>): Promise<ViEntry | null> {
  const get = async (w: string) => (await getShard(shardOf(w)))[w];
  for (const candidate of lookupCandidates(word.toLowerCase())) {
    let w = candidate;
    let value = await get(w);
    for (let hops = 0; typeof value === 'string' && hops < 2; hops++) {
      w = value;
      value = await get(w);
    }
    if (Array.isArray(value) && value.length) return { word: w, senses: value };
  }
  return null;
}
