import { COUNTRIES } from '@flag-rumble/flag-data';
import { battleReducer, createRoom, type BattleEvent } from '../reducer';
import type { Room, SeatRole } from '../types';

export const T0 = 1_000_000;
export const HOST = 'user-host';
export const GUEST = 'user-guest';

export function unwrap(step: ReturnType<typeof battleReducer>): Room {
  if (!step.ok) throw new Error(`unexpected error ${step.error}`);
  return step.room;
}

export function apply(room: Room, ...events: BattleEvent[]): Room {
  return events.reduce((r, e) => unwrap(battleReducer(r, e)), room);
}

export function waitingRoom(now = T0): Room {
  return createRoom({ id: 'room-1', code: 'ABC234', host: { userId: HOST, nickname: 'Ana', kind: 'guest' }, now });
}

export function fullRoom(now = T0): Room {
  return apply(waitingRoom(now), { type: 'JOIN', userId: GUEST, nickname: 'Mia', kind: 'account', now });
}

export function started(seed = 7, now = T0): Room {
  return apply(fullRoom(now), { type: 'START', role: 'host', seed, countries: COUNTRIES, now });
}

/** A battle at question 0, opened by the countdown-ending tick at `T0 + 3000`. */
export function atFirstQuestion(seed = 7): Room {
  return apply(started(seed), { type: 'TICK', now: T0 + 3_000 });
}

export function current(room: Room) {
  const b = room.battle;
  if (!b) throw new Error('no battle');
  const q = b.questions[b.current];
  if (!q) throw new Error('no question');
  return q;
}

export function wrongChoice(room: Room): string {
  const q = current(room);
  return q.choices.find((c) => c !== q.answer) as string;
}

export function answerEvent(room: Room, role: SeatRole, correct: boolean, afterShowMs: number): BattleEvent {
  const q = current(room);
  return {
    type: 'ANSWER',
    role,
    questionIndex: q.index,
    code: correct ? q.answer : wrongChoice(room),
    clientElapsedMs: afterShowMs,
    now: (q.showAt as number) + afterShowMs,
  };
}

/** Keeps both seats fresh so no one forfeits while time moves on. */
export function beat(room: Room, now: number): Room {
  return apply(room, { type: 'HEARTBEAT', role: 'host', now }, { type: 'HEARTBEAT', role: 'guest', now });
}
