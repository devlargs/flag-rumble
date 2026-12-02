import { QUESTION_TIME_MS } from '../constants';
import { roundReducer } from '../round/reducer';
import { answerOf, started, T0, wrongOf } from './helpers';

describe('feedback kinds (G15, FR-014, FR-017)', () => {
  it('correct → "correct", wrong → "miss", time-up → "timeout"', () => {
    const s0 = started();
    expect(roundReducer(s0, { type: 'ANSWER', code: answerOf(s0), now: T0 + 1 }).questions[0]?.result?.feedback).toBe('correct');
    expect(roundReducer(s0, { type: 'ANSWER', code: wrongOf(s0), now: T0 + 1 }).questions[0]?.result?.feedback).toBe('miss');
    expect(roundReducer(s0, { type: 'TICK', now: T0 + QUESTION_TIME_MS }).questions[0]?.result?.feedback).toBe('timeout');
  });

  it('a miss never carries a milestone or any "streak lost" signal', () => {
    const s0 = started();
    const r = roundReducer(s0, { type: 'ANSWER', code: wrongOf(s0), now: T0 + 1 }).questions[0]?.result;
    expect(r?.milestone).toBeNull();
    expect(Object.keys(r ?? {}).sort()).toEqual(
      ['correct', 'elapsedMs', 'feedback', 'milestone', 'picked', 'points', 'streakAfter'].sort(),
    );
  });
});
