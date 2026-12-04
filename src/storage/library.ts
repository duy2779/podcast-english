import { groupFiles } from '../core/importer';
import { parseSubtitles } from '../core/srt';
import { parseTranscriptJson, type Transcript } from '../core/transcript';
import { getEpisode, putEpisode, type Episode } from './db';

export interface ImportReport {
  added: number;
  updated: number;
  errors: string[];
  ignored: string[];
}

/** Reads audio duration in seconds from the file's metadata (browser only). */
export function audioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio();
    const done = (v: number) => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(v) ? v : 0);
    };
    a.preload = 'metadata';
    a.onloadedmetadata = () => done(a.duration);
    a.onerror = () => done(0);
    setTimeout(() => done(0), 15000);
    a.src = url;
  });
}

async function readTranscript(file: File): Promise<Transcript> {
  const text = await file.text();
  return file.name.toLowerCase().endsWith('.json') ? parseTranscriptJson(text) : parseSubtitles(text, file.name);
}

/** Imports picked files: pairs MP3 with same-name transcripts and stores them in IndexedDB. */
export async function importFiles(
  files: File[],
  getDuration: (b: Blob) => Promise<number> = audioDuration,
): Promise<ImportReport> {
  const report: ImportReport = { added: 0, updated: 0, errors: [], ignored: [] };
  const { groups, ignored } = groupFiles(files);
  const now = Date.now(); // one timestamp per batch keeps the batch in title order
  report.ignored = ignored.map((f) => f.name);

  for (const g of groups) {
    let transcript: Transcript | null = null;
    if (g.transcript) {
      try {
        transcript = await readTranscript(g.transcript);
      } catch (e) {
        report.errors.push(`${g.transcript.name}: ${(e as Error).message}`);
      }
    }
    const existing = await getEpisode(g.id);
    if (!g.audio) {
      if (!existing) {
        if (g.transcript) report.errors.push(`${g.transcript.name}: không có file MP3 cùng tên`);
        continue;
      }
      if (!transcript) continue;
      await putEpisode({ ...existing, transcript, transcriptName: g.transcript!.name });
      report.updated++;
      continue;
    }
    let duration = await getDuration(g.audio);
    if (!duration && transcript) duration = transcript.duration;
    const ep: Episode = {
      id: g.id,
      title: g.title,
      audio: g.audio,
      audioName: g.audio.name,
      transcript: transcript ?? existing?.transcript ?? null,
      transcriptName: transcript ? g.transcript!.name : (existing?.transcriptName ?? null),
      duration,
      position: existing?.position ?? 0,
      addedAt: existing?.addedAt ?? now,
    };
    await putEpisode(ep);
    if (existing) report.updated++;
    else report.added++;
  }
  return report;
}
