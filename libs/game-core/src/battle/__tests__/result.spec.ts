import { COUNTRIES } from '@flag-rumble/flag-data';
import { BATTLE_QUESTIONS, ROOM_IDLE_MS } from '../constants';
import { decideOutcome } from '../outcome';
import { battleReducer } from '../reducer';
import type { Room } from '../types';
import { answerEvent, apply, atFirstQuestion, beat, T0 } from './helpers';

/** Plays every question: host always right, guest right only on even questions. */
function playAll(room: Room, guestRight = (i: number) => i % 2 === 0): Room {
  let r = room;
  for (let i = 0; i < BATTLE_QUESTIONS; i++) {
    r = beat(r, r.battle!.questions[i]!.showAt!);
    r = apply(r, answerEvent(r, 'host', true, 2_000), answerEvent(r, 'guest', guestRight(i), 3_000));
    r = apply(r, { type: 'TICK', now: r.battle!.revealEndsAt! });
  }
  return r;
}

describe('B12 outcome', () => {
  it('decideOutcome: score, then correct count, then tie', () => {
    expect(decideOutcome({ host: 300, guest: 200 }, { host: 1, guest: 5 })).toEqual({ winner: 'host' });
    expect(decideOutcome({ host: 200, guest: 300 }, { host: 5, guest: 1 })).toEqual({ winner: 'guest' });
    expect(decideOutcome({ host: 300, guest: 300 }, { host: 3, guest: 2 })).toEqual({ winner: 'host' });
    expect(decideOutcome({ host: 300, guest: 300 }, { host: 2, guest: 3 })).toEqual({ winner: 'guest' });
    expect(decideOutcome({ host: 300, guest: 300 }, { host: 3, guest: 3 })).toEqual({ tie: true });
  });

  it('finishes after the 10th reveal with the result and missed flags', () => {
    const done = playAll(atFirstQuestion());
    expect(done.status).toBe('finished');
    const result = done.battle!.result!;
    expect(result.reason).toBe('completed');
    expect(result.outcome).toEqual({ winner: 'host' });
    expect(result.correct).toEqual({ host: 10, guest: 5 });
    expect(result.missed.host).toEqual([]);
    expect(result.missed.guest).toHaveLength(5);
    expect(done.expiresAt).toBeGreaterThan(T0);
  });
});

describe('B15 rematch', () => {
  it('starts only when both asked, with a new seed, same settings and number + 1', () => {
    const done = playAll(atFirstQuestion());
    const now = done.expiresAt - ROOM_IDLE_MS + 1_000;
    const one = apply(done, { type: 'REQUEST_REMATCH', role: 'guest', seed: 123, countries: COUNTRIES, now });
    expect(one.status).toBe('finished');
    expect(one.seats.guest!.wantsRematch).toBe(true);
    const both = apply(one, { type: 'REQUEST_REMATCH', role: 'host', seed: 456, countries: COUNTRIES, now: now + 1 });
    expect(both.status).toBe('playing');
    expect(both.battle!.number).toBe(2);
    expect(both.battle!.seed).toBe(456);
    expect(both.battle!.settings).toEqual(done.battle!.settings);
    expect(both.seats.host.wantsRematch).toBe(false);
    expect(both.seats.guest!.wantsRematch).toBe(false);
  });

  it('is refused outside a finished room', () => {
    expect(battleReducer(atFirstQuestion(), { type: 'REQUEST_REMATCH', role: 'host', seed: 1, countries: COUNTRIES, now: T0 })).toEqual({
      ok: false,
      error: 'WRONG_PHASE',
    });
  });
});

describe('B16 finished rooms', () => {
  it('close after 10 idle minutes, and leaving closes them', () => {
    const done = playAll(atFirstQuestion());
    expect(apply(done, { type: 'SWEEP', now: done.expiresAt - 1 })).toBe(done);
    expect(apply(done, { type: 'SWEEP', now: done.expiresAt })).toMatchObject({ status: 'closed', closedReason: 'expired' });
    expect(apply(done, { type: 'LEAVE', role: 'guest', now: done.expiresAt - 1 })).toMatchObject({
      status: 'closed',
      closedReason: 'left',
    });
  });
});
