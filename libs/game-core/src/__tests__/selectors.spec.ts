import { FEEDBACK_MS, QUESTION_TIME_MS } from '../constants';
import { roundReducer } from '../round/reducer';
import { currentQuestion, feedbackRemainingMs, remainingMs } from '../round/selectors';
import { answerOf, newRound, started, T0 } from './helpers';

describe('selectors', () => {
  it('remainingMs counts down during a question and is null otherwise', () => {
    const s = started();
    expect(remainingMs(s, T0)).toBe(QUESTION_TIME_MS);
    expect(remainingMs(s, T0 + 5000)).toBe(QUESTION_TIME_MS - 5000);
    expect(remainingMs(s, T0 + 99_999)).toBe(0);
    expect(remainingMs(newRound(), T0)).toBeNull();
  });

  it('remainingMs is frozen while paused', () => {
    const p = roundReducer(started(), { type: 'PAUSE', now: T0 + 4000 });
    expect(remainingMs(p, T0 + 50_000)).toBe(QUESTION_TIME_MS - 4000);
  });

  it('feedbackRemainingMs counts down only during feedback', () => {
    const s0 = started();
    expect(feedbackRemainingMs(s0, T0)).toBeNull();
    const s = roundReducer(s0, { type: 'ANSWER', code: answerOf(s0), now: T0 + 1000 });
    expect(feedbackRemainingMs(s, T0 + 1000)).toBe(FEEDBACK_MS);
    expect(feedbackRemainingMs(s, T0 + 2000)).toBe(FEEDBACK_MS - 1000);
  });

  it('currentQuestion is the active question during question/feedback only', () => {
    expect(currentQuestion(newRound())).toBeNull();
    const s = started();
    expect(currentQuestion(s)?.index).toBe(0);
    expect(currentQuestion(roundReducer(s, { type: 'ABANDON' }))).toBeNull();
  });
});
