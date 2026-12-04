// Pure helpers for importing files: classify by extension and pair audio with a transcript.

export type FileKind = 'audio' | 'json' | 'subtitle' | 'other';

const AUDIO = ['mp3', 'm4a', 'aac', 'wav', 'ogg'];

function ext(name: string): string {
  const m = /\.([^./\\]+)$/.exec(name);
  return m ? m[1].toLowerCase() : '';
}

export function fileKind(name: string): FileKind {
  const e = ext(name);
  if (AUDIO.includes(e)) return 'audio';
  if (e === 'json') return 'json';
  if (e === 'srt' || e === 'vtt') return 'subtitle';
  return 'other';
}

/** File name without folders and extension. */
export function baseName(name: string): string {
  const file = name.split(/[/\\]/).pop() ?? name;
  return file.replace(/\.[^.]+$/, '');
}

/** Stable id shared by "ep 1.mp3" and "EP 1.json". */
export function episodeId(name: string): string {
  return baseName(name).normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
}

export interface ImportGroup<F> {
  id: string;
  title: string;
  audio?: F;
  transcript?: F;
}

/** Groups files by episode id. JSON transcripts win over SRT/VTT. Result is sorted by id. */
export function groupFiles<F extends { name: string }>(files: F[]): { groups: ImportGroup<F>[]; ignored: F[] } {
  const map = new Map<string, ImportGroup<F>>();
  const ignored: F[] = [];
  for (const file of files) {
    const kind = fileKind(file.name);
    if (kind === 'other') {
      ignored.push(file);
      continue;
    }
    const id = episodeId(file.name);
    const g = map.get(id) ?? { id, title: baseName(file.name).trim(), audio: undefined, transcript: undefined };
    map.set(id, g);
    if (kind === 'audio') {
      g.audio = file;
      g.title = baseName(file.name).trim();
    } else if (kind === 'json' || !g.transcript || fileKind(g.transcript.name) !== 'json') {
      g.transcript = file;
    }
  }
  const groups = [...map.values()].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  return { groups, ignored };
}
