import type { SavedWord } from '../storage/db';
import type { Segment } from './transcript';
import { formatDuration } from './format';

/** Lowercase, no accents, straight apostrophes: "Dràmatic’s" → "dramatic's". */
function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[‘’ʼ]/g, "'")
    .toLowerCase()
    .trim();
}

/** Saved words whose word or sentence contains the query. */
export function filterSaved(list: SavedWord[], query: string): SavedWord[] {
  const q = fold(query);
  if (!q) return list;
  return list.filter((x) => [x.word, x.sentence, x.note ?? ''].some((s) => fold(s).includes(q)));
}

/** The saved sentence as a transcript segment, for the dictionary sheet. */
export function savedSegment(x: SavedWord): Segment {
  return {
    start: x.time,
    end: x.end,
    text: x.sentence,
    words: x.words.map((w) => ({ w, s: x.time, e: x.end })),
  };
}

/** "101a Daily habits · 0:12" */
export function sourceLabel(x: SavedWord): string {
  return `${x.episodeTitle} · ${formatDuration(x.time)}`;
}
