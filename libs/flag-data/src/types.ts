/** ISO 3166-1 alpha-2 code, uppercase (e.g. "FR"). */
export type CountryCode = string;

/** The five quiz regions (UN M49 continental grouping). `World` is virtual and not stored. */
export const REGIONS = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'] as const;
export type ContinentRegion = (typeof REGIONS)[number];
export type Region = ContinentRegion | 'World';

/** All regions a player can choose, in display order. */
export const PLAYABLE_REGIONS: readonly Region[] = ['World', ...REGIONS];

export type Difficulty = 'easy' | 'hard';

export interface Country {
  readonly code: CountryCode;
  /** Kid-friendly English display name. */
  readonly name: string;
  readonly region: ContinentRegion;
  /** Editorially "well-known" (Easy pool). */
  readonly easy: boolean;
  /** Familiarity within its region: 1 = best known, unique and contiguous per region. */
  readonly rank: number;
  /** Flags that look very similar (symmetric). */
  readonly lookAlikes?: readonly CountryCode[];
}
