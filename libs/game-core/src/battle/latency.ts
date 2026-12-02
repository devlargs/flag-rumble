import { MAX_LATENCY_ALLOWANCE_MS } from './constants';

/** How much network delay we forgive for a seat (FR-018a). */
export function latencyAllowance(rttMs: number): number {
  return Math.max(0, Math.min(rttMs, MAX_LATENCY_ALLOWANCE_MS));
}

/**
 * Latency-fair elapsed time (FR-018a, R4):
 * `elapsedUsed = clamp(client, max(0, serverElapsed − allowance), serverElapsed)`.
 * The device can claim it was faster than the server saw, but by no more than its measured
 * network delay (max 1 s). `late` = arrived after the deadline plus that allowance.
 */
export function clampElapsed(input: {
  clientElapsedMs: number;
  showAt: number;
  receivedAt: number;
  closesAt: number;
  rttMs: number;
}): { elapsedUsedMs: number; late: boolean } {
  const allowance = latencyAllowance(input.rttMs);
  const serverElapsed = Math.max(0, input.receivedAt - input.showAt);
  const lower = Math.max(0, serverElapsed - allowance);
  const client = Number.isFinite(input.clientElapsedMs) ? input.clientElapsedMs : serverElapsed;
  const elapsedUsedMs = Math.round(Math.min(serverElapsed, Math.max(lower, client)));
  return { elapsedUsedMs, late: input.receivedAt > input.closesAt + allowance };
}
