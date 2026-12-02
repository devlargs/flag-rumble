import type { Country, CountryCode } from '@flag-rumble/flag-data';
import { DEFAULT_SETTINGS, QUESTION_TIME_MS } from '../constants';
import { validateNickname } from '../nickname';
import { buildPool } from '../pool';
import { generateQuestions } from '../questions';
import { createSeededRng } from '../rng';
import { pointsFor } from '../scoring';
import {
  BATTLE_QUESTIONS,
  COUNTDOWN_MS,
  DEFAULT_RTT_MS,
  REVEAL_MS,
  ROOM_IDLE_MS,
  SHOW_LEAD_MS,
} from './constants';
import { clampElapsed } from './latency';
import { battleTotals, decideOutcome } from './outcome';
import { isGone, otherRole, questionCloseAt } from './selectors';
import type {
  Battle,
  BattleAnswer,
  BattleError,
  BattleQuestion,
  BattleSettings,
  BattleStep,
  Room,
  RoomCode,
  Seat,
  SeatKind,
  SeatRole,
} from './types';

export type BattleEvent =
  | { readonly type: 'JOIN'; readonly userId: string; readonly nickname: string; readonly kind: SeatKind; readonly now: number }
  | { readonly type: 'SET_SETTINGS'; readonly role: SeatRole; readonly settings: BattleSettings; readonly now: number }
  | { readonly type: 'START'; readonly role: SeatRole; readonly seed: number; readonly countries: readonly Country[]; readonly now: number }
  | {
      readonly type: 'ANSWER';
      readonly role: SeatRole;
      readonly questionIndex: number;
      readonly code: CountryCode;
      readonly clientElapsedMs: number;
      readonly now: number;
    }
  | { readonly type: 'TICK'; readonly now: number }
  | { readonly type: 'HEARTBEAT'; readonly role: SeatRole; readonly now: number }
  | { readonly type: 'SET_RTT'; readonly role: SeatRole; readonly rttMs: number }
  | {
      readonly type: 'REQUEST_REMATCH';
      readonly role: SeatRole;
      readonly seed: number;
      readonly countries: readonly Country[];
      readonly now: number;
    }
  | { readonly type: 'LEAVE'; readonly role: SeatRole; readonly now: number }
  | { readonly type: 'SWEEP'; readonly now: number };

export const BATTLE_DEFAULT_SETTINGS: BattleSettings = Object.freeze({
  region: DEFAULT_SETTINGS.region,
  difficulty: DEFAULT_SETTINGS.difficulty,
});

const ok = (room: Room): BattleStep => ({ ok: true, room });
const fail = (error: BattleError): BattleStep => ({ ok: false, error });

function newSeat(role: SeatRole, p: { userId: string; nickname: string; kind: SeatKind }, now: number): Seat {
  return {
    role,
    userId: p.userId,
    nickname: p.nickname,
    kind: p.kind,
    lastSeenAt: now,
    rttMs: DEFAULT_RTT_MS,
    wantsRematch: false,
    forfeited: false,
  };
}

/** A new waiting room. The caller validates the nickname and makes the code unique. */
export function createRoom(input: {
  id: string;
  code: RoomCode;
  host: { userId: string; nickname: string; kind: SeatKind };
  now: number;
  settings?: BattleSettings;
}): Room {
  return {
    id: input.id,
    code: input.code,
    status: 'waiting',
    closedReason: null,
    lastEvent: null,
    settings: input.settings ?? BATTLE_DEFAULT_SETTINGS,
    seats: { host: newSeat('host', input.host, input.now), guest: null },
    battle: null,
    expiresAt: input.now + ROOM_IDLE_MS,
    version: 0,
  };
}

function withSeat(room: Room, role: SeatRole, patch: Partial<Seat>): Room {
  const seat = room.seats[role];
  if (!seat) return room;
  return { ...room, seats: { ...room.seats, [role]: { ...seat, ...patch } } };
}

function seen(room: Room, role: SeatRole, now: number): Room {
  return withSeat(room, role, { lastSeenAt: now });
}

function emptyAnswers(): Record<SeatRole, BattleAnswer | null> {
  return { host: null, guest: null };
}

function newBattle(room: Room, number: number, seed: number, countries: readonly Country[], now: number): Battle {
  const settings = room.settings;
  const pool = buildPool(countries, settings.region, settings.difficulty);
  const questions = generateQuestions(pool, createSeededRng(seed), {
    avoidLookAlikes: settings.difficulty === 'easy',
    count: BATTLE_QUESTIONS,
  }).map(
    (q): BattleQuestion => ({
      index: q.index,
      answer: q.answer,
      choices: q.choices,
      showAt: null,
      closesAt: null,
      closedAt: null,
      answers: emptyAnswers(),
    }),
  );
  return {
    number,
    seed,
    settings,
    questions,
    current: 0,
    phase: 'countdown',
    countdownEndsAt: now + COUNTDOWN_MS,
    revealEndsAt: null,
    result: null,
  };
}

