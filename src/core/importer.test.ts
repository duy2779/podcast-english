import { describe, expect, it } from 'vitest';
import { baseName, episodeId, fileKind, groupFiles } from './importer';

const f = (name: string) => ({ name });

describe('fileKind', () => {
  it('detects audio, json and subtitles case-insensitively', () => {
    expect(fileKind('a.MP3')).toBe('audio');
    expect(fileKind('a.m4a')).toBe('audio');
    expect(fileKind('a.json')).toBe('json');
    expect(fileKind('a.srt')).toBe('subtitle');
    expect(fileKind('a.VTT')).toBe('subtitle');
    expect(fileKind('notes.txt')).toBe('other');
    expect(fileKind('noext')).toBe('other');
  });
});

describe('baseName / episodeId', () => {
  it('strips folders and the extension', () => {
    expect(baseName('iphone/101a A Kiss (main).mp3')).toBe('101a A Kiss (main)');
    expect(baseName('C:\\x\\ep.12.json')).toBe('ep.12');
  });
  it('id ignores case, extra spaces and unicode form', () => {
    expect(episodeId('Tập  1.mp3')).toBe(episodeId('tập 1.JSON'.normalize('NFD')));
  });
});

describe('groupFiles', () => {
  it('pairs audio with a transcript of the same name', () => {
    const { groups, ignored } = groupFiles([f('b.json'), f('a.mp3'), f('b.mp3'), f('x.txt')]);
    expect(ignored.map((x) => x.name)).toEqual(['x.txt']);
    expect(groups).toEqual([
      { id: 'a', title: 'a', audio: f('a.mp3'), transcript: undefined },
      { id: 'b', title: 'b', audio: f('b.mp3'), transcript: f('b.json') },
    ]);
  });
  it('prefers JSON over SRT/VTT', () => {
    const { groups } = groupFiles([f('a.srt'), f('a.mp3'), f('a.json'), f('a.vtt')]);
    expect(groups[0].transcript).toEqual(f('a.json'));
  });
  it('keeps transcript-only groups (may match an episode already in the library)', () => {
    const { groups } = groupFiles([f('c.vtt')]);
    expect(groups).toEqual([{ id: 'c', title: 'c', audio: undefined, transcript: f('c.vtt') }]);
  });
});
