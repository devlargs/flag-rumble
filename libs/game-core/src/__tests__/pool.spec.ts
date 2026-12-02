import { COUNTRIES, REGIONS, type Country } from '@flag-rumble/flag-data';
import { buildPool } from '../pool';

const codes = (cs: Country[]) => cs.map((c) => c.code);

describe('buildPool', () => {
  it('Hard = every country in the region', () => {
    for (const region of REGIONS) {
      const pool = buildPool(COUNTRIES, region, 'hard');
      expect(pool.every((c) => c.region === region)).toBe(true);
      expect(pool).toHaveLength(COUNTRIES.filter((c) => c.region === region).length);
    }
  });

  it('World Hard = all 195 countries', () => {
    expect(new Set(codes(buildPool(COUNTRIES, 'World', 'hard'))).size).toBe(195);
  });

  it('Easy contains every easy country and has at least 10 per region (G5)', () => {
    for (const region of REGIONS) {
      const pool = buildPool(COUNTRIES, region, 'easy');
      expect(pool.length).toBeGreaterThanOrEqual(10);
      expect(pool.every((c) => c.region === region)).toBe(true);
      const easy = COUNTRIES.filter((c) => c.region === region && c.easy);
      expect(codes(pool)).toEqual(expect.arrayContaining(codes(easy)));
    }
  });

  it('tops up short Easy pools with the best-ranked non-easy countries (FR-025a)', () => {
    const pool = buildPool(COUNTRIES, 'Oceania', 'easy');
    const easy = pool.filter((c) => c.easy);
    const topUp = pool.filter((c) => !c.easy);
    expect(easy.length).toBeLessThan(10);
    expect(pool).toHaveLength(10);
    const expected = COUNTRIES.filter((c) => c.region === 'Oceania' && !c.easy)
      .sort((a, b) => a.rank - b.rank)
      .slice(0, topUp.length);
    expect(codes(topUp)).toEqual(codes(expected));
  });

  it('does not top up pools that already have 10 easy countries', () => {
    const pool = buildPool(COUNTRIES, 'Europe', 'easy');
    expect(pool.every((c) => c.easy)).toBe(true);
  });

  it('World Easy = union of the regional Easy pools', () => {
    const world = codes(buildPool(COUNTRIES, 'World', 'easy')).sort();
    const union = REGIONS.flatMap((r) => codes(buildPool(COUNTRIES, r, 'easy'))).sort();
    expect(world).toEqual(union);
    expect(new Set(world).size).toBe(world.length);
  });

  it('works with a tiny custom dataset', () => {
    const tiny: Country[] = Array.from({ length: 12 }, (_, i) => ({
      code: `A${String.fromCharCode(65 + i)}`,
      name: `Land ${i}`,
      region: 'Africa',
      easy: i < 2,
      rank: i + 1,
    }));
    expect(buildPool(tiny, 'Africa', 'easy')).toHaveLength(10);
    expect(buildPool(tiny, 'Asia', 'hard')).toHaveLength(0);
  });
});
