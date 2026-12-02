import type { SupabaseClient } from '@supabase/supabase-js';
import type { Room, Seat } from '../_shared/game-core.js';
import type { AnswerRow, AttemptKind, BattleRepo } from './ports.ts';

const iso = (ms: number) => new Date(ms).toISOString();
const ms = (ts: string) => Date.parse(ts);

interface RoomRow {
  id: string;
  state: Room;
  version: number;
  room_seats?: { user_id: string; last_seen_at: string }[];
}

function fromRow(row: RoomRow): Room {
  const room: Room = { ...row.state, version: row.version };
  const seen = new Map((row.room_seats ?? []).map((s) => [s.user_id, ms(s.last_seen_at)]));
  const merge = (seat: Seat | null): Seat | null => {
    if (!seat) return null;
    const t = seen.get(seat.userId);
    return t !== undefined && t > seat.lastSeenAt ? { ...seat, lastSeenAt: t } : seat;
  };
  return { ...room, seats: { host: merge(room.seats.host) as Seat, guest: merge(room.seats.guest) } };
}

function columns(room: Room) {
  // `version` lives in its own column; the rest of the domain room is the `state` document.
  const state: Record<string, unknown> = { ...room };
  delete state['version'];
  return {
    code: room.code,
    status: room.status,
    settings: room.settings,
    state,
    expires_at: iso(room.expiresAt),
    closed_at: room.status === 'closed' ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}

const SELECT = 'id, state, version, room_seats(user_id, last_seen_at)';

/** Postgres `BattleRepo` using the service-role client (bypasses RLS; data-model §2). */
export class PostgresRepo implements BattleRepo {
  constructor(private readonly db: SupabaseClient) {}

  private async syncSeats(room: Room): Promise<void> {
    const rows = (['host', 'guest'] as const)
      .map((role) => room.seats[role])
      .filter((s): s is Seat => s !== null)
      .map((s) => ({ room_id: room.id, role: s.role, user_id: s.userId, last_seen_at: iso(s.lastSeenAt) }));
    if (!room.seats.guest) {
      const { error } = await this.db.from('room_seats').delete().eq('room_id', room.id).eq('role', 'guest');
      if (error) throw error;
    }
    const { error } = await this.db.from('room_seats').upsert(rows, { onConflict: 'room_id,role' });
    if (error) throw error;
  }

  async loadRoom(id: string): Promise<Room | null> {
    const { data, error } = await this.db.from('rooms').select(SELECT).eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? fromRow(data as unknown as RoomRow) : null;
  }

  async loadRoomByCode(code: string): Promise<Room | null> {
    const { data, error } = await this.db.from('rooms').select(SELECT).eq('code', code).neq('status', 'closed').maybeSingle();
    if (error) throw error;
    return data ? fromRow(data as unknown as RoomRow) : null;
  }

  async insertRoom(room: Room): Promise<boolean> {
    const { error } = await this.db.from('rooms').insert({ id: room.id, version: room.version, ...columns(room) });
    if (error) {
      if (error.code === '23505') return false; // open code already taken
      throw error;
    }
    await this.syncSeats(room);
    return true;
  }

  async saveRoom(room: Room, expectedVersion: number): Promise<Room | null> {
    const saved: Room = { ...room, version: expectedVersion + 1 };
    const { data, error } = await this.db
      .from('rooms')
      .update({ ...columns(saved), version: saved.version })
      .eq('id', room.id)
      .eq('version', expectedVersion)
      .select('id');
    if (error) throw error;
    if (!data || data.length === 0) return null;
    await this.syncSeats(saved);
    return saved;
  }

  async insertAnswer(row: AnswerRow): Promise<void> {
    const { error } = await this.db.from('battle_answers').upsert(
      {
        room_id: row.roomId,
        battle_no: row.battleNo,
        question_index: row.questionIndex,
        role: row.role,
        picked: row.picked,
        client_elapsed_ms: row.clientElapsedMs,
        elapsed_used_ms: row.elapsedUsedMs,
        points: row.points,
        received_at: iso(row.receivedAt),
      },
      { onConflict: 'room_id,battle_no,question_index,role', ignoreDuplicates: true },
    );
    if (error) throw error;
  }

  async countRecentAttempts(uid: string, kind: AttemptKind, sinceMs: number): Promise<number> {
    const { count, error } = await this.db
      .from('join_attempts')
      .select('user_id', { count: 'exact', head: true })
      .eq('user_id', uid)
      .eq('kind', kind)
      .gte('at', iso(sinceMs));
    if (error) throw error;
    return count ?? 0;
  }

  async recordAttempt(uid: string, kind: AttemptKind, at: number): Promise<void> {
    const { error } = await this.db.from('join_attempts').insert({ user_id: uid, kind, at: iso(at) });
    if (error) throw error;
  }

  async dueRoomIds(now: number, limit: number): Promise<string[]> {
    const { data, error } = await this.db
      .from('rooms')
      .select('id')
      .or(`status.eq.playing,and(status.in.(waiting,finished),expires_at.lte.${iso(now)})`)
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((r: { id: string }) => r.id);
  }

  async roomIdsForUser(uid: string): Promise<string[]> {
    const { data, error } = await this.db
      .from('room_seats')
      .select('room_id, rooms!inner(status)')
      .eq('user_id', uid)
      .neq('rooms.status', 'closed');
    if (error) throw error;
    return (data ?? []).map((r: { room_id: string }) => r.room_id);
  }
}
