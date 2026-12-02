import type { Room } from '../_shared/game-core.js';
import type { AnswerRow, AttemptKind, BattleRepo } from './ports.ts';

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** In-memory `BattleRepo` for tests. Mirrors the Postgres rules (open-code uniqueness, CAS). */
export class MemoryRepo implements BattleRepo {
  readonly rooms = new Map<string, Room>();
  readonly answers: AnswerRow[] = [];
  readonly attempts: { uid: string; kind: AttemptKind; at: number }[] = [];
  /** Simulates a heartbeat via `touch_seat`. */
  readonly lastSeen = new Map<string, number>();
  /** Number of upcoming saves that should report a version conflict. */
  failNextSaves = 0;

  async loadRoom(id: string): Promise<Room | null> {
    const room = this.rooms.get(id);
    if (!room) return null;
    const copy = clone(room);
    for (const role of ['host', 'guest'] as const) {
      const seat = copy.seats[role];
      const seen = seat ? this.lastSeen.get(`${id}:${seat.userId}`) : undefined;
      if (seat && seen !== undefined && seen > seat.lastSeenAt) {
        (copy.seats as Record<string, unknown>)[role] = { ...seat, lastSeenAt: seen };
      }
    }
    return copy;
  }

  async loadRoomByCode(code: string): Promise<Room | null> {
    for (const room of this.rooms.values()) if (room.code === code && room.status !== 'closed') return this.loadRoom(room.id);
    return null;
  }

  async insertRoom(room: Room): Promise<boolean> {
    for (const r of this.rooms.values()) if (r.code === room.code && r.status !== 'closed') return false;
    this.rooms.set(room.id, clone(room));
    return true;
  }

  async saveRoom(room: Room, expectedVersion: number): Promise<Room | null> {
    const stored = this.rooms.get(room.id);
    if (this.failNextSaves > 0) {
      this.failNextSaves--;
      return null;
    }
    if (!stored || stored.version !== expectedVersion) return null;
    const saved = { ...clone(room), version: expectedVersion + 1 };
    this.rooms.set(room.id, saved);
    return clone(saved);
  }

  async insertAnswer(row: AnswerRow): Promise<void> {
    const dup = this.answers.some(
      (a) => a.roomId === row.roomId && a.battleNo === row.battleNo && a.questionIndex === row.questionIndex && a.role === row.role,
    );
    if (!dup) this.answers.push(row);
  }

  async countRecentAttempts(uid: string, kind: AttemptKind, sinceMs: number): Promise<number> {
    return this.attempts.filter((a) => a.uid === uid && a.kind === kind && a.at >= sinceMs).length;
  }

  async recordAttempt(uid: string, kind: AttemptKind, at: number): Promise<void> {
    this.attempts.push({ uid, kind, at });
  }

  async dueRoomIds(now: number): Promise<string[]> {
    return [...this.rooms.values()]
      .filter((r) => r.status === 'playing' || (r.status !== 'closed' && r.expiresAt <= now))
      .map((r) => r.id);
  }

  async roomIdsForUser(uid: string): Promise<string[]> {
    return [...this.rooms.values()]
      .filter((r) => r.status !== 'closed' && (r.seats.host.userId === uid || r.seats.guest?.userId === uid))
      .map((r) => r.id);
  }
}
