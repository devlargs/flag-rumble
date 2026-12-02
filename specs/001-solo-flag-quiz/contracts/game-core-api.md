# Contract: `@flag-rumble/game-core` public API

Platform-agnostic TypeScript. MUST NOT import React, React Native, Next, Expo, DOM or Node APIs.
All functions are pure unless noted. Types refer to [data-model.md](../data-model.md).

```ts
// ---- constants ----
export const QUESTIONS_PER_ROUND = 10;
export const QUESTION_TIME_MS = 20_000;
export const FEEDBACK_MS = 3_000;
export const BASE_POINTS = 100;
export const MAX_SPEED_BONUS = 100;
export const STREAK_MILESTONES = [3, 5, 10] as const;

// ---- ports (implemented by apps) ----
export interface Rng { next(): number /* [0,1) */ }
export function createSeededRng(seed: number): Rng;
export interface ProfileStore {
  load(): Promise<Profile | null>;
  save(profile: Profile): Promise<void>;
}

// ---- pools & questions ----
export function buildPool(countries: readonly Country[], region: Region, difficulty: Difficulty): Country[];
export function generateQuestions(pool: readonly Country[], rng: Rng, opts: { avoidLookAlikes: boolean }): Question[];

// ---- round engine ----
export type RoundEvent =
  | { type: 'START'; now: number }
  | { type: 'ANSWER'; code: CountryCode; now: number }
  | { type: 'TICK'; now: number }
  | { type: 'ADVANCE'; now: number }
  | { type: 'PAUSE'; now: number }
  | { type: 'RESUME'; now: number }
  | { type: 'ABANDON' };

export function createRound(input: {
  nickname: string; settings: RoundSettings; countries: readonly Country[]; seed: number;
}): RoundState;                       // phase 'created'
export function roundReducer(state: RoundState, event: RoundEvent): RoundState;

// ---- selectors ----
export function remainingMs(state: RoundState, now: number): number | null;   // null when relaxed or not in question
export function feedbackRemainingMs(state: RoundState, now: number): number | null;
export function currentQuestion(state: RoundState): Question | null;
export function summary(state: RoundState): RoundSummary | null;               // only when finished

// ---- scoring ----
export function pointsFor(correct: boolean, remainingMs: number, relaxed: boolean): number;

// ---- nickname ----
export function validateNickname(raw: string): NicknameResult;

// ---- profile helpers ----
export function parseProfile(raw: unknown): Profile | null;   // tolerant of bad/old data
export const DEFAULT_SETTINGS: RoundSettings;                 // World / easy / relaxed=false
```

## Behavioral guarantees (each backed by tests)

| ID | Guarantee | Spec |
|----|-----------|------|
| G1 | `questions.length === min(10, pool.length)`; answers unique within a round. | FR-005, FR-008 |
| G2 | Each question has 4 distinct choices incl. the answer, all from the pool. | FR-006, FR-007 |
| G3 | Answer position is uniform over 0..3 (property test, χ² over 10k seeded rounds). | FR-006 |
| G4 | Easy: no choice is a look-alike of the answer. | Edge case |
| G5 | Easy regional pool size ≥ 10 for every region; World Easy = union. | FR-025a |
| G6 | Only the first `ANSWER` per question changes state; later events are no-ops. | FR-011 |
| G7 | Timed: `ANSWER` with remaining > 0 is accepted; remaining ≤ 0 → timeout (0 pts). | FR-010 |
| G8 | `pointsFor` ∈ [100, 200] when correct+timed; 100 when relaxed; 0 when wrong. Non-decreasing in remainingMs; strictly greater for ≥ 200 ms difference (1 bonus point per 200 ms). | FR-012, SC-008 |
| G9 | `score` never decreases across any event sequence. | FR-012 |
| G10 | Milestone emitted exactly when streak hits 3, 5, 10; miss resets streak to 0 with no "streak lost" message id. | FR-013, FR-014 |
| G11 | Paused time is excluded from both question timer and feedback delay. | Edge case, FR-019 |
| G12 | Feedback auto-advances when ≥ 3000 ms (unpaused) elapsed on `TICK`; `ADVANCE` advances immediately. | FR-019 |
| G13 | Relaxed: no timeout ever occurs regardless of `TICK` timing. | FR-009a |
| G14 | Same seed + same events ⇒ identical state (determinism). | Constitution VII |
| G15 | A wrong answer gives `feedback: 'miss'`, a timeout gives `'timeout'`, and no result ever carries a "streak lost" signal. | FR-014, FR-017 |
| G16 | `validateNickname` rejects empty, >12 chars, disallowed chars, profanity (incl. leetspeak). | FR-002 |
