// Validates transcript files with the app's own parser (src/core).
// Usage: npm run check-transcript -- "D:\Podcasts\iphone\episode-12.json" [more files]
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Cách dùng: npm run check-transcript -- <file.json|.srt|.vtt> ...');
  process.exit(1);
}
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { parseTranscriptJson } = await vite.ssrLoadModule('/src/core/transcript.ts');
const { parseSubtitles } = await vite.ssrLoadModule('/src/core/srt.ts');
let failed = 0;
for (const f of files) {
  try {
    const text = readFileSync(f, 'utf8');
    const t = f.toLowerCase().endsWith('.json') ? parseTranscriptJson(text) : parseSubtitles(text, f);
    const words = t.segments.reduce((n, s) => n + s.words.length, 0);
    const bad = t.segments.filter((s, i) => i > 0 && s.start < t.segments[i - 1].end - 0.01).length;
    console.log(`OK  ${f}\n    ${t.segments.length} dòng, ${words} từ, ${(t.duration / 60).toFixed(1)} phút` +
      `${t.estimated ? ', thời gian từ là ước lượng' : ''}${bad ? `, ${bad} dòng chồng lên dòng trước` : ''}`);
  } catch (e) {
    failed++;
    console.log(`LỖI ${f}\n    ${e.message}`);
  }
}
await vite.close();
process.exit(failed ? 1 : 0);
