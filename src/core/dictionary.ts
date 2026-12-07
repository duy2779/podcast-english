// Pure helpers for the dictionary sheet: shape the dictionaryapi.dev response
// and guess base forms when a word ("changes", "running") is not found.

export interface Definition {
  definition: string;
  example?: string;
}

export interface Meaning {
  partOfSpeech: string;
  definitions: Definition[];
}

export interface DictEntry {
  word: string;
  phonetic?: string;
  /** Pronunciation audio URL (needs network). */
  audio?: string;
  meanings: Meaning[];
  synonyms: string[];
}

const MAX_DEFS = 3;
const MAX_SYNONYMS = 6;

interface ApiDef { definition?: string; example?: string; synonyms?: string[] }
interface ApiMeaning { partOfSpeech?: string; definitions?: ApiDef[]; synonyms?: string[] }
interface ApiEntry { word?: string; phonetic?: string; phonetics?: { text?: string; audio?: string }[]; meanings?: ApiMeaning[] }

/** Merges the API's entries into one card, or null when nothing usable was returned. */
export function parseEntries(data: unknown): DictEntry | null {
  if (!Array.isArray(data) || !data.length) return null;
  const entries = data as ApiEntry[];
  const phonetics = entries.flatMap((e) => e.phonetics ?? []);
  const audios = phonetics.map((p) => p.audio).filter((a): a is string => !!a);
  const meanings: Meaning[] = [];
  const synonyms = new Set<string>();

  for (const m of entries.flatMap((e) => e.meanings ?? [])) {
    const pos = m.partOfSpeech ?? '';
    let target = meanings.find((x) => x.partOfSpeech === pos);
    if (!target) meanings.push((target = { partOfSpeech: pos, definitions: [] }));
    for (const d of m.definitions ?? []) {
      if (!d.definition || target.definitions.length >= MAX_DEFS) continue;
      target.definitions.push(d.example ? { definition: d.definition, example: d.example } : { definition: d.definition });
    }
    for (const s of [...(m.synonyms ?? []), ...(m.definitions ?? []).flatMap((d) => d.synonyms ?? [])]) synonyms.add(s);
  }

  const kept = meanings.filter((m) => m.definitions.length);
  if (!kept.length) return null;
  const phonetic = entries.find((e) => e.phonetic)?.phonetic ?? phonetics.find((p) => p.text)?.text;
  const audio = audios.find((a) => /-us\.mp3$/.test(a)) ?? audios[0];
  return {
    word: entries[0].word ?? '',
    ...(phonetic && { phonetic }),
    ...(audio && { audio }),
    meanings: kept,
    synonyms: [...synonyms].slice(0, MAX_SYNONYMS),
  };
}

const RULES: [RegExp, string][] = [
  [/ies$/, 'y'],
  [/([^s])s$/, '$1'],
  [/(ch|sh|x|ss|z|o)es$/, '$1'],
  [/ied$/, 'y'],
  [/ed$/, ''],
  [/([^aeiou])\1ed$/, '$1'],
  [/d$/, ''],
  [/([^aeiou])\1ing$/, '$1'],
  [/([^aeiou])ing$/, '$1e'],
  [/ing$/, ''],
];

/** Words to try in order: the word itself, then simple base forms (max 3 tries). */
export function lookupCandidates(word: string): string[] {
  const space = word.indexOf(' ');
  if (space > 0) {
    // a phrase: try it as is, then with its first word in a base form ("looking forward to")
    const rest = word.slice(space);
    return lookupCandidates(word.slice(0, space)).map((first) => first + rest);
  }
  const out = [word];
  if (word.length < 4) return out;
  for (const [re, to] of RULES) {
    if (!re.test(word)) continue;
    if (to === '$1e' && /([^aeiou])\1ing$/.test(word)) continue; // "running" → not "runne"
    const base = word.replace(re, to);
    if (base.length >= 2 && !out.includes(base)) out.push(base);
  }
  return out.slice(0, 3);
}
