import { roundReducer } from '../round/reducer';
import { summary } from '../round/selectors';
import { answerOf, run, started, T0, wrongOf } from './helpers';

function finish(pattern: Array<'right' | 'wrong' | 'timeout'>) {
  let s = started();
  let now = T0;
  for (const p of pattern) {
    now += 30_000;
    if (p === 'timeout') s = roundReducer(s, { type: 'TICK', now: s.phaseStartedAt + 20_000 });
    else s = roundReducer(s, { type: 'ANSWER', code: p === 'right' ? answerOf(s) : wrongOf(s), now: s.phaseStartedAt + 1000 });
    s = roundReducer(s, { type: 'ADVANCE', now });
  }
  return s;
}

describe('summary (FR-020, FR-021, G-US4)', () => {
  it('is null until the round is finished', () => {
    expect(summary(started())).toBeNull();
    expect(summary(roundReducer(started(), { type: 'ABANDON' }))).toBeNull();
  });

  it('reports score, correct count, total and missed flags in question order', () => {
    const pattern = ['right', 'wrong', 'right', 'timeout', 'right', 'right', 'wrong', 'right', 'right', 'right'] as const;
    const s = finish([...pattern]);
    const sum = summary(s);
    expect(sum).not.toBeNull();
    expect(sum?.nickname).toBe('Mia');
    expect(sum?.total).toBe(10);
    expect(sum?.correctCount).toBe(7);
    expect(sum?.score).toBe(s.score);
    expect(sum?.missed).toEqual([1, 3, 6].map((i) => s.questions[i]?.answer));
    expect(sum?.perfect).toBe(false);
    expect(sum?.bestStreak).toBe(3);
  });

  it('marks a 10/10 round as perfect with nothing missed', () => {
    const sum = summary(finish(Array(10).fill('right')));
    expect(sum?.perfect).toBe(true);
    expect(sum?.missed).toEqual([]);
  });

  it('handles 0 correct', () => {
    const sum = summary(finish(Array(10).fill('wrong')));
    expect(sum?.correctCount).toBe(0);
    expect(sum?.score).toBe(0);
    expect(sum?.missed).toHaveLength(10);
    expect(sum?.perfect).toBe(false);
  });

  it('works after a finished round even with leftover events', () => {
    const s = run(finish(Array(10).fill('right')), [{ type: 'TICK', now: T0 + 10 ** 9 }]);
    expect(summary(s)?.perfect).toBe(true);
  });
});
