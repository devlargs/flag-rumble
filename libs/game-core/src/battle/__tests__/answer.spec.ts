import { QUESTION_TIME_MS } from '../../constants';
import { pointsFor } from '../../scoring';
import { REVEAL_MS } from '../constants';
import { battleReducer } from '../reducer';
import { nextDeadline } from '../selectors';
import { answerEvent, apply, atFirstQuestion, current, started, T0 } from './helpers';

describe('B6 one answer per seat', () => {
  it('rejects a second answer and leaves state unchanged', () => {
    const room = apply(atFirstQuestion(), answerEvent(atFirstQuestion(), 'host', true, 2_000));
    const again = battleReducer(room, answerEvent(room, 'host', false, 3_000));
    expect(again).toEqual({ ok: false, error: 'ALREADY_ANSWERED' });
  });

  it('rejects choices that are not offered', () => {
    const room = atFirstQuestion();
    expect(battleReducer(room, { ...answerEvent(room, 'host', true, 1_000), code: 'ZZ' } as never)).toEqual({
      ok: false,
      error: 'BAD_CHOICE',
    });
  });

  it('rejects answers in the wrong phase or for another question', () => {
    expect(battleReducer(started(), { type: 'ANSWER', role: 'host', questionIndex: 0, code: 'FR', clientElapsedMs: 0, now: T0 })).toEqual({
      ok: false,
      error: 'WRONG_PHASE',
    });
    const room = atFirstQuestion();
    expect(battleReducer(room, { ...answerEvent(room, 'host', true, 1_000), questionIndex: 3 } as never)).toEqual({
      ok: false,
      error: 'WRONG_PHASE',
    });
  });
});

describe('B7 closing a question', () => {
  it('closes as soon as both have answered', () => {
    const r0 = atFirstQuestion();
    const r1 = apply(r0, answerEvent(r0, 'host', true, 2_000));
    expect(r1.battle!.phase).toBe('question');
    const ev = answerEvent(r1, 'guest', false, 4_000);
    const r2 = apply(r1, ev);
    expect(r2.battle!.phase).toBe('reveal');
    expect(current(r2).closedAt).toBe(ev.type === 'ANSWER' ? ev.now : 0);
    expect(r2.battle!.revealEndsAt).toBe(current(r2).closedAt! + REVEAL_MS);
    // an answer after the close is refused
    expect(battleReducer(r2, ev)).toEqual({ ok: false, error: 'QUESTION_CLOSED' });
  });

  it('closes at the deadline (plus latency allowance) and gives missing answers 0', () => {
    const r0 = atFirstQuestion();
    const r1 = apply(r0, answerEvent(r0, 'host', true, 1_000));
    const closeAt = nextDeadline(r1)!;
    expect(closeAt).toBe(current(r1).closesAt! + 300); // guest default rtt 300 ms
    expect(apply(r1, { type: 'TICK', now: closeAt - 1 })).toBe(r1);
    const r2 = apply(r1, { type: 'TICK', now: closeAt });
    expect(r2.battle!.phase).toBe('reveal');
    expect(current(r2).answers.guest).toMatchObject({ picked: null, points: 0, correct: false });
  });

  it('moves on after the reveal and refuses answers for old questions', () => {
    const r0 = atFirstQuestion();
    const r1 = apply(r0, answerEvent(r0, 'host', true, 1_000), answerEvent(r0, 'guest', true, 1_000));
    const r2 = apply(r1, { type: 'TICK', now: r1.battle!.revealEndsAt! });
    expect(r2.battle!.current).toBe(1);
    expect(r2.battle!.phase).toBe('question');
    expect(battleReducer(r2, answerEvent(r0, 'host', true, 1_000))).toEqual({ ok: false, error: 'QUESTION_CLOSED' });
  });
});

describe('B8 points', () => {
  it('match solo pointsFor for the same elapsed time', () => {
    const r0 = atFirstQuestion();
    const r1 = apply(r0, answerEvent(r0, 'host', true, 5_000), answerEvent(r0, 'guest', false, 5_000));
    const q = current(r1);
    expect(q.answers.host!.points).toBe(pointsFor(true, QUESTION_TIME_MS - 5_000, false));
    expect(q.answers.guest!.points).toBe(0);
    expect(r1.battle!.questions[0]!.answers.host!.elapsedUsedMs).toBe(5_000);
  });

  it('marks very late answers as not accepted (picked null, 0 points)', () => {
    const r0 = atFirstQuestion();
    const q = current(r0);
    const late = apply(r0, {
      type: 'ANSWER',
      role: 'host',
      questionIndex: 0,
      code: q.answer,
      clientElapsedMs: 100,
      now: q.closesAt! + 301,
    });
    // guest has not answered, so the question is still open; host's answer is recorded as late
    expect(current(late).answers.host).toMatchObject({ picked: null, correct: false, points: 0 });
  });
});
