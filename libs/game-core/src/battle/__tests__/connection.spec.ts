import { FORFEIT_AFTER_MS } from '../constants';
import { nextDeadline } from '../selectors';
import { toSnapshot } from '../snapshot';
import { answerEvent, apply, atFirstQuestion, T0 } from './helpers';

describe('B13 forfeit', () => {
  it('a seat away for more than 30 s forfeits; the other wins', () => {
    const room = apply(atFirstQuestion(), { type: 'HEARTBEAT', role: 'host', now: T0 + 25_000 });
    const due = nextDeadline(room)!;
    expect(due).toBeLessThanOrEqual(T0 + FORFEIT_AFTER_MS + 1);
    const later = apply(room, { type: 'TICK', now: T0 + FORFEIT_AFTER_MS + 1 });
    expect(later.status).toBe('finished');
    expect(later.battle!.result).toMatchObject({ reason: 'forfeit', outcome: { winner: 'host' } });
    expect(later.seats.guest!.forfeited).toBe(true);
  });

  it('LEAVE during play forfeits at once and closes the room', () => {
    const r0 = atFirstQuestion();
    const r1 = apply(r0, answerEvent(r0, 'host', true, 1_000));
    const left = apply(r1, { type: 'LEAVE', role: 'host', now: T0 + 6_000 });
    expect(left.status).toBe('closed');
    expect(left.closedReason).toBe('left');
    expect(left.battle!.result).toMatchObject({ reason: 'forfeit', outcome: { winner: 'guest' } });
    // the unfinished question is not revealed
    expect(toSnapshot(left, T0 + 6_000).battle!.question).toBeNull();
  });
});

describe('B18 cancel', () => {
  it('both away for more than 30 s → cancelled with no winner, checked before forfeit', () => {
    const room = atFirstQuestion();
    const swept = apply(room, { type: 'SWEEP', now: T0 + FORFEIT_AFTER_MS + 5_000 });
    expect(swept.status).toBe('closed');
    expect(swept.closedReason).toBe('cancelled');
    expect(swept.battle!.result).toMatchObject({ reason: 'cancelled', outcome: null });
  });
});
