import { COUNTRIES, PLAYABLE_REGIONS, getCountry, type Country } from '@flag-rumble/flag-data';
import fc from 'fast-check';
import { buildPool } from '../pool';
import { generateQuestions } from '../questions';
import { createSeededRng } from '../rng';

const makePool = (n: number): Country[] =>
  Array.from({ length: n }, (_, i) => ({
    code: `Q${i}`,
    name: `Land ${i}`,
    region: 'Asia' as const,
    easy: true,
    rank: i + 1,
  }));

describe('generateQuestions', () => {
  it('makes 10 questions with unique answers (G1, FR-008)', () => {
    const qs = generateQuestions(buildPool(COUNTRIES, 'World', 'easy'), createSeededRng(1), {
      avoidLookAlikes: true,
    });
    expect(qs).toHaveLength(10);
    expect(new Set(qs.map((q) => q.answer)).size).toBe(10);
    qs.forEach((q, i) => {
      expect(q.index).toBe(i);
      expect(q.result).toBeNull();
    });
  });

  it('makes min(10, pool) questions for small pools (G1)', () => {
    expect(generateQuestions(makePool(6), createSeededRng(2), { avoidLookAlikes: false })).toHaveLength(6);
  });

  it('rejects pools too small for 4 choices', () => {
    expect(() => generateQuestions(makePool(3), createSeededRng(2), { avoidLookAlikes: false })).toThrow();
  });

  it('property: 4 distinct choices from the pool incl. the answer, no repeats (G1, G2)', () => {
    fc.assert(
      fc.property(
        fc.integer(),
        fc.constantFrom(...PLAYABLE_REGIONS),
        fc.constantFrom('easy' as const, 'hard' as const),
        (seed, region, difficulty) => {
          const pool = buildPool(COUNTRIES, region, difficulty);
          const inPool = new Set(pool.map((c) => c.code));
          const qs = generateQuestions(pool, createSeededRng(seed), {
            avoidLookAlikes: difficulty === 'easy',
          });
          expect(qs).toHaveLength(Math.min(10, pool.length));
          expect(new Set(qs.map((q) => q.answer)).size).toBe(qs.length);
          for (const q of qs) {
            expect(q.choices).toHaveLength(4);
            expect(new Set(q.choices).size).toBe(4);
            expect(q.choices).toContain(q.answer);
            for (const c of q.choices) expect(inPool.has(c)).toBe(true);
          }
        },
      ),
      { numRuns: 300 },
    );
  });

  it('property: Easy never pairs look-alikes with the answer (G4)', () => {
    fc.assert(
      fc.property(fc.integer(), fc.constantFrom(...PLAYABLE_REGIONS), (seed, region) => {
        const qs = generateQuestions(buildPool(COUNTRIES, region, 'easy'), createSeededRng(seed), {
          avoidLookAlikes: true,
        });
        for (const q of qs) {
          const alikes = getCountry(q.answer).lookAlikes ?? [];
          for (const c of q.choices) expect(alikes).not.toContain(c);
        }
      }),
      { numRuns: 300 },
    );
  });

  it('places the answer uniformly across the 4 positions (G3, χ² over 10k rounds)', () => {
    const pool = buildPool(COUNTRIES, 'World', 'hard');
    const counts = [0, 0, 0, 0];
    for (let seed = 0; seed < 10_000; seed++) {
      const [q] = generateQuestions(pool, createSeededRng(seed), { avoidLookAlikes: false });
      if (!q) throw new Error('no question');
      const pos = q.choices.indexOf(q.answer);
      counts[pos] = (counts[pos] ?? 0) + 1;
    }
    const expected = 10_000 / 4;
    const chi2 = counts.reduce((sum, c) => sum + (c - expected) ** 2 / expected, 0);
    // 3 degrees of freedom, p = 0.001 critical value ≈ 16.27
    expect(chi2).toBeLessThan(16.27);
  });

  it('is deterministic for the same seed', () => {
    const pool = buildPool(COUNTRIES, 'Europe', 'hard');
    expect(generateQuestions(pool, createSeededRng(9), { avoidLookAlikes: false })).toEqual(
      generateQuestions(pool, createSeededRng(9), { avoidLookAlikes: false }),
    );
  });
});
