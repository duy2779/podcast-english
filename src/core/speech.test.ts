import { describe, expect, it } from 'vitest';
import { pickEnglishVoice } from './speech';

const v = (lang: string, localService = true, def = false) => ({ lang, localService, default: def, name: lang });

describe('pickEnglishVoice', () => {
  it('prefers a US voice on the device', () => {
    expect(pickEnglishVoice([v('vi-VN', true, true), v('en-GB'), v('en-US', false), v('en-US')])).toEqual(v('en-US'));
  });
  it('falls back to UK, then any English (also en_US style tags)', () => {
    expect(pickEnglishVoice([v('fr-FR'), v('en-AU'), v('en-GB')])?.lang).toBe('en-GB');
    expect(pickEnglishVoice([v('fr-FR'), v('en_AU')])?.lang).toBe('en_AU');
  });
  it('returns null without English voices', () => {
    expect(pickEnglishVoice([v('vi-VN')])).toBeNull();
    expect(pickEnglishVoice([])).toBeNull();
  });
});
