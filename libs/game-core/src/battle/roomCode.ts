import { randomInt, type Rng } from '../rng';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from './constants';
import type { RoomCode } from './types';

/** A random 6-character code without look-alike characters (FR-002). */
export function generateRoomCode(rng: Rng): RoomCode {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[randomInt(rng, ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

/** Trims, removes spaces and dashes, uppercases; `null` unless it's a valid code. */
export function normalizeRoomCode(raw: string): RoomCode | null {
  const code = raw.replace(/[\s-]+/g, '').toUpperCase();
  if (code.length !== ROOM_CODE_LENGTH) return null;
  for (const ch of code) if (!ROOM_CODE_ALPHABET.includes(ch)) return null;
  return code;
}
