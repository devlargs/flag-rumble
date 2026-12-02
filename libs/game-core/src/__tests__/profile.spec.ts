import { DEFAULT_SETTINGS } from '../constants';
import { createProfile, parseProfile } from '../profile';

describe('parseProfile', () => {
  const valid = { v: 1, nickname: 'Mia', settings: DEFAULT_SETTINGS, muted: true };

  it('round-trips a valid profile', () => {
    expect(parseProfile(JSON.parse(JSON.stringify(createProfile('Mia', DEFAULT_SETTINGS, true))))).toEqual(valid);
  });

  it('defaults muted to false when missing', () => {
    expect(parseProfile({ v: 1, nickname: 'Mia', settings: DEFAULT_SETTINGS })?.muted).toBe(false);
  });

  it.each([
    null,
    undefined,
    'Mia',
    [],
    { ...valid, v: 2 },
    { ...valid, nickname: '' },
    { ...valid, nickname: 'fuck' },
    { ...valid, nickname: 42 },
    { ...valid, settings: { ...DEFAULT_SETTINGS, region: 'Mars' } },
    { ...valid, settings: { ...DEFAULT_SETTINGS, difficulty: 'medium' } },
    { ...valid, settings: { ...DEFAULT_SETTINGS, relaxed: 'yes' } },
    { ...valid, settings: null },
  ])('treats invalid data %j as no profile', (raw) => {
    expect(parseProfile(raw)).toBeNull();
  });

  it('accepts every playable region', () => {
    for (const region of ['World', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania']) {
      expect(parseProfile({ ...valid, settings: { ...DEFAULT_SETTINGS, region } })).not.toBeNull();
    }
  });
});
