import { TranscriptError, type Segment, type Transcript, type Word } from './transcript';

const round = (x: number) => Math.round(x * 1000) / 1000;

/**
 * Splits a line's time span across its words, weighted by letter count.
 * Used when only line times are known (SRT/VTT).
 */
export function estimateWords(text: string, start: number, end: number): Word[] {
  const tokens = text.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const weights = tokens.map((t) => Math.max(1, (t.match(/[\p{L}\p{N}]/gu) ?? []).length));
  const total = weights.reduce((a, b) => a + b, 0);
  const span = end - start;
  let acc = 0;
  return tokens.map((w, i) => {
    const s = round(start + (span * acc) / total);
    acc += weights[i];
    const e = i === tokens.length - 1 ? end : round(start + (span * acc) / total);
    return { w, s, e };
  });
}

const TIME = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/;

function parseTime(s: string): number {
  const m = TIME.exec(s);
  if (!m) return NaN;
  const [, h = '0', min, sec, ms] = m;
  return +h * 3600 + +min * 60 + +sec + +ms.padEnd(3, '0') / 1000;
}

/** Parses an SRT or WebVTT file. Word times are estimated. */
export function parseSubtitles(text: string, fileName = ''): Transcript {
  const blocks = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n\s*\n/);
  const segments: Segment[] = [];
  for (const block of blocks) {
    const lines = block.split('\n');
    const ti = lines.findIndex((l) => l.includes('-->'));
    if (ti < 0) continue;
    const [a, b] = lines[ti].split('-->');
    const start = parseTime(a);
    const end = parseTime(b);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) continue;
    const segText = lines
      .slice(ti + 1)
      .join(' ')
      .replace(/<[^>]*>|\{\\[^}]*\}/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!segText) continue;
    segments.push({ start, end, text: segText, words: estimateWords(segText, start, end) });
  }
  if (segments.length === 0) throw new TranscriptError('Không tìm thấy dòng phụ đề nào trong file');
  segments.sort((x, y) => x.start - y.start);
  return {
    version: 1,
    language: 'en',
    title: fileName.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, ''),
    duration: segments.reduce((m, s) => Math.max(m, s.end), 0),
    segments,
    estimated: true,
  };
}
