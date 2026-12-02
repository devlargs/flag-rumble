import { FEEDBACK_MS, QUESTION_TIME_MS } from '../constants';
import type { Question, RoundState } from './types';

/** Active (unpaused) time spent in the current phase. */
export function activeElapsedMs(state: RoundState, now: number): number {
  const end = state.pausedAt ?? now;
  return Math.max(0, end - state.phaseStartedAt - state.pausedMs);
}

/** Time left to answer, or `null` when no timer applies (not in a question, or Relaxed). */
export function remainingMs(state: RoundState, now: number): number | null {
  if (state.phase !== 'question' || state.settings.relaxed) return null;
  return Math.max(0, QUESTION_TIME_MS - activeElapsedMs(state, now));
}

/** Time until feedback auto-advances, or `null` outside feedback. */
export function feedbackRemainingMs(state: RoundState, now: number): number | null {
  if (state.phase !== 'feedback') return null;
  return Math.max(0, FEEDBACK_MS - activeElapsedMs(state, now));
}

export function currentQuestion(state: RoundState): Question | null {
  if (state.phase !== 'question' && state.phase !== 'feedback') return null;
  return state.questions[state.current] ?? null;
}

export function isPaused(state: RoundState): boolean {
  return state.pausedAt !== null;
}
