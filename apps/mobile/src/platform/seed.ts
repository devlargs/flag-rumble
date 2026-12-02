import { getRandomValues } from 'expo-crypto';

/** Random 32-bit seed for a new round. */
export function randomSeed(): number {
  const buf = getRandomValues(new Uint32Array(1));
  return buf[0] ?? 0;
}
