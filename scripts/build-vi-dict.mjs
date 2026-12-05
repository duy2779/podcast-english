// Builds the offline English→Vietnamese dictionary used by the "Tiếng Việt" tab (Phase 7b).
//
// Source: English entries of the Vietnamese Wiktionary, extracted by kaikki.org (CC BY-SA):
//   https://kaikki.org/viwiktionary/Ti%E1%BA%BFng%20Anh/kaikki.org-dictionary-Ti%E1%BA%BFngAnh.jsonl
// Usage: node scripts/build-vi-dict.mjs <path-to-jsonl>
// Output: public/dict-vi/<a-z|_>.json, one file per first letter, precached by the service worker.
//   { "<word>": [["<part of speech>", ["<meaning>", …]], …] }  or  { "<word>": "<base word>" }
//   (a string value means the word is only an inflected form, e.g. "kissed": "kiss").
import { createReadStream, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const MAX_POS = 5;
const MAX_GLOSSES = 5;
const OUT = new URL('../public/dict-vi/', import.meta.url);

const src = process.argv[2];
if (!src) {
  console.error('Usage: node scripts/build-vi-dict.mjs <kaikki jsonl>');
  process.exit(1);
}

/** word → { senses: Map<pos, string[]>, forms: Set<string>, proper: boolean } */
const words = new Map();

const clean = (g) =>
  g
    .replace(/ /g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;.|]+/, '')
    .replace(/\s+([,.;)])/g, '$1')
    .trim();

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const rl = createInterface({ input: createReadStream(src, 'utf8'), crlfDelay: Infinity });
for await (const line of rl) {
  if (!line) continue;
  const e = JSON.parse(line);
  const key = String(e.word || '').toLowerCase();
  if (!/^[a-z][a-z'-]*$/.test(key)) continue;
  const proper = e.word !== key;
  let w = words.get(key);
  if (!w) words.set(key, (w = { senses: new Map(), forms: new Set(), proper }));
  // Prefer the lowercase word ("may") over a proper noun with the same letters ("May").
  if (w.proper && !proper) {
    w.senses.clear();
    w.forms.clear();
    w.proper = false;
  } else if (!w.proper && proper) continue;

  const pos = cap(clean(e.pos_title || e.pos || ''));
  for (const s of e.senses || []) {
    if (s.form_of?.length) {
      for (const f of s.form_of) if (f.word) w.forms.add(f.word.toLowerCase());
      continue;
    }
    for (const g of s.glosses || []) {
      const text = clean(g);
      if (!text) continue;
      const list = w.senses.get(pos) || [];
      if (!w.senses.has(pos)) w.senses.set(pos, list);
      const t = cap(text);
      if (!list.includes(t)) list.push(t);
    }
  }
}

const shards = {};
let count = 0;
for (const [word, w] of [...words].sort(([a], [b]) => (a < b ? -1 : 1))) {
  let value;
  if (w.senses.size) {
    value = [...w.senses]
      .filter(([, gl]) => gl.length)
      .slice(0, MAX_POS)
      .map(([pos, gl]) => [pos, gl.slice(0, MAX_GLOSSES)]);
  } else {
    const base = [...w.forms].find((f) => f !== word);
    if (base) value = base;
  }
  if (!value) continue;
  const shard = /^[a-z]/.test(word) ? word[0] : '_';
  (shards[shard] ||= {})[word] = value;
  count++;
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
let bytes = 0;
for (const [name, data] of Object.entries(shards)) {
  const json = JSON.stringify(data);
  bytes += Buffer.byteLength(json);
  writeFileSync(new URL(`${name}.json`, OUT), json);
}
console.log(`${count} words in ${Object.keys(shards).length} files, ${(bytes / 1e6).toFixed(1)} MB`);
