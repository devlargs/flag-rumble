import { PLAYABLE_REGIONS, type Region } from '@flag-rumble/flag-data';
import { validateNickname } from './nickname';
import type { Profile, RoundSettings } from './round/types';

/** Persistence port implemented by each app (localStorage, AsyncStorage). */
export interface ProfileStore {
  load(): Promise<Profile | null>;
  save(profile: Profile): Promise<void>;
}

export const PROFILE_STORAGE_KEY = 'flagrumble.profile.v1';

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

function parseSettings(raw: unknown): RoundSettings | null {
  if (!isObject(raw)) return null;
  const { region, difficulty, relaxed } = raw;
  if (typeof region !== 'string' || !PLAYABLE_REGIONS.includes(region as Region)) return null;
  if (difficulty !== 'easy' && difficulty !== 'hard') return null;
  if (typeof relaxed !== 'boolean') return null;
  return { region: region as Region, difficulty, relaxed };
}

/** Tolerant parse of stored data: anything invalid or from an unknown version → `null`. */
export function parseProfile(raw: unknown): Profile | null {
  if (!isObject(raw) || raw['v'] !== 1 || typeof raw['nickname'] !== 'string') return null;
  const nickname = validateNickname(raw['nickname']);
  const settings = parseSettings(raw['settings']);
  if (!nickname.ok || !settings) return null;
  const muted = typeof raw['muted'] === 'boolean' ? raw['muted'] : false;
  return { v: 1, nickname: nickname.value, settings, muted };
}

export function createProfile(nickname: string, settings: RoundSettings, muted = false): Profile {
  return { v: 1, nickname, settings, muted };
}
