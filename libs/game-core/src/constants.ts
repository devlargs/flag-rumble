import type { RoundSettings } from './round/types';

export const QUESTIONS_PER_ROUND = 10;
export const QUESTION_TIME_MS = 20_000;
export const FEEDBACK_MS = 3_000;
export const BASE_POINTS = 100;
export const MAX_SPEED_BONUS = 100;
export const STREAK_MILESTONES = [3, 5, 10] as const;
export type StreakMilestone = (typeof STREAK_MILESTONES)[number];
export const NICKNAME_MAX_LENGTH = 12;

export const DEFAULT_SETTINGS: RoundSettings = Object.freeze({
  region: 'World',
  difficulty: 'easy',
  relaxed: false,
});
