// Choosing a phrase (several words next to each other) in a sentence of the dictionary sheet.
import { normalizeWord } from './words';

/** Longest phrase that can be chosen, in words. */
export const MAX_PHRASE = 8;

/** Chosen words: `count` words starting at index `start`. */
export interface Selection {
  start: number;
  count: number;
}

/** Lookup key of the chosen words: "habit" for one word, "look forward to" for a phrase. */
export function phraseKey(words: string[], start: number, count: number): string {
  if (count <= 1) return normalizeWord(words[start] ?? '');
  return words
    .slice(start, start + count)
    .map((w) =>
      w
        .normalize('NFC')
        .replace(/[‘’ʼ]/g, "'")
        .toLowerCase()
        .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''),
    )
    .filter(Boolean)
    .join(' ');
}

/** The selection after tapping word `i`: the next word on either side grows it, its first or
 *  last word shrinks it, any other word starts a new selection on that word. */
export function extendSelection(sel: Selection, i: number, length: number): Selection {
  if (i < 0 || i >= length) return sel;
  const end = sel.start + sel.count; // first index after the selection
  if (i === sel.start - 1) return sel.count < MAX_PHRASE ? { start: i, count: sel.count + 1 } : sel;
  if (i === end) return sel.count < MAX_PHRASE ? { start: sel.start, count: sel.count + 1 } : sel;
  if (sel.count > 1 && i === sel.start) return { start: i + 1, count: sel.count - 1 };
  if (sel.count > 1 && i === end - 1) return { start: sel.start, count: sel.count - 1 };
  if (sel.count === 1 && i === sel.start) return sel;
  return { start: i, count: 1 };
}

export function inSelection(sel: Selection, i: number): boolean {
  return i >= sel.start && i < sel.start + sel.count;
}
