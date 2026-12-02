import { COUNTRIES } from '@flag-rumble/flag-data';
import { DEFAULT_SETTINGS } from '../constants';
import { createRound, roundReducer } from '../round/reducer';
import type { RoundEvent, RoundSettings, RoundState } from '../round/types';

export const T0 = 1_000_000;

export function newRound(settings: Partial<RoundSettings> = {}, seed = 1): RoundState {
  return createRound({
    nickname: 'Mia',
    settings: { ...DEFAULT_SETTINGS, ...settings },
    countries: COUNTRIES,
    seed,
  });
}

export function started(settings: Partial<RoundSettings> = {}, seed = 1): RoundState {
  return roundReducer(newRound(settings, seed), { type: 'START', now: T0 });
}

export function run(state: RoundState, events: RoundEvent[]): RoundState {
  return events.reduce(roundReducer, state);
}

export function answerOf(state: RoundState): string {
  const q = state.questions[state.current];
  if (!q) throw new Error('no current question');
  return q.answer;
}

export function wrongOf(state: RoundState): string {
  const q = state.questions[state.current];
  if (!q) throw new Error('no current question');
  const wrong = q.choices.find((c) => c !== q.answer);
  if (!wrong) throw new Error('no wrong choice');
  return wrong;
}
