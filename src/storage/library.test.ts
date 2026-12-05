import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { closeDb, db, deleteEpisode, getEpisode, listEpisodes, savePosition } from './db';
import { importFiles } from './library';

const json = JSON.stringify({
  version: 1, language: 'en', title: 'T', duration: 10,
  segments: [{ start: 0, end: 1, text: 'Hi there.', words: [{ w: 'Hi', s: 0, e: 0.5 }, { w: 'there.', s: 0.5, e: 1 }] }],
});
const mp3 = (name: string) => new File([new Uint8Array([1, 2, 3])], name, { type: 'audio/mpeg' });
const text = (name: string, body: string) => new File([body], name);
const dur = async () => 42;

beforeEach(async () => {
  await closeDb();
  indexedDB.deleteDatabase('podcast-english');
});

describe('importFiles', () => {
  it('stores audio with its transcript and survives reopening the db', async () => {
    const r = await importFiles([mp3('ep 1.mp3'), text('ep 1.json', json), mp3('ep 2.mp3')], dur);
    expect(r.added).toBe(2);
    expect(r.errors).toEqual([]);
    await closeDb();
    const eps = await listEpisodes();
    expect(eps.map((e) => [e.title, e.duration, !!e.transcript])).toEqual([
      ['ep 1', 42, true],
      ['ep 2', 42, false],
    ]);
    expect((await getEpisode('ep 1'))!.audio.size).toBe(3);
  });

  it('attaches a later transcript to an existing episode and keeps the position', async () => {
    await importFiles([mp3('a.mp3')], dur);
    await savePosition('a', 7);
    const r = await importFiles([text('a.srt', '1\n00:00:01,000 --> 00:00:02,000\nHello world\n')], dur);
    expect(r.updated).toBe(1);
    const ep = (await getEpisode('a'))!;
    expect(ep.position).toBe(7);
    expect(ep.transcript!.segments[0].text).toBe('Hello world');
  });

  it('reports bad transcripts, orphan subtitles and ignored files', async () => {
    const r = await importFiles([mp3('a.mp3'), text('a.json', '{bad'), text('b.json', json), text('n.txt', '')], dur);
    expect(r.added).toBe(1);
    expect(r.errors.join('\n')).toMatch(/a\.json.*cú pháp/);
    expect(r.errors.join('\n')).toMatch(/b\.json.*MP3/);
    expect(r.ignored).toEqual(['n.txt']);
    expect((await getEpisode('a'))!.transcript).toBeNull();
  });

  it('deletes an episode', async () => {
    await importFiles([mp3('a.mp3'), mp3('b.mp3')], dur);
    await deleteEpisode('a');
    expect((await listEpisodes()).map((e) => e.id)).toEqual(['b']);
  });

  it('saves the position without rewriting the episode record (keeps the audio Blob intact on iOS)', async () => {
    await importFiles([mp3('a.mp3')], dur);
    await savePosition('a', 12);
    const raw = await (await db()).get('episodes', 'a');
    expect(raw!.position).toBe(0);
    await closeDb();
    expect((await getEpisode('a'))!.position).toBe(12);
    expect((await listEpisodes())[0].position).toBe(12);
    await deleteEpisode('a');
    expect(await (await db()).get('positions', 'a')).toBeUndefined();
  });
});
