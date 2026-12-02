import { COUNTRIES, getCountry } from '@flag-rumble/flag-data';
import { battleReducer } from '../reducer';
import { apply, fullRoom, T0 } from './helpers';

describe('SET_SETTINGS', () => {
  it('only the host can change settings', () => {
    expect(battleReducer(fullRoom(), { type: 'SET_SETTINGS', role: 'guest', settings: { region: 'Europe', difficulty: 'hard' }, now: T0 })).toEqual({
      ok: false,
      error: 'NOT_HOST',
    });
  });

  it('not while playing', () => {
    const playing = apply(fullRoom(), { type: 'START', role: 'host', seed: 1, countries: COUNTRIES, now: T0 });
    expect(battleReducer(playing, { type: 'SET_SETTINGS', role: 'host', settings: { region: 'Europe', difficulty: 'hard' }, now: T0 })).toEqual({
      ok: false,
      error: 'WRONG_PHASE',
    });
  });

  it('a Europe/Hard battle only uses European flags and choices', () => {
    const room = apply(
      fullRoom(),
      { type: 'SET_SETTINGS', role: 'host', settings: { region: 'Europe', difficulty: 'hard' }, now: T0 },
      { type: 'START', role: 'host', seed: 3, countries: COUNTRIES, now: T0 },
    );
    expect(room.settings).toEqual({ region: 'Europe', difficulty: 'hard' });
    for (const q of room.battle!.questions) {
      for (const c of q.choices) expect(getCountry(c).region).toBe('Europe');
    }
  });
});
