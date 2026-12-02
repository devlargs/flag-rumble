import { type Country, type CountryCode } from '@flag-rumble/flag-data';
import { QUESTIONS_PER_ROUND } from './constants';
import { shuffle, type Rng } from './rng';
import type { Choices, Question } from './round/types';

export interface GenerateOptions {
  /** Easy: never offer a look-alike flag as a wrong choice. */
  readonly avoidLookAlikes: boolean;
  readonly count?: number;
}

/**
 * Builds a round's questions (FR-005–FR-008): unique answers from the pool, each with
 * 3 distinct wrong choices from the same pool and the answer at a uniformly random position.
 */
export function generateQuestions(
  pool: readonly Country[],
  rng: Rng,
  { avoidLookAlikes, count = QUESTIONS_PER_ROUND }: GenerateOptions,
): Question[] {
  if (pool.length < 4) throw new Error(`Pool too small for 4 choices: ${pool.length}`);
  const answers = shuffle(pool, rng).slice(0, Math.min(count, pool.length));

  return answers.map((answer, index) => {
    const others = pool.filter((c) => c.code !== answer.code);
    const alikes = new Set<CountryCode>(avoidLookAlikes ? (answer.lookAlikes ?? []) : []);
    const preferred = others.filter((c) => !alikes.has(c.code));
    const candidates = preferred.length >= 3 ? preferred : others;
    const wrong = shuffle(candidates, rng).slice(0, 3);
    const choices = shuffle([answer, ...wrong], rng).map((c) => c.code) as unknown as Choices;
    return { index, answer: answer.code, choices, result: null };
  });
}
