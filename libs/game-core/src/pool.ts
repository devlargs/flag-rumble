import { REGIONS, type ContinentRegion, type Country, type Difficulty, type Region } from '@flag-rumble/flag-data';
import { QUESTIONS_PER_ROUND } from './constants';

const byRank = (a: Country, b: Country) => a.rank - b.rank;

function easyPoolFor(countries: readonly Country[], region: ContinentRegion): Country[] {
  const inRegion = countries.filter((c) => c.region === region).sort(byRank);
  const easy = inRegion.filter((c) => c.easy);
  // FR-025a: top up short Easy pools with the next best-known countries of the region.
  const topUp = inRegion
    .filter((c) => !c.easy)
    .slice(0, Math.max(0, QUESTIONS_PER_ROUND - easy.length));
  return [...easy, ...topUp];
}

/**
 * Countries a round may use, both as question flags and as wrong choices (FR-007).
 * Hard = every country in the region; Easy = the curated well-known pool, topped up by rank.
 * World = all continents combined.
 */
export function buildPool(
  countries: readonly Country[],
  region: Region,
  difficulty: Difficulty,
): Country[] {
  const continents: readonly ContinentRegion[] = region === 'World' ? REGIONS : [region];
  return continents.flatMap((continent) =>
    difficulty === 'easy'
      ? easyPoolFor(countries, continent)
      : countries.filter((c) => c.region === continent).sort(byRank),
  );
}
