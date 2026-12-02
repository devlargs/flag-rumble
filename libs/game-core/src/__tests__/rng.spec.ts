import { createSeededRng, randomInt, shuffle } from '../rng';

describe('createSeededRng', () => {
  it('is deterministic for the same seed', () => {
    const a = createSeededRng(42);
    const b = createSeededRng(42);
    const xs = Array.from({ length: 100 }, () => a.next());
    expect(Array.from({ length: 100 }, () => b.next())).toEqual(xs);
  });

  it('differs between seeds', () => {
    expect(createSeededRng(1).next()).not.toBe(createSeededRng(2).next());
  });

  it('stays in [0, 1)', () => {
    const rng = createSeededRng(7);
    for (let i = 0; i < 10_000; i++) {
      const x = rng.next();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it('randomInt stays in range', () => {
    const rng = createSeededRng(3);
    for (let i = 0; i < 1000; i++) {
      const n = randomInt(rng, 4);
      expect(n >= 0 && n < 4 && Number.isInteger(n)).toBe(true);
    }
  });
});

describe('shuffle', () => {
  it('returns a permutation without mutating the input', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const copy = [...input];
    const out = shuffle(input, createSeededRng(9));
    expect(input).toEqual(copy);
    expect([...out].sort((a, b) => a - b)).toEqual(copy);
  });

  it('is deterministic for the same seed', () => {
    expect(shuffle([1, 2, 3, 4, 5], createSeededRng(5))).toEqual(
      shuffle([1, 2, 3, 4, 5], createSeededRng(5)),
    );
  });
});
