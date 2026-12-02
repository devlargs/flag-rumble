import { battleTotals } from './outcome';
import { seatConnection } from './selectors';
import type { Battle, BattleView, QuestionView, Room, RoomSnapshot, Seat, SeatView } from './types';

function seatView(seat: Seat, now: number): SeatView {
  return {
    role: seat.role,
    nickname: seat.nickname,
    kind: seat.kind,
    connection: seatConnection(seat, now),
    wantsRematch: seat.wantsRematch,
  };
}

function questionView(battle: Battle): QuestionView | null {
  if (battle.phase === 'countdown') return null;
  const q = battle.questions[battle.current];
  if (!q || q.showAt === null || q.closesAt === null) return null;
  // A question cut short by a forfeit is never revealed.
  if (battle.phase === 'finished' && q.closedAt === null) return null;
  const view: QuestionView = {
    index: q.index,
    choices: q.choices,
    flag: q.answer,
    showAt: q.showAt,
    closesAt: q.closesAt,
    answered: { host: q.answers.host !== null, guest: q.answers.guest !== null },
    reveal: null,
  };
  if (q.closedAt === null) return view; // FR-019/FR-020: nothing about picks or the answer yet
  const pick = (role: 'host' | 'guest') => {
    const a = q.answers[role];
    return { picked: a?.picked ?? null, correct: a?.correct ?? false, points: a?.points ?? 0 };
  };
  return { ...view, reveal: { answer: q.answer, host: pick('host'), guest: pick('guest') } };
}

function battleView(battle: Battle): BattleView {
  const { scores } = battleTotals(battle);
  const r = battle.result;
  return {
    number: battle.number,
    phase: battle.phase,
    countdownEndsAt: battle.countdownEndsAt,
    current: battle.current,
    question: questionView(battle),
    revealEndsAt: battle.revealEndsAt,
    scores,
    result: r ? { outcome: r.outcome, reason: r.reason, correct: r.correct, missed: r.missed } : null,
  };
}

/**
 * What players see (contracts/realtime-events.md). Seat-neutral: both players get the same
 * object (B17). Never includes `userId`, `rttMs`, `seed`, or an unrevealed answer/pick (B10).
 */
export function toSnapshot(room: Room, now: number): RoomSnapshot {
  return {
    v: 1,
    roomId: room.id,
    code: room.code,
    version: room.version,
    serverNow: now,
    status: room.status,
    ...(room.closedReason ? { closedReason: room.closedReason } : {}),
    lastEvent: room.lastEvent,
    settings: { region: room.settings.region, difficulty: room.settings.difficulty },
    seats: {
      host: seatView(room.seats.host, now),
      guest: room.seats.guest ? seatView(room.seats.guest, now) : null,
    },
    battle: room.battle ? battleView(room.battle) : null,
  };
}
