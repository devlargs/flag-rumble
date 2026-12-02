import fc from 'fast-check';
import { BASE_POINTS, MAX_SPEED_BONUS, QUESTION_TIME_MS } from '../constants';
import { pointsFor } from '../scoring';

describe('pointsFor (FR-012, G8, SC-008)', () => {
  it('wrong or timed-out answers score 0', () => {
    expect(pointsFor(false, QUESTION_TIME_MS, false)).toBe(0);
    expect(pointsFor(false, 0, true)).toBe(0);
  });

  it('timed correct answers score 100–200', () => {
    expect(pointsFor(true, QUESTION_TIME_MS, false)).toBe(BASE_POINTS + MAX_SPEED_BONUS);
    expect(pointsFor(true, 0, false)).toBe(BASE_POINTS);
    expect(pointsFor(true, QUESTION_TIME_MS / 2, false)).toBe(150);
  });

  it('Relaxed correct answers always score the base points', () => {
    expect(pointsFor(true, QUESTION_TIME_MS, true)).toBe(BASE_POINTS);
    expect(pointsFor(true, 1, true)).toBe(BASE_POINTS);
  });

  it('property: never decreases as remaining time grows', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: QUESTION_TIME_MS }), fc.integer({ min: 0, max: QUESTION_TIME_MS }), (a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        expect(pointsFor(true, hi, false)).toBeGreaterThanOrEqual(pointsFor(true, lo, false));
      }),
    );
  });

  it('property: answering at least 0.2 s sooner always scores more (SC-008)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: QUESTION_TIME_MS - 200 }), fc.integer({ min: 200, max: QUESTION_TIME_MS }), (lo, gap) => {
        const hi = Math.min(QUESTION_TIME_MS, lo + gap);
        if (hi - lo < 200) return;
        expect(pointsFor(true, hi, false)).toBeGreaterThan(pointsFor(true, lo, false));
      }),
    );
  });

  it('equal-time answers within the same 0.2 s step can tie (documented limit)', () => {
    expect(pointsFor(true, 100, false)).toBe(pointsFor(true, 200, false));
  });

  it('property: always a whole number in range', () => {
    fc.assert(
      fc.property(fc.boolean(), fc.integer({ min: 0, max: QUESTION_TIME_MS }), fc.boolean(), (correct, ms, relaxed) => {
        const p = pointsFor(correct, ms, relaxed);
        expect(Number.isInteger(p)).toBe(true);
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(BASE_POINTS + MAX_SPEED_BONUS);
      }),
    );
  });
});
