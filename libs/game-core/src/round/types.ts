import type { CountryCode, Difficulty, Region } from '@flag-rumble/flag-data';
import type { StreakMilestone } from '../constants';

export interface RoundSettings {
  readonly region: Region;
  readonly difficulty: Difficulty;
  /** No timer, no time-outs, base points only (FR-009a). */
  readonly relaxed: boolean;
}

/** What happened on a question. Apps turn this into words via `kid-copy`. */
export type FeedbackKind = 'correct' | 'miss' | 'timeout';

export interface QuestionResult {
  /** `null` = timed out. */
  readonly picked: CountryCode | null;
  readonly correct: boolean;
  /** Active (unpaused) time taken, in ms. */
  readonly elapsedMs: number;
  readonly points: number;
  readonly streakAfter: number;
  readonly milestone: StreakMilestone | null;
  readonly feedback: FeedbackKind;
}

export type Choices = readonly [CountryCode, CountryCode, CountryCode, CountryCode];

export interface Question {
  readonly index: number;
  readonly answer: CountryCode;
  readonly choices: Choices;
  readonly result: QuestionResult | null;
}

/** `created` → `question` ⇄ `feedback` → `finished`; any non-terminal → `abandoned`. */
export type RoundPhase = 'created' | 'question' | 'feedback' | 'finished' | 'abandoned';

export interface RoundState {
  readonly id: string;
  readonly seed: number;
  readonly nickname: string;
  readonly settings: RoundSettings;
  readonly questions: readonly Question[];
  readonly current: number;
  readonly phase: RoundPhase;
  /** When the current question or feedback phase started (epoch ms). */
  readonly phaseStartedAt: number;
  /** Non-null while paused (app hidden / backgrounded / announcing). */
  readonly pausedAt: number | null;
  /** Paused time accumulated in the current phase. */
  readonly pausedMs: number;
  readonly score: number;
  readonly correctCount: number;
  readonly streak: number;
  readonly bestStreak: number;
}

export type RoundEvent =
  | { readonly type: 'START'; readonly now: number }
  | { readonly type: 'ANSWER'; readonly code: CountryCode; readonly now: number }
  | { readonly type: 'TICK'; readonly now: number }
  | { readonly type: 'ADVANCE'; readonly now: number }
  | { readonly type: 'PAUSE'; readonly now: number }
  | { readonly type: 'RESUME'; readonly now: number }
  | { readonly type: 'ABANDON' };

export interface RoundSummary {
  readonly nickname: string;
  readonly score: number;
  readonly correctCount: number;
  readonly total: number;
  /** Wrong or timed-out answers, in question order. */
  readonly missed: readonly CountryCode[];
  readonly perfect: boolean;
  readonly bestStreak: number;
}

/** The single local player profile (one per device). */
export interface Profile {
  readonly v: 1;
  readonly nickname: string;
  readonly settings: RoundSettings;
  readonly muted: boolean;
}
