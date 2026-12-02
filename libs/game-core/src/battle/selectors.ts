import { AWAY_AFTER_MS, FORFEIT_AFTER_MS } from './constants';
import { latencyAllowance } from './latency';
import type { Battle, Connection, Room, Seat, SeatRole } from './types';

export function seatConnection(seat: Seat, now: number): Connection {
  return now - seat.lastSeenAt <= AWAY_AFTER_MS ? 'online' : 'away';
}

export function isGone(seat: Seat, now: number): boolean {
  return now - seat.lastSeenAt > FORFEIT_AFTER_MS;
}

export function otherRole(role: SeatRole): SeatRole {
  return role === 'host' ? 'guest' : 'host';
}

/** When an open question may be closed: deadline plus the slowest missing seat's allowance. */
export function questionCloseAt(room: Room, battle: Battle): number | null {
  const q = battle.questions[battle.current];
  if (!q || q.closesAt === null) return null;
  let grace = 0;
  for (const role of ['host', 'guest'] as const) {
    const seat = room.seats[role];
    if (seat && q.answers[role] === null) grace = Math.max(grace, latencyAllowance(seat.rttMs));
  }
  return q.closesAt + grace;
}

/** When the next `TICK` can change something, or `null` if nothing is scheduled (R2). */
export function nextDeadline(room: Room): number | null {
  const battle = room.battle;
  if (room.status !== 'playing' || !battle) return null;
  let phaseDeadline: number | null = null;
  if (battle.phase === 'countdown') phaseDeadline = battle.countdownEndsAt;
  else if (battle.phase === 'question') phaseDeadline = questionCloseAt(room, battle);
  else if (battle.phase === 'reveal') phaseDeadline = battle.revealEndsAt;
  const seats = [room.seats.host, room.seats.guest].filter((s): s is Seat => s !== null);
  const forfeitAt = Math.min(...seats.map((s) => s.lastSeenAt + FORFEIT_AFTER_MS + 1));
  return phaseDeadline === null ? forfeitAt : Math.min(phaseDeadline, forfeitAt);
}