function startBattle(room: Room, number: number, seed: number, countries: readonly Country[], now: number): Room {
  const reset = (s: Seat | null): Seat | null => (s ? { ...s, wantsRematch: false, forfeited: false } : null);
  return {
    ...room,
    status: 'playing',
    lastEvent: null,
    seats: { host: reset(room.seats.host) as Seat, guest: reset(room.seats.guest) },
    battle: newBattle(room, number, seed, countries, now),
  };
}

function replaceQuestion(battle: Battle, q: BattleQuestion): Battle {
  return { ...battle, questions: battle.questions.map((x) => (x.index === q.index ? q : x)) };
}

function openQuestion(battle: Battle, index: number, now: number): Battle {
  const q = battle.questions[index] as BattleQuestion;
  const showAt = now + SHOW_LEAD_MS;
  return {
    ...replaceQuestion(battle, { ...q, showAt, closesAt: showAt + QUESTION_TIME_MS }),
    current: index,
    phase: 'question',
    countdownEndsAt: null,
    revealEndsAt: null,
  };
}

function missingAnswer(now: number): BattleAnswer {
  return { picked: null, receivedAt: now, clientElapsedMs: 0, elapsedUsedMs: QUESTION_TIME_MS, correct: false, points: 0 };
}

function closeQuestion(battle: Battle, now: number): Battle {
  const q = battle.questions[battle.current] as BattleQuestion;
  const closed: BattleQuestion = {
    ...q,
    closedAt: now,
    answers: { host: q.answers.host ?? missingAnswer(now), guest: q.answers.guest ?? missingAnswer(now) },
  };
  return { ...replaceQuestion(battle, closed), phase: 'reveal', revealEndsAt: now + REVEAL_MS };
}

function finish(room: Room, battle: Battle, reason: 'completed' | 'forfeit', now: number, loser?: SeatRole): Room {
  const totals = battleTotals(battle);
  const outcome = loser ? { winner: otherRole(loser) } : decideOutcome(totals.scores, totals.correct);
  return {
    ...room,
    status: 'finished',
    expiresAt: now + ROOM_IDLE_MS,
    battle: {
      ...battle,
      phase: 'finished',
      countdownEndsAt: null,
      revealEndsAt: null,
      result: { scores: totals.scores, correct: totals.correct, outcome, reason, missed: totals.missed },
    },
  };
}

function cancel(room: Room, battle: Battle, now: number): Room {
  const totals = battleTotals(battle);
  return {
    ...room,
    status: 'closed',
    closedReason: 'cancelled',
    expiresAt: now,
    battle: {
      ...battle,
      phase: 'finished',
      countdownEndsAt: null,
      revealEndsAt: null,
      result: { scores: totals.scores, correct: totals.correct, outcome: null, reason: 'cancelled', missed: totals.missed },
    },
  };
}

/** Both away → cancelled (checked first, B18); one away → that seat forfeits (B13). */
function connectionCheck(room: Room, now: number): Room {
  const battle = room.battle;
  const guest = room.seats.guest;
  if (room.status !== 'playing' || !battle || !guest) return room;
  const hostGone = isGone(room.seats.host, now);
  const guestGone = isGone(guest, now);
  if (hostGone && guestGone) return cancel(room, battle, now);
  if (hostGone || guestGone) {
    const loser: SeatRole = hostGone ? 'host' : 'guest';
    return finish(withSeat(room, loser, { forfeited: true }), battle, 'forfeit', now, loser);
  }
  return room;
}

/** Advances every timed step that is due at `now`. Returns the same object if nothing is due (B11). */
function advance(room: Room, now: number): Room {
  let current = connectionCheck(room, now);
  for (let guard = 0; guard < 4 && current.status === 'playing' && current.battle; guard++) {
    const battle: Battle = current.battle;
    let next: Battle | null = null;
    if (battle.phase === 'countdown' && battle.countdownEndsAt !== null && now >= battle.countdownEndsAt) {
      next = openQuestion(battle, 0, now);
    } else if (battle.phase === 'question') {
      const closeAt = questionCloseAt(current, battle);
      if (closeAt !== null && now >= closeAt) next = closeQuestion(battle, now);
    } else if (battle.phase === 'reveal' && battle.revealEndsAt !== null && now >= battle.revealEndsAt) {
      if (battle.current + 1 < battle.questions.length) next = openQuestion(battle, battle.current + 1, now);
      else return finish(current, battle, 'completed', now);
    }
    if (!next) break;
    current = { ...current, battle: next };
  }
  return current;
}

function expire(room: Room, now: number): Room {
  if ((room.status === 'waiting' || room.status === 'finished') && now >= room.expiresAt) {
    return { ...room, status: 'closed', closedReason: 'expired' };
  }
  return room;
}

function join(room: Room, e: Extract<BattleEvent, { type: 'JOIN' }>): BattleStep {
  if (room.status === 'closed') return fail('ROOM_CLOSED');
  for (const role of ['host', 'guest'] as const) {
    if (room.seats[role]?.userId === e.userId) return ok(seen(room, role, e.now)); // rejoin
  }
  if (room.seats.guest || room.status !== 'waiting') return fail('ROOM_FULL');
  const nickname = validateNickname(e.nickname);
  if (!nickname.ok) return fail('BAD_NICKNAME');
  return ok({
    ...room,
    lastEvent: { type: 'guestJoined', nickname: nickname.value },
    seats: { ...room.seats, guest: newSeat('guest', { ...e, nickname: nickname.value }, e.now) },
  });
}

