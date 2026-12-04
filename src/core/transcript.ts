import { estimateWords } from './srt';

/** One word with its time span in seconds. `w` keeps punctuation for display. */
export interface Word {
  w: string;
  s: number;
  e: number;
}

export interface Segment {
  start: number;
  end: number;
  text: string;
  words: Word[];
}

export interface Transcript {
  version: 1;
  language: string;
  title: string;
  audioFile?: string;
  duration: number;
  segments: Segment[];
  /** True when some word times were guessed from line times (SRT/VTT or missing `words`). */
  estimated: boolean;
}

export class TranscriptError extends Error {
  override name = 'TranscriptError';
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function num(v: unknown, path: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
    throw new TranscriptError(`${path} phải là số ≥ 0`);
  }
  return v;
}

function str(v: unknown, path: string): string {
  if (typeof v !== 'string') throw new TranscriptError(`${path} phải là chuỗi`);
  return v;
}

/** Parses and validates a transcript JSON file (format in PLAN.md section 3). */
export function parseTranscriptJson(text: string): Transcript {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new TranscriptError('File JSON bị lỗi cú pháp, không đọc được');
  }
  if (!isObj(data)) throw new TranscriptError('Phụ đề phải là một đối tượng JSON');
  if (data.version !== 1) throw new TranscriptError('version phải là 1');
  if (!Array.isArray(data.segments)) throw new TranscriptError('segments phải là một mảng');

  let estimated = false;
  const segments = data.segments.map((raw, i): Segment => {
    const p = `segments[${i}]`;
    if (!isObj(raw)) throw new TranscriptError(`${p} phải là một đối tượng`);
    const start = num(raw.start, `${p}.start`);
    const end = num(raw.end, `${p}.end`);
    if (end < start) throw new TranscriptError(`${p}: end phải ≥ start`);
    const segText = str(raw.text, `${p}.text`).trim();

    if (raw.words === undefined || (Array.isArray(raw.words) && raw.words.length === 0)) {
      estimated = true;
      return { start, end, text: segText, words: estimateWords(segText, start, end) };
    }
    if (!Array.isArray(raw.words)) throw new TranscriptError(`${p}.words phải là một mảng`);
    const words = raw.words.map((rw, j): Word => {
      const wp = `${p}.words[${j}]`;
      if (!isObj(rw)) throw new TranscriptError(`${wp} phải là một đối tượng`);
      const w = str(rw.w, `${wp}.w`);
      const s = num(rw.s, `${wp}.s`);
      const e = num(rw.e, `${wp}.e`);
      if (e < s) throw new TranscriptError(`${wp}: e phải ≥ s`);
      return { w, s, e };
    });
    words.sort((a, b) => a.s - b.s);
    return { start, end, text: segText, words };
  });
  segments.sort((a, b) => a.start - b.start);

  const lastEnd = segments.reduce((m, s) => Math.max(m, s.end), 0);
  return {
    version: 1,
    language: typeof data.language === 'string' ? data.language : 'en',
    title: typeof data.title === 'string' ? data.title : '',
    audioFile: typeof data.audioFile === 'string' ? data.audioFile : undefined,
    duration: typeof data.duration === 'number' && data.duration > 0 ? data.duration : lastEnd,
    segments,
    estimated,
  };
}
