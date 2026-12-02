import { BASE_POINTS, MAX_SPEED_BONUS, QUESTION_TIME_MS } from './constants';

/**
 * Points for one answer (FR-012, G8).
 * - Wrong or timed out: 0.
 * - Relaxed (no timer): base points only.
 * - Timed: base + speed bonus scaled by time left → 100…200, whole numbers.
 *   1 bonus point per 200 ms: an answer ≥ 0.2 s sooner always scores more (SC-008).
 */
export function pointsFor(correct: boolean, remainingMs: number, relaxed: boolean): number {
  if (!correct) return 0;
  if (relaxed) return BASE_POINTS;
  const fraction = Math.max(0, Math.min(1, remainingMs / QUESTION_TIME_MS));
  return BASE_POINTS + Math.round(MAX_SPEED_BONUS * fraction);
}
