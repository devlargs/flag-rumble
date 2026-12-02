import { BASE_POINTS, FEEDBACK_MS, QUESTION_TIME_MS } from '../constants';
import { roundReducer } from '../round/reducer';
import { answerOf, newRound, run, started, T0, wrongOf } from './helpers';

describe('roundReducer — lifecycle', () => {
  it('creates a round in phase "created" with 10 questions', () => {
    const s = newRound();
    expect(s.phase).toBe('created');
    expect(s.questions).toHaveLength(10);
    expect(s.score).toBe(0);
    expect(s.nickname).toBe('Mia');
  });

  it('START begins the first question', () => {
    const s = started();
    expect(s.phase).toBe('question');
    expect(s.current).toBe(0);
    expect(s.phaseStartedAt).toBe(T0);
  });

  it('START is ignored once started', () => {
    const s = started();
    expect(roundReducer(s, { type: 'START', now: T0 + 5 })).toBe(s);
  });

  it('plays 10 questions then finishes', () => {
    let s = started();
    let now = T0;
    for (let i = 0; i < 10; i++) {
      expect(s.phase).toBe('question');
      expect(s.current).toBe(i);
      now += 1000;
      s = roundReducer(s, { type: 'ANSWER', code: answerOf(s), now });
      expect(s.phase).toBe('feedback');
      s = roundReducer(s, { type: 'ADVANCE', now });
    }
    expect(s.phase).toBe('finished');
    expect(s.correctCount).toBe(10);
  });

  it('ABANDON ends the round; terminal phases ignore further events', () => {
    const s = roundReducer(started(), { type: 'ABANDON' });
    expect(s.phase).toBe('abandoned');
    expect(roundReducer(s, { type: 'TICK', now: T0 + 99_000 })).toBe(s);
    expect(roundReducer(s, { type: 'ABANDON' })).toBe(s);
  });
});

describe('roundReducer — answers', () => {
  it('records a correct answer with points and feedback "correct"', () => {
    const s0 = started();
    const s = roundReducer(s0, { type: 'ANSWER', code: answerOf(s0), now: T0 + 2000 });
    const r = s.questions[0]?.result;
    expect(r).toMatchObject({ picked: answerOf(s0), correct: true, feedback: 'correct', elapsedMs: 2000 });
    expect(r?.points).toBeGreaterThanOrEqual(BASE_POINTS);
    expect(s.score).toBe(r?.points);
    expect(s.correctCount).toBe(1);
  });

  it('records a wrong answer with 0 points', () => {
    const s0 = started();
    const s = roundReducer(s0, { type: 'ANSWER', code: wrongOf(s0), now: T0 + 2000 });
    expect(s.questions[0]?.result).toMatchObject({ correct: false, points: 0 });
    expect(s.score).toBe(0);
  });

  it('accepts only the first answer per question (G6, FR-011)', () => {
    const s0 = started();
    const s1 = roundReducer(s0, { type: 'ANSWER', code: wrongOf(s0), now: T0 + 1000 });
    const s2 = roundReducer(s1, { type: 'ANSWER', code: answerOf(s0), now: T0 + 1100 });
    expect(s2).toBe(s1);
  });

  it('ignores answers that are not one of the choices', () => {
    const s0 = started();
    expect(roundReducer(s0, { type: 'ANSWER', code: 'ZZ', now: T0 + 1 })).toBe(s0);
  });

  it('ignores answers before START', () => {
    const s0 = newRound();
    expect(roundReducer(s0, { type: 'ANSWER', code: answerOf(s0), now: T0 })).toBe(s0);
  });

  it('accepts an answer with time remaining (G7)', () => {
    const s0 = started();
    const s = roundReducer(s0, { type: 'ANSWER', code: answerOf(s0), now: T0 + QUESTION_TIME_MS - 1 });
    expect(s.questions[0]?.result?.correct).toBe(true);
  });

  it('treats an answer at or after time-up as a timeout (G7)', () => {
    const s0 = started();
    const s = roundReducer(s0, { type: 'ANSWER', code: answerOf(s0), now: T0 + QUESTION_TIME_MS });
    expect(s.questions[0]?.result).toMatchObject({ picked: null, correct: false, points: 0, feedback: 'timeout' });
  });
});

