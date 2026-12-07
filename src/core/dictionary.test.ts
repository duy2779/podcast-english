import { describe, expect, it } from 'vitest';
import { lookupCandidates, parseEntries } from './dictionary';

const api = [
  {
    word: 'dramatic',
    phonetics: [{ text: '/drəˈmætɪk/', audio: '' }, { audio: 'https://x/dramatic-us.mp3' }],
    meanings: [
      {
        partOfSpeech: 'adjective',
        definitions: [
          { definition: 'Sudden, large and easy to notice.', example: 'A dramatic change.', synonyms: ['striking'] },
          { definition: 'Of or relating to the drama.', synonyms: [] },
          { definition: 'Three.', synonyms: [] },
          { definition: 'Four.', synonyms: [] },
        ],
        synonyms: ['sudden', 'striking'],
      },
    ],
  },
  {
    word: 'dramatic',
    phonetic: '/drəˈmætɪk/',
    phonetics: [{ text: '/drəˈmætɪk/', audio: 'https://x/dramatic-uk.mp3' }],
    meanings: [{ partOfSpeech: 'noun', definitions: [{ definition: 'A play.' }], synonyms: [] }],
  },
];

describe('parseEntries', () => {
  it('merges entries into one card', () => {
    const e = parseEntries(api)!;
    expect(e.word).toBe('dramatic');
    expect(e.phonetic).toBe('/drəˈmætɪk/');
    expect(e.meanings.map((m) => m.partOfSpeech)).toEqual(['adjective', 'noun']);
  });
  it('prefers US audio', () => {
    expect(parseEntries(api)!.audio).toBe('https://x/dramatic-us.mp3');
  });
  it('keeps at most 3 definitions per part of speech, with examples', () => {
    const adj = parseEntries(api)!.meanings[0];
    expect(adj.definitions).toHaveLength(3);
    expect(adj.definitions[0]).toEqual({ definition: 'Sudden, large and easy to notice.', example: 'A dramatic change.' });
  });
  it('collects unique synonyms', () => {
    expect(parseEntries(api)!.synonyms).toEqual(['sudden', 'striking']);
  });
  it('merges the same part of speech from several entries', () => {
    const two = [api[1], { ...api[1], meanings: [{ partOfSpeech: 'noun', definitions: [{ definition: 'Drama.' }] }] }];
    expect(parseEntries(two)!.meanings).toEqual([{ partOfSpeech: 'noun', definitions: [{ definition: 'A play.' }, { definition: 'Drama.' }] }]);
  });
  it('returns null for "No Definitions Found" or junk', () => {
    expect(parseEntries({ title: 'No Definitions Found' })).toBeNull();
    expect(parseEntries([])).toBeNull();
    expect(parseEntries(null)).toBeNull();
  });
});

describe('lookupCandidates', () => {
  it('tries the word, then simple base forms', () => {
    expect(lookupCandidates('changes')).toEqual(['changes', 'change']);
    expect(lookupCandidates('watches')).toEqual(['watches', 'watche', 'watch']);
    expect(lookupCandidates('stories')).toEqual(['stories', 'story', 'storie']);
    expect(lookupCandidates('walked')).toEqual(['walked', 'walk', 'walke']);
    expect(lookupCandidates('running')).toEqual(['running', 'run', 'runn']);
    expect(lookupCandidates('making')).toEqual(['making', 'make', 'mak']);
  });
  it('tries a phrase as is, then with the first word in a base form', () => {
    expect(lookupCandidates('look forward to')).toEqual(['look forward to']);
    expect(lookupCandidates('looking forward to')).toEqual(['looking forward to', 'looke forward to', 'look forward to']);
    expect(lookupCandidates('gives up').slice(0, 2)).toEqual(['gives up', 'give up']);
    expect(lookupCandidates('so far')).toEqual(['so far']);
  });
  it('leaves short words alone', () => {
    expect(lookupCandidates('is')).toEqual(['is']);
    expect(lookupCandidates('bus')).toEqual(['bus']);
  });
});
