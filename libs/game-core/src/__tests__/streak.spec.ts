import fc from 'fast-check';
import { roundReducer } from '../round/reducer';
import type { RoundEvent, RoundState } from '../round/types';
import { answerOf, run, started, T0, wrongOf } from './helpers';

function answerSequence(pattern: boolean[]): RoundState {
  let s = started();
  pattern.forEach((right, i) => {
    const now = T0 + i * 5000;
    s = run(s, [
      { type: 'ANSWER', code: right ? answerOf(s) : wrongOf(s), now: now + 1000 },
      { type: 'ADVANCE', now: now + 1500 },
    ]);
  });
  return s;
}

describe('streaks (FR-013, FR-014, G10)', () => {
  it('counts consecutive correct answers and records milestones at 3, 5 and 10', () => {
    const s = answerSequence(Array(10).fill(true));
    expect(s.questions.map((q) => q.result?.streakAfter)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(s.questions.map((q) => q.result?.milestone)).toEqual([null, null, 3, null, 5, null, null, null, null, 10]);
    expect(s.bestStreak).toBe(10);
  });

  it('resets silently on a miss and can reach a milestone again', () => {
    const s = answerSequence([true, true, true, false, true, true, true, true, true, false]);
    const streaks = s.questions.map((q) => q.result?.streakAfter);
    expect(streaks).toEqual([1, 2, 3, 0, 1, 2, 3, 4, 5, 0]);
    expect(s.questions.map((q) => q.result?.milestone)).toEqual([null, null, 3, null, null, null, 3, null, 5, null]);
    expect(s.bestStreak).toBe(5);
    expect(s.questions[3]?.result?.milestone).toBeNull();
  });

  it('time-outs reset the streak too', () => {
    let s = started();
    s = run(s, [
      { type: 'ANSWER', code: answerOf(s), now: T0 + 1000 },
      { type: 'ADVANCE', now: T0 + 1500 },
      { type: 'TICK', now: T0 + 1500 + 20_000 },
    ]);
    expect(s.streak).toBe(0);
    expect(s.bestStreak).toBe(1);
  });

  it('property: score never decreases across random event sequences (G9)', () => {
    const eventArb = fc.oneof(
      fc.record({ type: fc.constant('ANSWER_RIGHT' as const), dt: fc.integer({ min: 0, max: 25_000 }) }),
      fc.record({ type: fc.constant('ANSWER_WRONG' as const), dt: fc.integer({ min: 0, max: 25_000 }) }),
      fc.record({ type: fc.constantFrom('TICK', 'ADVANCE', 'PAUSE', 'RESUME' as const), dt: fc.integer({ min: 0, max: 25_000 }) }),
    );
    fc.assert(
      fc.property(fc.integer(), fc.array(eventArb, { maxLength: 80 }), (seed, events) => {
        let s = started({}, seed);
        let now = T0;
        let last = s.score;
        for (const e of events) {
          now += e.dt;
          const q = s.questions[s.current];
          let ev: RoundEvent;
          if (e.type === 'ANSWER_RIGHT' && q) ev = { type: 'ANSWER', code: q.answer, now };
          else if (e.type === 'ANSWER_WRONG' && q) ev = { type: 'ANSWER', code: q.choices.find((c) => c !== q.answer) ?? q.answer, now };
          else ev = { type: e.type === 'ANSWER_RIGHT' || e.type === 'ANSWER_WRONG' ? 'TICK' : e.type, now };
          s = roundReducer(s, ev);
          expect(s.score).toBeGreaterThanOrEqual(last);
          expect(s.correctCount).toBeLessThanOrEqual(s.questions.length);
          last = s.score;
        }
      }),
      { numRuns: 300 },
    );
  });
});
