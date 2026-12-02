import type { CountryCode, Difficulty, Region } from '@flag-rumble/flag-data';
import type { Choices } from '../round/types';

/** 6 characters from `ROOM_CODE_ALPHABET`. */
export type RoomCode = string;

export interface BattleSettings {
  readonly region: Region;
  readonly difficulty: Difficulty;
}

export type SeatRole = 'host' | 'guest';
export const SEAT_ROLES: readonly SeatRole[] = ['host', 'guest'];
export type SeatKind = 'guest' | 'account';
export type Connection = 'online' | 'away';

export interface Seat {
  readonly role: SeatRole;
  /** `auth.uid()`; never sent to the other player. */
  readonly userId: string;
  readonly nickname: string;
  readonly kind: SeatKind;
  readonly lastSeenAt: number;
  /** Server-measured round-trip time (R4). */
  readonly rttMs: number;
  readonly wantsRematch: boolean;
  readonly forfeited: boolean;
}

export interface BattleAnswer {
  /** `null` = no answer, or arrived too late. */
  readonly picked: CountryCode | null;
  readonly receivedAt: number;
  readonly clientElapsedMs: number;
  readonly elapsedUsedMs: number;
  readonly correct: boolean;
  readonly points: number;
}

export interface BattleQuestion {
  readonly index: number;
  /** Never sent to clients before the reveal (FR-019). */
  readonly answer: CountryCode;
  readonly choices: Choices;
  readonly showAt: number | null;
  readonly closesAt: number | null;
  readonly closedAt: number | null;
  readonly answers: Readonly<Record<SeatRole, BattleAnswer | null>>;
}

export type BattlePhase = 'countdown' | 'question' | 'reveal' | 'finished';

export type BattleOutcome = { readonly winner: SeatRole } | { readonly tie: true };

export interface BattleResult {
  readonly scores: Readonly<Record<SeatRole, number>>;
  readonly correct: Readonly<Record<SeatRole, number>>;
  /** `null` only when cancelled. */
  readonly outcome: BattleOutcome | null;
  readonly reason: 'completed' | 'forfeit' | 'cancelled';
  readonly missed: Readonly<Record<SeatRole, readonly CountryCode[]>>;
}

export interface Battle {
  readonly number: number;
  /** Never sent to clients. */
  readonly seed: number;
  readonly settings: BattleSettings;
  readonly questions: readonly BattleQuestion[];
  readonly current: number;
  readonly phase: BattlePhase;
  readonly countdownEndsAt: number | null;
  readonly revealEndsAt: number | null;
  readonly result: BattleResult | null;
}

export type RoomStatus = 'waiting' | 'playing' | 'finished' | 'closed';
export type ClosedReason = 'hostLeft' | 'expired' | 'left' | 'cancelled';
export interface RoomEventNotice {
  readonly type: 'guestJoined' | 'guestLeft';
  readonly nickname: string;
}

export interface Room {
  readonly id: string;
  readonly code: RoomCode;
  readonly status: RoomStatus;
  readonly closedReason: ClosedReason | null;
  readonly lastEvent: RoomEventNotice | null;
  readonly settings: BattleSettings;
  readonly seats: { readonly host: Seat; readonly guest: Seat | null };
  readonly battle: Battle | null;
  readonly expiresAt: number;
  /** Optimistic concurrency; bumped by the repository on save (R1). */
  readonly version: number;
}

export type BattleError =
  | 'ROOM_FULL'
  | 'ROOM_CLOSED'
  | 'NOT_HOST'
  | 'NEEDS_GUEST'
  | 'WRONG_PHASE'
  | 'ALREADY_ANSWERED'
  | 'QUESTION_CLOSED'
  | 'BAD_CHOICE'
  | 'BAD_NICKNAME';

export type BattleStep =
  | { readonly ok: true; readonly room: Room }
  | { readonly ok: false; readonly error: BattleError };

// ---- client view (contracts/realtime-events.md) ----

export interface SeatView {
  readonly role: SeatRole;
  readonly nickname: string;
  readonly kind: SeatKind;
  readonly connection: Connection;
  readonly wantsRematch: boolean;
}

export interface RevealSeatView {
  readonly picked: CountryCode | null;
  readonly correct: boolean;
  readonly points: number;
}

export interface QuestionView {
  readonly index: number;
  readonly choices: Choices;
  /** The flag to draw at `showAt` (sent at most `SHOW_LEAD_MS` early; research R17). */
  readonly flag: CountryCode;
  readonly showAt: number;
  readonly closesAt: number;
  readonly answered: Readonly<Record<SeatRole, boolean>>;
  readonly reveal: null | ({ readonly answer: CountryCode } & Readonly<Record<SeatRole, RevealSeatView>>);
}

export interface BattleView {
  readonly number: number;
  readonly phase: BattlePhase;
  readonly countdownEndsAt: number | null;
  readonly current: number;
  readonly question: QuestionView | null;
  readonly revealEndsAt: number | null;
  readonly scores: Readonly<Record<SeatRole, number>>;
  readonly result: null | {
    readonly outcome: BattleOutcome | null;
    readonly reason: BattleResult['reason'];
    readonly correct: Readonly<Record<SeatRole, number>>;
    readonly missed: Readonly<Record<SeatRole, readonly CountryCode[]>>;
  };
}

export interface RoomSnapshot {
  readonly v: 1;
  readonly roomId: string;
  readonly code: RoomCode;
  readonly version: number;
  readonly serverNow: number;
  readonly status: RoomStatus;
  readonly closedReason?: ClosedReason;
  readonly lastEvent: RoomEventNotice | null;
  readonly settings: BattleSettings;
  readonly seats: { readonly host: SeatView; readonly guest: SeatView | null };
  readonly battle: BattleView | null;
}
