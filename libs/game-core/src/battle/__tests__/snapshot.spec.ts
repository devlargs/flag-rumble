import fc from 'fast-check';
import { COUNTRIES } from '@flag-rumble/flag-data';
import { battleReducer, type BattleEvent } from '../reducer';
import { toSnapshot } from '../snapshot';
import type { Room } from '../types';
import { atFirstQuestion, current, fullRoom, T0 } from './helpers';

const FORBIDDEN_ALWAYS = ['seed', 'userId', 'rttMs', 'lastSeenAt', 'clientElapsedMs', 'receivedAt'];

function keysDeep(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((v) => keysDeep(v, out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      out.add(k);
      keysDeep(v, out);
    }
  }
  return out;
}

/** Random but valid-looking events driven by the current room (so many sequences reach play). */
const eventArb = fc.record({
  kind: fc.constantFrom('answerRight', 'answerWrong', 'tick', 'beat', 'leave', 'rematch', 'start'),
  role: fc.constantFrom('host' as const, 'guest' as const),
  dt: fc.integer({ min: 0, max: 25_000 }),
});

function toEvent(room: Room, e: { kind: string; role: 'host' | 'guest'; dt: number }, now: number): BattleEvent {
  const b = room.battle;
  const q = b?.questions[b.current];
  switch (e.kind) {
    case 'answerRight':
    case 'answerWrong': {
      const code = q ? (e.kind === 'answerRight' ? q.answer : (q.choices.find((c) => c !== q.answer) as string)) : 'FR';
      return { type: 'ANSWER', role: e.role, questionIndex: b?.current ?? 0, code, clientElapsedMs: e.dt % 20_000, now };
    }
    case 'beat':
      return { type: 'HEARTBEAT', role: e.role, now };
    case 'leave':
      return { type: 'LEAVE', role: e.role, now };
    case 'rematch':
      return { type: 'REQUEST_REMATCH', role: e.role, seed: now, countries: COUNTRIES, now };
    case 'start':
      return { type: 'START', role: 'host', seed: now, countries: COUNTRIES, now };
    default:
      return { type: 'TICK', now };
  }
}

describe('B10 / B17 snapshot hiding', () => {
  it('never leaks the answer, picks, seed or user ids before the reveal', () => {
    fc.assert(
      fc.property(fc.array(eventArb, { maxLength: 60 }), (events) => {
        let room = fullRoom();
        let now = T0;
        for (const e of events) {
          now += e.dt;
          const step = battleReducer(room, toEvent(room, e, now));
          if (step.ok) room = step.room;
          const snap = toSnapshot(room, now);
          const keys = keysDeep(snap);
          for (const k of FORBIDDEN_ALWAYS) expect(keys.has(k)).toBe(false);
          const q = snap.battle?.question;
          if (q && q.reveal === null) {
            expect(JSON.stringify(q)).not.toMatch(/"answer"|"picked"|"correct"|"points"/);
            // scores only count revealed questions
            const b = room.battle!;
            const open = b.questions[b.current]!;
            const revealedTotal = b.questions
              .filter((x) => x.closedAt !== null)
              .reduce((s, x) => s + (x.answers.host?.points ?? 0), 0);
            expect(snap.battle!.scores.host).toBe(revealedTotal);
            expect(open.closedAt).toBeNull();
          }
        }
      }),
      { numRuns: 200 },
    );
  });

  it('is seat-neutral: one object for both players', () => {
    const room = atFirstQuestion();
    expect(toSnapshot(room, T0 + 5_000)).toEqual(toSnapshot(room, T0 + 5_000));
    const snap = toSnapshot(room, T0 + 5_000);
    expect(snap.seats.host).not.toHaveProperty('isYou');
  });

  it('shows the flag, choices and answered flags during a question', () => {
    const room = atFirstQuestion();
    const q = current(room);
    const snap = toSnapshot(room, q.showAt!);
    expect(snap.battle!.question).toMatchObject({
      index: 0,
      flag: q.answer,
      choices: q.choices,
      showAt: q.showAt,
      closesAt: q.closesAt,
      answered: { host: false, guest: false },
      reveal: null,
    });
    expect(snap.closedReason).toBeUndefined();
  });

  it('marks a seat away after 10 s without a heartbeat', () => {
    const room = fullRoom();
    expect(toSnapshot(room, T0 + 10_000).seats.guest!.connection).toBe('online');
    expect(toSnapshot(room, T0 + 10_001).seats.guest!.connection).toBe('away');
  });
});