describe('roundReducer — timer (FR-010)', () => {
  it('TICK before time-up changes nothing', () => {
    const s0 = started();
    expect(roundReducer(s0, { type: 'TICK', now: T0 + QUESTION_TIME_MS - 1 })).toBe(s0);
  });

  it('TICK at time-up records a timeout', () => {
    const s = roundReducer(started(), { type: 'TICK', now: T0 + QUESTION_TIME_MS });
    expect(s.phase).toBe('feedback');
    expect(s.questions[0]?.result).toMatchObject({
      picked: null,
      correct: false,
      points: 0,
      feedback: 'timeout',
      elapsedMs: QUESTION_TIME_MS,
    });
  });
});

describe('roundReducer — feedback & auto-advance (FR-019, G12)', () => {
  const answered = () => {
    const s0 = started();
    return roundReducer(s0, { type: 'ANSWER', code: answerOf(s0), now: T0 + 1000 });
  };

  it('stays on feedback before 3 s', () => {
    const s = answered();
    expect(roundReducer(s, { type: 'TICK', now: T0 + 1000 + FEEDBACK_MS - 1 })).toBe(s);
  });

  it('auto-advances after 3 s and starts the next timer then', () => {
    const now = T0 + 1000 + FEEDBACK_MS;
    const s = roundReducer(answered(), { type: 'TICK', now });
    expect(s.phase).toBe('question');
    expect(s.current).toBe(1);
    expect(s.phaseStartedAt).toBe(now);
  });

  it('ADVANCE moves on immediately', () => {
    const s = roundReducer(answered(), { type: 'ADVANCE', now: T0 + 1200 });
    expect(s.current).toBe(1);
    expect(s.phase).toBe('question');
  });

  it('ADVANCE is ignored during a question', () => {
    const s0 = started();
    expect(roundReducer(s0, { type: 'ADVANCE', now: T0 + 1 })).toBe(s0);
  });
});

describe('roundReducer — pause/resume (G11)', () => {
  it('excludes paused time from the question timer', () => {
    const s = run(started(), [
      { type: 'PAUSE', now: T0 + 5000 },
      { type: 'TICK', now: T0 + 60_000 },
      { type: 'RESUME', now: T0 + 65_000 },
      { type: 'TICK', now: T0 + 65_000 + 14_999 },
    ]);
    expect(s.phase).toBe('question');
    const timedOut = roundReducer(s, { type: 'TICK', now: T0 + 65_000 + 15_000 });
    expect(timedOut.phase).toBe('feedback');
    expect(timedOut.questions[0]?.result?.elapsedMs).toBe(QUESTION_TIME_MS);
  });

  it('ignores answers while paused', () => {
    const s0 = started();
    const paused = roundReducer(s0, { type: 'PAUSE', now: T0 + 1 });
    expect(roundReducer(paused, { type: 'ANSWER', code: answerOf(s0), now: T0 + 2 })).toBe(paused);
  });

  it('excludes paused time from the feedback delay', () => {
    const s0 = started();
    const s = run(s0, [
      { type: 'ANSWER', code: answerOf(s0), now: T0 + 1000 },
      { type: 'PAUSE', now: T0 + 2000 },
      { type: 'RESUME', now: T0 + 30_000 },
      { type: 'TICK', now: T0 + 31_999 },
    ]);
    expect(s.phase).toBe('feedback');
    expect(roundReducer(s, { type: 'TICK', now: T0 + 32_000 }).phase).toBe('question');
  });

  it('PAUSE is idempotent and RESUME without PAUSE is ignored', () => {
    const p = roundReducer(started(), { type: 'PAUSE', now: T0 + 1 });
    expect(roundReducer(p, { type: 'PAUSE', now: T0 + 9 })).toBe(p);
    const s0 = started();
    expect(roundReducer(s0, { type: 'RESUME', now: T0 + 9 })).toBe(s0);
  });

  it('records elapsed time without paused time', () => {
    const s0 = started();
    const s = run(s0, [
      { type: 'PAUSE', now: T0 + 1000 },
      { type: 'RESUME', now: T0 + 9000 },
      { type: 'ANSWER', code: answerOf(s0), now: T0 + 10_000 },
    ]);
    expect(s.questions[0]?.result?.elapsedMs).toBe(2000);
  });
});

describe('determinism (G14)', () => {
  it('same seed + same events ⇒ identical state', () => {
    const play = () => {
      let s = started({}, 77);
      for (let i = 0; i < 10; i++) {
        const code = i % 3 === 0 ? wrongOf(s) : answerOf(s);
        s = run(s, [
          { type: 'ANSWER', code, now: T0 + i * 10_000 + 1234 },
          { type: 'ADVANCE', now: T0 + i * 10_000 + 2000 },
        ]);
      }
      return s;
    };
    expect(play()).toEqual(play());
  });
});
