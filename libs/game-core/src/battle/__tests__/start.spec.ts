import { COUNTRIES } from '@flag-rumble/flag-data';
import { QUESTION_TIME_MS } from '../../constants';
import { buildPool } from '../../pool';
import { BATTLE_QUESTIONS, COUNTDOWN_MS, SHOW_LEAD_MS } from '../constants';
import { battleReducer } from '../reducer';
import { nextDeadline } from '../selectors';
import { apply, atFirstQuestion, fullRoom, started, T0, waitingRoom } from './helpers';

describe('B3 START permissions', () => {
  it('only the host can start', () => {
    expect(battleReducer(fullRoom(), { type: 'START', role: 'guest', seed: 1, countries: COUNTRIES, now: T0 })).toEqual({
      ok: false,
      error: 'NOT_HOST',
    });
  });

  it('needs a guest', () => {
    expect(battleReducer(waitingRoom(), { type: 'START', role: 'host', seed: 1, countries: COUNTRIES, now: T0 })).toEqual({
      ok: false,
      error: 'NEEDS_GUEST',
    });
  });

  it('only from the waiting room', () => {
    expect(battleReducer(started(), { type: 'START', role: 'host', seed: 1, countries: COUNTRIES, now: T0 })).toEqual({
      ok: false,
      error: 'WRONG_PHASE',
    });
  });
});

describe('B4 questions', () => {
  it('builds 10 unique questions from the chosen pool', () => {
    const room = started(99);
    const battle = room.battle!;
    expect(battle.questions).toHaveLength(BATTLE_QUESTIONS);
    const answers = battle.questions.map((q) => q.answer);
    expect(new Set(answers).size).toBe(BATTLE_QUESTIONS);
    const pool = new Set(buildPool(COUNTRIES, 'World', 'easy').map((c) => c.code));
    for (const q of battle.questions) {
      expect(q.choices).toContain(q.answer);
      expect(new Set(q.choices).size).toBe(4);
      for (const c of q.choices) expect(pool.has(c)).toBe(true);
    }
  });

  it('uses the same questions for the same seed and different ones for another seed', () => {
    expect(started(5).battle!.questions).toEqual(started(5).battle!.questions);
    expect(started(5).battle!.questions).not.toEqual(started(6).battle!.questions);
  });
});

describe('B5 countdown and question timing', () => {
  it('starts with a 3 s countdown', () => {
    const room = started();
    expect(room.status).toBe('playing');
    expect(room.battle!.phase).toBe('countdown');
    expect(room.battle!.countdownEndsAt).toBe(T0 + COUNTDOWN_MS);
    expect(room.battle!.number).toBe(1);
    expect(nextDeadline(room)).toBe(T0 + COUNTDOWN_MS);
  });

  it('opens question 1 slightly in the future when the countdown ends', () => {
    const now = T0 + COUNTDOWN_MS + 40;
    const room = apply(started(), { type: 'TICK', now });
    const q = room.battle!.questions[0]!;
    expect(room.battle!.phase).toBe('question');
    expect(q.showAt).toBe(now + SHOW_LEAD_MS);
    expect(q.closesAt).toBe(now + SHOW_LEAD_MS + QUESTION_TIME_MS);
  });
});

describe('B11 TICK', () => {
  it('is a no-op (same object) before a deadline', () => {
    const room = started();
    expect(apply(room, { type: 'TICK', now: T0 + COUNTDOWN_MS - 1 })).toBe(room);
    const open = atFirstQuestion();
    expect(apply(open, { type: 'TICK', now: open.battle!.questions[0]!.closesAt! - 1 })).toBe(open);
  });

  it('is idempotent', () => {
    const once = atFirstQuestion();
    const now = T0 + COUNTDOWN_MS;
    expect(apply(once, { type: 'TICK', now })).toBe(once);
  });

  it('does nothing outside a battle', () => {
    const room = fullRoom();
    expect(apply(room, { type: 'TICK', now: T0 + 999_999 })).toBe(room);
    expect(nextDeadline(room)).toBeNull();
  });
});
