/** Minimal shape of a SpeechSynthesisVoice, so this stays testable. */
export interface VoiceLike {
  lang: string;
  localService: boolean;
  default?: boolean;
}

/** Best English voice: US, then UK, then any English; on-device voices first (they work offline). */
export function pickEnglishVoice<V extends VoiceLike>(voices: readonly V[]): V | null {
  const norm = (l: string) => l.replace('_', '-').toLowerCase();
  const rank = (v: V) => {
    const l = norm(v.lang);
    const region = l === 'en-us' ? 0 : l === 'en-gb' ? 1 : l.startsWith('en') ? 2 : 9;
    return region * 4 + (v.localService ? 0 : 2) + (v.default ? 0 : 1);
  };
  const best = [...voices].filter((v) => norm(v.lang).startsWith('en')).sort((a, b) => rank(a) - rank(b))[0];
  return best ?? null;
}
