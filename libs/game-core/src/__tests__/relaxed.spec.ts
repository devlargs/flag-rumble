import { BASE_POINTS } from '../constants';
import { remainingMs } from '../round/selectors';
import { answerOf, run, started, T0 } from './helpers';

describe('Relaxed mode (FR-009a, G13)', () => {
  it('never times out, no matter how long the player takes', () => {
    const s = run(started({ relaxed: true }), [
      { type: 'TICK', now: T0 + 20_000 },
      { type: 'TICK', now: T0 + 10 * 60_000 },
    ]);
    expect(s.phase).toBe('question');
    expect(s.questions[0]?.result).toBeNull();
  });

  it('accepts a late answer and scores base points only', () => {
    const s0 = started({ relaxed: true });
    const s = run(s0, [{ type: 'ANSWER', code: answerOf(s0), now: T0 + 5 * 60_000 }]);
    expect(s.questions[0]?.result).toMatchObject({ correct: true, points: BASE_POINTS });
  });

  it('fast answers also score only base points', () => {
    const s0 = started({ relaxed: true });
    const s = run(s0, [{ type: 'ANSWER', code: answerOf(s0), now: T0 + 1 }]);
    expect(s.score).toBe(BASE_POINTS);
  });

  it('has no countdown', () => {
    expect(remainingMs(started({ relaxed: true }), T0 + 1000)).toBeNull();
  });

  it('still counts streaks and milestones', () => {
    let s = started({ relaxed: true });
    for (let i = 0; i < 3; i++) {
      s = run(s, [
        { type: 'ANSWER', code: answerOf(s), now: T0 + i * 1000 + 500 },
        { type: 'ADVANCE', now: T0 + i * 1000 + 900 },
      ]);
    }
    expect(s.streak).toBe(3);
    expect(s.questions[2]?.result?.milestone).toBe(3);
  });

  it('still auto-advances after feedback', () => {
    const s0 = started({ relaxed: true });
    const s = run(s0, [
      { type: 'ANSWER', code: answerOf(s0), now: T0 + 1000 },
      { type: 'TICK', now: T0 + 4000 },
    ]);
    expect(s.current).toBe(1);
  });
});
