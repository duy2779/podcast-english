// Loads the Vietnamese dictionary shards (public/dict-vi/*.json). The service worker precaches
// them, so after the first visit every lookup works offline.
import { resolveVi, type ViEntry, type ViShard } from '../core/viDict';

export type ViLookup = { kind: 'ok'; entry: ViEntry } | { kind: 'notfound' } | { kind: 'offline' };

const shards = new Map<string, Promise<ViShard>>();

function loadShard(name: string): Promise<ViShard> {
  let p = shards.get(name);
  if (!p) {
    p = fetch(`./dict-vi/${name}.json`).then((r) => {
      if (!r.ok) throw new Error(`dict-vi/${name}: ${r.status}`);
      return r.json() as Promise<ViShard>;
    });
    p.catch(() => shards.delete(name)); // retry next time
    shards.set(name, p);
  }
  return p;
}

export async function lookupVi(word: string): Promise<ViLookup> {
  try {
    const entry = await resolveVi(word, loadShard);
    return entry ? { kind: 'ok', entry } : { kind: 'notfound' };
  } catch {
    return { kind: 'offline' };
  }
}
