import type { Country, CountryCode } from '@flag-rumble/flag-data';
import { FEEDBACK_MS, QUESTION_TIME_MS, STREAK_MILESTONES, type StreakMilestone } from '../constants';
import { buildPool } from '../pool';
import { generateQuestions } from '../questions';
import { createSeededRng } from '../rng';
import { pointsFor } from '../scoring';
import { activeElapsedMs } from './selectors';
import type { QuestionResult, RoundEvent, RoundSettings, RoundState } from './types';

export interface CreateRoundInput {
  readonly nickname: string;
  readonly settings: RoundSettings;
  readonly countries: readonly Country[];
  readonly seed: number;
}

/** Builds a new round in phase `created`. Same input ⇒ same round (G14). */
export function createRound({ nickname, settings, countries, seed }: CreateRoundInput): RoundState {
  const rng = createSeededRng(seed);
  const pool = buildPool(countries, settings.region, settings.difficulty);
  const questions = generateQuestions(pool, rng, {
    avoidLookAlikes: settings.difficulty === 'easy',
  });
  return {
    id: `round-${(seed >>> 0).toString(36)}`,
    seed,
    nickname,
    settings,
    questions,
    current: 0,
    phase: 'created',
    phaseStartedAt: 0,
    pausedAt: null,
    pausedMs: 0,
    score: 0,
    correctCount: 0,
    streak: 0,
    bestStreak: 0,
  };
}

const isMilestone = (n: number): n is StreakMilestone =>
  (STREAK_MILESTONES as readonly number[]).includes(n);

function resolve(state: RoundState, picked: CountryCode | null, elapsedMs: number, now: number): RoundState {
  const question = state.questions[state.current];
  if (!question) return state;
  const correct = picked !== null && picked === question.answer;
  const remaining = Math.max(0, QUESTION_TIME_MS - elapsedMs);
  const points = pointsFor(correct, remaining, state.settings.relaxed);
  const streakAfter = correct ? state.streak + 1 : 0;
  const result: QuestionResult = {
    picked,
    correct,
    elapsedMs,
    points,
    streakAfter,
    milestone: correct && isMilestone(streakAfter) ? streakAfter : null,
    feedback: correct ? 'correct' : picked === null ? 'timeout' : 'miss',
  };
  const questions = state.questions.map((q, i) => (i === state.current ? { ...q, result } : q));
  return {
    ...state,
    questions,
    phase: 'feedback',
    phaseStartedAt: now,
    pausedAt: null,
    pausedMs: 0,
    score: state.score + points,
    correctCount: state.correctCount + (correct ? 1 : 0),
    streak: streakAfter,
    bestStreak: Math.max(state.bestStreak, streakAfter),
  };
}

function advance(state: RoundState, now: number): RoundState {
  const next = state.current + 1;
  if (next >= state.questions.length) {
    return { ...state, phase: 'finished', pausedAt: null, pausedMs: 0, phaseStartedAt: now };
  }
  return { ...state, current: next, phase: 'question', phaseStartedAt: now, pausedAt: null, pausedMs: 0 };
}

/**
 * The whole solo round as a pure reducer (constitution II). Time comes in on events; invalid
 * events return the same state object so double taps and late ticks are harmless (FR-011).
 */
export function roundReducer(state: RoundState, event: RoundEvent): RoundState {
  const active = state.phase === 'question' || state.phase === 'feedback';

  switch (event.type) {
    case 'START':
      if (state.phase !== 'created') return state;
      return { ...state, phase: 'question', phaseStartedAt: event.now, pausedAt: null, pausedMs: 0 };

    case 'PAUSE':
      if (!active || state.pausedAt !== null) return state;
      return { ...state, pausedAt: event.now };

    case 'RESUME':
      if (!active || state.pausedAt === null) return state;
      return {
        ...state,
        pausedMs: state.pausedMs + Math.max(0, event.now - state.pausedAt),
        pausedAt: null,
      };

    case 'ANSWER': {
      if (state.phase !== 'question' || state.pausedAt !== null) return state;
      const question = state.questions[state.current];
      if (!question || !question.choices.includes(event.code)) return state;
      const elapsed = activeElapsedMs(state, event.now);
      if (!state.settings.relaxed && elapsed >= QUESTION_TIME_MS) {
        return resolve(state, null, QUESTION_TIME_MS, event.now);
      }
      return resolve(state, event.code, elapsed, event.now);
    }

    case 'TICK': {
      if (!active || state.pausedAt !== null) return state;
      const elapsed = activeElapsedMs(state, event.now);
      if (state.phase === 'question') {
        if (state.settings.relaxed || elapsed < QUESTION_TIME_MS) return state;
        return resolve(state, null, QUESTION_TIME_MS, event.now);
      }
      return elapsed >= FEEDBACK_MS ? advance(state, event.now) : state;
    }

    case 'ADVANCE':
      if (state.phase !== 'feedback') return state;
      return advance(state, event.now);

    case 'ABANDON':
      if (!active && state.phase !== 'created') return state;
      return { ...state, phase: 'abandoned', pausedAt: null };
  }
}