function answer(room: Room, e: Extract<BattleEvent, { type: 'ANSWER' }>): BattleStep {
  const battle = room.battle;
  const seat = room.seats[e.role];
  if (room.status !== 'playing' || !battle || !seat || battle.phase === 'countdown') return fail('WRONG_PHASE');
  if (e.questionIndex < battle.current || (e.questionIndex === battle.current && battle.phase !== 'question')) {
    return fail('QUESTION_CLOSED');
  }
  if (e.questionIndex !== battle.current || battle.phase !== 'question') return fail('WRONG_PHASE');
  const q = battle.questions[battle.current] as BattleQuestion;
  if (q.answers[e.role] !== null) return fail('ALREADY_ANSWERED');
  if (!q.choices.includes(e.code)) return fail('BAD_CHOICE');

  const { elapsedUsedMs, late } = clampElapsed({
    clientElapsedMs: e.clientElapsedMs,
    showAt: q.showAt as number,
    receivedAt: e.now,
    closesAt: q.closesAt as number,
    rttMs: seat.rttMs,
  });
  const correct = !late && e.code === q.answer;
  const record: BattleAnswer = {
    picked: late ? null : e.code,
    receivedAt: e.now,
    clientElapsedMs: Number.isFinite(e.clientElapsedMs) ? Math.round(e.clientElapsedMs) : 0,
    elapsedUsedMs,
    correct,
    points: pointsFor(correct, QUESTION_TIME_MS - elapsedUsedMs, false),
  };
  const answered: BattleQuestion = { ...q, answers: { ...q.answers, [e.role]: record } };
  let next = replaceQuestion(battle, answered);
  if (answered.answers.host && answered.answers.guest) next = closeQuestion(next, e.now); // B7
  return ok(seen({ ...room, battle: next }, e.role, e.now));
}

function leave(room: Room, e: Extract<BattleEvent, { type: 'LEAVE' }>): BattleStep {
  const seat = room.seats[e.role];
  if (room.status === 'closed' || !seat) return ok(room); // idempotent
  if (room.status === 'waiting') {
    if (e.role === 'host') return ok({ ...room, status: 'closed', closedReason: 'hostLeft' });
    return ok({
      ...room,
      seats: { ...room.seats, guest: null },
      expiresAt: e.now + ROOM_IDLE_MS,
      lastEvent: { type: 'guestLeft', nickname: seat.nickname },
    });
  }
  if (room.status === 'playing' && room.battle) {
    const finished = finish(withSeat(room, e.role, { forfeited: true }), room.battle, 'forfeit', e.now, e.role);
    return ok({ ...finished, status: 'closed', closedReason: 'left' });
  }
  return ok({ ...room, status: 'closed', closedReason: 'left' });
}

function rematch(room: Room, e: Extract<BattleEvent, { type: 'REQUEST_REMATCH' }>): BattleStep {
  if (room.status !== 'finished' || !room.battle) return fail('WRONG_PHASE');
  if (!room.seats.guest) return fail('NEEDS_GUEST');
  const asked = withSeat(seen(room, e.role, e.now), e.role, { wantsRematch: true });
  const other = asked.seats[otherRole(e.role)] as Seat;
  if (!other.wantsRematch) return ok({ ...asked, expiresAt: e.now + ROOM_IDLE_MS });
  return ok(startBattle(asked, room.battle.number + 1, e.seed, e.countries, e.now)); // B15
}

/** The authoritative battle rules. Pure: `now`, seeds and countries come in with each event. */
export function battleReducer(room: Room, event: BattleEvent): BattleStep {
  switch (event.type) {
    case 'JOIN':
      return join(room, event);
    case 'SET_SETTINGS':
      if (event.role !== 'host') return fail('NOT_HOST');
      if (room.status !== 'waiting' && room.status !== 'finished') return fail('WRONG_PHASE');
      return ok(seen({ ...room, settings: { ...event.settings } }, 'host', event.now));
    case 'START':
      if (event.role !== 'host') return fail('NOT_HOST');
      if (room.status !== 'waiting') return fail('WRONG_PHASE');
      if (!room.seats.guest) return fail('NEEDS_GUEST');
      return ok(startBattle(seen(room, 'host', event.now), 1, event.seed, event.countries, event.now));
    case 'ANSWER':
      return answer(room, event);
    case 'TICK':
      return ok(advance(room, event.now));
    case 'HEARTBEAT':
      return ok(seen(room, event.role, event.now));
    case 'SET_RTT':
      return ok(withSeat(room, event.role, { rttMs: Math.max(0, Math.round(event.rttMs)) }));
    case 'REQUEST_REMATCH':
      return rematch(room, event);
    case 'LEAVE':
      return leave(room, event);
    case 'SWEEP':
      return ok(expire(advance(room, event.now), event.now));
  }
}
