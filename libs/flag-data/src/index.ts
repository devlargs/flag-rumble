import countriesJson from './data/countries.json';
import type { Country, CountryCode } from './types';

export * from './types';

/** All 195 quiz countries (193 UN members + Vatican City + Palestine). */
export const COUNTRIES: readonly Country[] = countriesJson as readonly Country[];

const byCode = new Map<CountryCode, Country>(COUNTRIES.map((c) => [c.code, c]));

export function getCountry(code: CountryCode): Country {
  const country = byCode.get(code);
  if (!country) throw new Error(`Unknown country code: ${code}`);
  return country;
}

/** Path of a flag asset relative to the flags folder, e.g. "fr.svg". */
export function flagFileName(code: CountryCode): string {
  return `${code.toLowerCase()}.svg`;
}
