import type { CountryCode } from '@flag-rumble/flag-data';
import type { Battle, BattleOutcome, SeatRole } from './types';

/** Higher score wins; then more correct answers; otherwise a tie (FR-024). */
export function decideOutcome(
  scores: Readonly<Record<SeatRole, number>>,
  correct: Readonly<Record<SeatRole, number>>,
): BattleOutcome {
  if (scores.host !== scores.guest) return { winner: scores.host > scores.guest ? 'host' : 'guest' };
  if (correct.host !== correct.guest) return { winner: correct.host > correct.guest ? 'host' : 'guest' };
  return { tie: true };
}

/** Totals over questions that have been closed (revealed). Open questions never count. */
export function battleTotals(battle: Battle): {
  scores: Record<SeatRole, number>;
  correct: Record<SeatRole, number>;
  missed: Record<SeatRole, CountryCode[]>;
} {
  const scores = { host: 0, guest: 0 };
  const correct = { host: 0, guest: 0 };
  const missed: Record<SeatRole, CountryCode[]> = { host: [], guest: [] };
  for (const q of battle.questions) {
    if (q.closedAt === null) continue;
    for (const role of ['host', 'guest'] as const) {
      const a = q.answers[role];
      scores[role] += a?.points ?? 0;
      if (a?.correct) correct[role] += 1;
      else missed[role].push(q.answer);
    }
  }
  return { scores, correct, missed };
}
