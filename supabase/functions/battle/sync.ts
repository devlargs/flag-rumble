import { safeEqual } from './http.ts';

const NONCE_TTL_MS = 5_000;
const encoder = new TextEncoder();

async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(message)));
  let out = '';
  for (const b of sig) out += b.toString(16).padStart(2, '0');
  return out;
}

/** `base36(serverNow).hmac`, valid for 5 s (contracts/battle-api.md). */
export async function makeNonce(secret: string, now: number): Promise<string> {
  const ts = now.toString(36);
  return `${ts}.${await hmac(secret, ts)}`;
}

/** Single-use memory (per function instance). Good enough: a replay only re-measures RTT. */
const used = new Map<string, number>();

/** Returns the issue time if the nonce is genuine, fresh and unused; otherwise `null`. */
export async function checkNonce(secret: string, nonce: string, now: number): Promise<number | null> {
  const [ts, sig] = nonce.split('.');
  if (!ts || !sig) return null;
  if (!safeEqual(await hmac(secret, ts), sig)) return null;
  const issuedAt = parseInt(ts, 36);
  if (!Number.isFinite(issuedAt) || now < issuedAt || now - issuedAt > NONCE_TTL_MS) return null;
  for (const [k, at] of used) if (now - at > NONCE_TTL_MS) used.delete(k);
  if (used.has(nonce)) return null;
  used.set(nonce, now);
  return issuedAt;
}

/** Last RTT samples per user (per function instance); the seat stores their median (R4). */
const samples = new Map<string, number[]>();

export function recordRtt(uid: string, rtt: number): number {
  const list = [...(samples.get(uid) ?? []), rtt].slice(-3);
  samples.set(uid, list);
  const sorted = [...list].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] as number;
}
