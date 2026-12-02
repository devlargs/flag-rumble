import type { Country, Room, RoomSnapshot } from '../_shared/game-core.js';

/** The verified caller, from their Supabase JWT. Never from the request body. */
export interface Caller {
  readonly uid: string;
  readonly isAnonymous: boolean;
  readonly email: string | null;
  /** The raw access token (used to act as the user, e.g. converting a guest). */
  readonly token: string;
}

export interface AnswerRow {
  readonly roomId: string;
  readonly battleNo: number;
  readonly questionIndex: number;
  readonly role: 'host' | 'guest';
  readonly picked: string | null;
  readonly clientElapsedMs: number;
  readonly elapsedUsedMs: number;
  readonly points: number;
  readonly receivedAt: number;
}

export type AttemptKind = 'join' | 'delete';

/** Storage for rooms. `saveRoom` is an optimistic compare-and-set on `version` (R1). */
export interface BattleRepo {
  loadRoom(id: string): Promise<Room | null>;
  /** Only rooms that are not closed. */
  loadRoomByCode(code: string): Promise<Room | null>;
  /** `false` when the code is already used by an open room. */
  insertRoom(room: Room): Promise<boolean>;
  /** Returns the saved room (version + 1), or `null` on a version conflict. */
  saveRoom(room: Room, expectedVersion: number): Promise<Room | null>;
  insertAnswer(row: AnswerRow): Promise<void>;
  countRecentAttempts(uid: string, kind: AttemptKind, sinceMs: number): Promise<number>;
  recordAttempt(uid: string, kind: AttemptKind, at: number): Promise<void>;
  /** Room ids that may need a SWEEP at `now` (playing, or waiting/finished past expiry). */
  dueRoomIds(now: number, limit: number): Promise<string[]>;
  /** Open rooms where the user holds a seat. */
  roomIdsForUser(uid: string): Promise<string[]>;
}

export interface Broadcaster {
  sendSnapshot(roomId: string, snapshot: RoomSnapshot): Promise<void>;
}

export interface AccountUser {
  readonly id: string;
  readonly email: string | null;
  readonly isAnonymous: boolean;
  readonly emailConfirmed: boolean;
}

export interface HistoryInput {
  readonly userId: string;
  readonly opponentNickname: string;
  readonly opponentKind: 'guest' | 'account';
  readonly myScore: number;
  readonly opponentScore: number;
  readonly result: 'win' | 'loss' | 'tie';
  readonly reason: 'completed' | 'forfeit';
  readonly region: string;
  readonly difficulty: string;
}

export interface Stats {
  readonly played: number;
  readonly wins: number;
  readonly losses: number;
  readonly ties: number;
}

export interface HistoryRow {
  readonly opponentNickname: string;
  readonly opponentKind: 'guest' | 'account';
  readonly myScore: number;
  readonly opponentScore: number;
  readonly result: 'win' | 'loss' | 'tie';
  readonly reason: 'completed' | 'forfeit';
  readonly region: string;
  readonly difficulty: string;
  readonly endedAt: string;
}

export type ConvertResult = 'ok' | 'EMAIL_TAKEN' | 'WEAK_PASSWORD' | 'BAD_EMAIL';

/** Account operations (Supabase Auth admin + account tables). */
export interface Accounts {
  getUser(uid: string): Promise<AccountUser | null>;
  /** Adds email + password to the caller's anonymous user, keeping the uid (R19). */
  convertGuest(caller: Caller, email: string, password: string, redirectTo: string): Promise<ConvertResult>;
  sendPasswordReset(email: string, redirectTo: string): Promise<void>;
  isConfirmedAccountEmail(email: string): Promise<boolean>;
  checkPassword(email: string, password: string): Promise<boolean>;
  deleteUser(uid: string): Promise<void>;
  getNickname(uid: string): Promise<string | null>;
  setNickname(uid: string, nickname: string): Promise<void>;
  getStats(uid: string): Promise<Stats>;
  getHistory(uid: string, limit: number): Promise<HistoryRow[]>;
  recordResult(input: HistoryInput): Promise<void>;
}

export interface Deps {
  readonly repo: BattleRepo;
  readonly broadcaster: Broadcaster;
  readonly accounts: Accounts;
  readonly countries: readonly Country[];
  now(): number;
  /** Crypto-strength 32-bit seed. */
  randomSeed(): number;
  randomId(): string;
  readonly webOrigin: string;
  readonly sweepSecret: string;
  readonly nonceSecret: string;
  readonly log?: (msg: string, extra?: unknown) => void;
}
