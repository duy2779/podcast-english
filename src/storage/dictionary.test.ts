import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { closeDb } from './db';
import { lookup } from './dictionary';

const body = [{ word: 'change', phonetics: [], meanings: [{ partOfSpeech: 'noun', definitions: [{ definition: 'A difference.' }] }] }];
const ok = () => new Response(JSON.stringify(body), { status: 200 });
const missing = () => new Response(JSON.stringify({ title: 'No Definitions Found' }), { status: 404 });

beforeEach(async () => {
  await closeDb();
  indexedDB.deleteDatabase('podcast-english');
});

describe('lookup', () => {
  it('fetches, then answers from the cache when offline', async () => {
    const f = vi.fn(async () => ok());
    expect(await lookup('change', f)).toMatchObject({ kind: 'ok', entry: { word: 'change' } });
    const offline = vi.fn(async () => {
      throw new TypeError('Load failed');
    });
    expect(await lookup('change', offline)).toMatchObject({ kind: 'ok' });
    expect(offline).not.toHaveBeenCalled();
  });

  it('tries a base form when the word is not found', async () => {
    const f = vi.fn(async (url: string | URL | Request) => (String(url).endsWith('/changes') ? missing() : ok()));
    expect(await lookup('changes', f as typeof fetch)).toMatchObject({ kind: 'ok' });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('reports not found and remembers it', async () => {
    const f = vi.fn(async () => missing());
    expect(await lookup('zzzq', f)).toEqual({ kind: 'notfound' });
    const calls = f.mock.calls.length;
    expect(await lookup('zzzq', f)).toEqual({ kind: 'notfound' });
    expect(f.mock.calls.length).toBe(calls);
  });

  it('reports offline for a word never looked up', async () => {
    const f = vi.fn(async () => {
      throw new TypeError('Load failed');
    });
    expect(await lookup('habit', f)).toEqual({ kind: 'offline' });
  });
});
