import { BASE_POINTS } from './constants';

/**
 * Points for one answer (FR-012). Wrong or timed out: 0. Correct: base points.
 * (Speed bonus added in User Story 2.)
 */
export function pointsFor(correct: boolean, _remainingMs: number, _relaxed: boolean): number {
  return correct ? BASE_POINTS : 0;
}
