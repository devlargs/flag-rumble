import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { COUNTRIES, REGIONS, flagFileName, getCountry } from '../index';

const flagsDir = join(import.meta.dirname, '../../assets/flags');

describe('countries dataset (contracts/flag-data-schema.md)', () => {
  it('has exactly 195 countries with unique codes and names, incl. VA and PS', () => {
    expect(COUNTRIES).toHaveLength(195);
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(195);
    expect(new Set(COUNTRIES.map((c) => c.name)).size).toBe(195);
    expect(getCountry('VA').name).toBe('Vatican City');
    expect(getCountry('PS').name).toBe('Palestine');
  });

  it('matches the schema', () => {
    for (const c of COUNTRIES) {
      expect(c.code).toMatch(/^[A-Z]{2}$/);
      expect(c.name.length).toBeGreaterThan(0);
      expect(c.name.length).toBeLessThanOrEqual(40);
      expect(REGIONS).toContain(c.region);
      expect(typeof c.easy).toBe('boolean');
      expect(Number.isInteger(c.rank) && c.rank >= 1).toBe(true);
    }
  });

  it.each([
    ['RU', 'Europe'],
    ['TR', 'Asia'],
    ['CY', 'Asia'],
    ['EG', 'Africa'],
    ['SA', 'Asia'],
    ['MX', 'Americas'],
    ['JM', 'Americas'],
    ['KZ', 'Asia'],
  ])('puts %s in %s (UN M49, FR-025)', (code, region) => {
    expect(getCountry(code).region).toBe(region);
  });

  it('has unique, contiguous ranks per region starting at 1 (FR-025a)', () => {
    for (const region of REGIONS) {
      const ranks = COUNTRIES.filter((c) => c.region === region)
        .map((c) => c.rank)
        .sort((a, b) => a - b);
      expect(ranks).toEqual(ranks.map((_, i) => i + 1));
    }
  });

  it('has symmetric look-alikes that reference existing countries', () => {
    for (const c of COUNTRIES) {
      for (const other of c.lookAlikes ?? []) {
        expect(getCountry(other).lookAlikes ?? []).toContain(c.code);
        expect(other).not.toBe(c.code);
      }
    }
  });

  it('has at least 10 countries in every region', () => {
    for (const region of REGIONS) {
      expect(COUNTRIES.filter((c) => c.region === region).length).toBeGreaterThanOrEqual(10);
    }
  });

  it('has exactly one flag SVG per country and no orphans', () => {
    const files = readdirSync(flagsDir).filter((f) => f.endsWith('.svg')).sort();
    expect(files).toEqual(COUNTRIES.map((c) => flagFileName(c.code)).sort());
  });

  it('throws for unknown codes', () => {
    expect(() => getCountry('XX')).toThrow();
  });
});
