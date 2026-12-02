import { COUNTRIES, PLAYABLE_REGIONS, getCountry } from '@flag-rumble/flag-data';
import fc from 'fast-check';
import { buildPool } from '../pool';
import { newRound } from './helpers';

describe('settings-driven rounds (FR-003, FR-004, FR-007)', () => {
  it('property: every answer and choice comes from the selected region + difficulty pool', () => {
    fc.assert(
      fc.property(
        fc.integer(),
        fc.constantFrom(...PLAYABLE_REGIONS),
        fc.constantFrom('easy' as const, 'hard' as const),
        (seed, region, difficulty) => {
          const round = newRound({ region, difficulty }, seed);
          const pool = new Set(buildPool(COUNTRIES, region, difficulty).map((c) => c.code));
          for (const q of round.questions) {
            expect(pool.has(q.answer)).toBe(true);
            for (const c of q.choices) expect(pool.has(c)).toBe(true);
          }
        },
      ),
      { numRuns: 300 },
    );
  });

  it('Europe/Hard only uses European countries', () => {
    const round = newRound({ region: 'Europe', difficulty: 'hard' }, 5);
    for (const q of round.questions) {
      for (const c of q.choices) expect(getCountry(c).region).toBe('Europe');
    }
  });

  it('Easy rounds only show well-known (or topped-up) choices', () => {
    const round = newRound({ region: 'Asia', difficulty: 'easy' }, 8);
    for (const q of round.questions) {
      for (const c of q.choices) expect(getCountry(c).easy).toBe(true);
    }
  });

  it('Oceania Easy still has 10 questions (FR-025a top-up)', () => {
    for (let seed = 0; seed < 50; seed++) {
      expect(newRound({ region: 'Oceania', difficulty: 'easy' }, seed).questions).toHaveLength(10);
    }
  });
});
