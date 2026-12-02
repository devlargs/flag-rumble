# Contract: `@flag-rumble/game-core` battle module

New folder `libs/game-core/src/battle/`, re-exported from `index.ts`. It follows the same rules
as the solo engine: pure, no platform or Supabase imports, `now` and `Rng` injected
(Constitution II, VII). Types are in [data-model.md](../data-model.md) §1.

```ts
// ---- constants ----
export const BATTLE_QUESTIONS = 10;            // = QUESTIONS_PER_ROUND
export const COUNTDOWN_MS = 3_000;
export const SHOW_LEAD_MS = 600;               // schedule questions slightly in the future (R3)
export const REVEAL_MS = 3_000;                // = FEEDBACK_MS
export const AWAY_AFTER_MS = 10_000;
export const FORFEIT_AFTER_MS = 30_000;
export const MAX_LATENCY_ALLOWANCE_MS = 1_000;
export const ROOM_IDLE_MS = 10 * 60_000;
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;

// ---- room codes ----
export function generateRoomCode(rng: Rng): RoomCode;
export function normalizeRoomCode(raw: string): RoomCode | null; // trims, uppercases, rejects bad chars

// ---- engine ----
export type BattleEvent =
  | { type: 'JOIN'; userId: string; nickname: string; kind: SeatKind; now: number }
  | { type: 'SET_SETTINGS'; role: SeatRole; settings: BattleSettings; now: number }
  | { type: 'START'; role: SeatRole; seed: number; countries: readonly Country[]; now: number }
  | { type: 'ANSWER'; role: SeatRole; questionIndex: number; code: CountryCode; clientElapsedMs: number; now: number }
  | { type: 'TICK'; now: number }
  | { type: 'HEARTBEAT'; role: SeatRole; now: number }
  | { type: 'SET_RTT'; role: SeatRole; rttMs: number }
  | { type: 'REQUEST_REMATCH'; role: SeatRole; seed: number; countries: readonly Country[]; now: number }
  | { type: 'LEAVE'; role: SeatRole; now: number }
  | { type: 'SWEEP'; now: number };

export type BattleError =
  | 'ROOM_FULL' | 'ROOM_CLOSED' | 'NOT_HOST' | 'NEEDS_GUEST' | 'WRONG_PHASE'
  | 'ALREADY_ANSWERED' | 'QUESTION_CLOSED' | 'BAD_CHOICE' | 'BAD_NICKNAME';

export type BattleStep = { ok: true; room: Room } | { ok: false; error: BattleError };

export function createRoom(input: {
  id: string; code: RoomCode; host: { userId: string; nickname: string; kind: SeatKind }; now: number;
}): Room;
export function battleReducer(room: Room, event: BattleEvent): BattleStep;

// ---- pure helpers ----
export function clampElapsed(input: {
  clientElapsedMs: number; showAt: number; receivedAt: number; closesAt: number; rttMs: number;
}): { elapsedUsedMs: number; late: boolean };
export function decideOutcome(scores: Record<SeatRole, number>, correct: Record<SeatRole, number>): BattleOutcome;
export function nextDeadline(room: Room): number | null;        // when the next TICK can do something
export function seatConnection(seat: Seat, now: number): 'online' | 'away';

// ---- client view ----
export function toSnapshot(room: Room, now: number): RoomSnapshot;   // seat-neutral (same for both players)
```

## Behavioral guarantees (each backed by tests)

| # | Guarantee | FR |
|---|---|---|
| B1 | `generateRoomCode` only emits `ROOM_CODE_ALPHABET` characters, length 6; `normalizeRoomCode` accepts lowercase and spaces and rejects look-alikes | FR-002 |
| B2 | `JOIN` on a room with a guest → `ROOM_FULL`; on `closed` → `ROOM_CLOSED`; a bad nickname → `BAD_NICKNAME` | FR-005, FR-008 |
| B3 | `SET_SETTINGS` and `START` from the guest → `NOT_HOST`; `START` without a guest → `NEEDS_GUEST` | FR-010, FR-011 |
| B4 | `START` builds 10 questions with unique answers, choices from the chosen pool, same object for both seats; the pool top-up rule matches solo | FR-012, FR-013 |
| B5 | `START` → `countdown` (`countdownEndsAt = now + COUNTDOWN_MS`); the `TICK` that ends the countdown or a reveal opens the next question with `showAt = now + SHOW_LEAD_MS`, `closesAt = showAt + 20 000` | FR-014, FR-022 |
| B6 | A second `ANSWER` from the same seat → `ALREADY_ANSWERED`; state unchanged | FR-016 |
| B7 | When both have answered, the question closes at `now`; otherwise `TICK` at or after `closesAt` closes it and marks missing answers `picked: null, points: 0` | FR-017 |
| B8 | `points = pointsFor(correct, QUESTION_TIME_MS − elapsedUsedMs, false)`; identical to solo for the same elapsed time | FR-018 |
| B9 | `clampElapsed`: result ∈ [max(0, serverElapsed − min(rtt, 1000)), serverElapsed]; `late` when `receivedAt > closesAt + min(rtt, 1000)`; property-tested | FR-018a |
| B10 | `toSnapshot` never contains `answer`, any `picked`, `seed` or any `userId` for a question that isn't revealed; property-tested over random event sequences | FR-019, FR-020, FR-032 |
| B11 | `TICK` before a deadline is a no-op (same object); `TICK` is idempotent | R2 |
| B12 | After reveal 10 → `finished` with `result`; `decideOutcome` uses score, then correct count, then tie | FR-023, FR-024 |
| B13 | A seat with `now − lastSeenAt > 30 000` during `playing` → `finished`, `reason: 'forfeit'`, the other seat wins; `LEAVE` during `playing` does the same immediately | FR-028, FR-039 |
| B14 | Host `LEAVE` while `waiting` → `closed` (`hostLeft`); guest `LEAVE` while `waiting` → seat freed, room stays `waiting` with the same code, `expiresAt = now + 10 min`, `lastEvent = guestLeft` | FR-029, FR-029a |
| B15 | Rematch starts only when both seats requested it; the new battle uses a new seed, the same settings and `number + 1` | FR-027 |
| B16 | `SWEEP`: `waiting` past `expiresAt` → `closed`; `finished` idle over 10 min → `closed` | FR-006 |
| B17 | The snapshot is seat-neutral: both players get the identical object, so `choices` order and `showAt` always match | FR-013, FR-014 |
| B18 | Both seats away for more than 30 s while `playing` → `finished` with `reason: 'cancelled'`, `outcome: null`, room `closed` (`cancelled`); checked before the single-seat forfeit | FR-028, R21 |
