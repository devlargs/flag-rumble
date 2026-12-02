import { allStrings, feedbackLine, format, messages, streakLine } from '../index';

const BANNED = ['wrong', 'fail', 'failed', 'bad', 'lose', 'lost', 'loser', 'oops', 'incorrect'];
const hasWord = (text: string, word: string) => new RegExp(`\\b${word}\\b`, 'i').test(text);
const gentleFamilies = [
  'feedback.miss',
  'feedback.timeout',
  'summary',
  // SC-009: battle lines a player sees when they don't win
  'battle.result.encourage',
  'battle.result.friendLeft',
  'battle.reveal',
  'battle.away',
  'battle.cancelled',
  // Issue #6: the crash fallback never blames the player
  'error',
];

const wordCount = (s: string) =>
  s.replace(/\{\w+\}/g, 'X').split(/\s+/).filter((w) => /\p{L}|\d|X/u.test(w)).length;

describe('kid-copy tone rules (FR-017, FR-018, SC-006)', () => {
  it('has a non-empty family for every feedback kind and milestone', () => {
    for (const kind of ['correct', 'miss', 'timeout'] as const) {
      expect(messages.feedback[kind].length).toBeGreaterThan(0);
    }
    for (const m of [3, 5, 10] as const) expect(streakLine(m).length).toBeGreaterThan(0);
  });

  it.each(allStrings().filter(([path]) => gentleFamilies.some((f) => path.startsWith(f))))(
    '%s never uses shaming words',
    (_path, text) => {
      for (const word of BANNED) expect(hasWord(text, word), `"${text}" contains "${word}"`).toBe(false);
    },
  );

  it.each(
    allStrings().filter(
      ([p]) =>
        p.startsWith('feedback') ||
        p.startsWith('streak') ||
        ['battle.reveal', 'battle.answered', 'battle.away', 'battle.result.encourage', 'battle.countdown', 'error'].some((f) => p.startsWith(f)),
    ),
  )(
    '%s is at most 8 words',
    (_path, text) => {
      expect(wordCount(text)).toBeLessThanOrEqual(8);
    },
  );

  it('has a full crash-fallback family (issue #6)', () => {
    for (const key of ['title', 'body', 'battleBody', 'retry', 'home'] as const) {
      expect(messages.error[key].length).toBeGreaterThan(0);
    }
  });

  it('every miss/timeout line names the correct country', () => {
    for (const t of [...messages.feedback.miss, ...messages.feedback.timeout]) {
      expect(t).toContain('{country}');
    }
  });
});

it('banned-word check matches whole words only', () => {
  expect(hasWord('You lose', 'lose')).toBe(true);
  expect(hasWord('So close!', 'lose')).toBe(false);
});

describe('format / feedbackLine', () => {
  it('fills placeholders and leaves unknown ones', () => {
    expect(format('Question {n} of {total}', { n: 3, total: 10 })).toBe('Question 3 of 10');
    expect(format('{x}', {})).toBe('{x}');
  });

  it('is deterministic per seed and always names the country', () => {
    for (let seed = 0; seed < 50; seed++) {
      const a = feedbackLine('miss', 'Peru', seed);
      expect(a).toBe(feedbackLine('miss', 'Peru', seed));
      expect(a).toContain('Peru');
    }
  });

  it('uses more than one variant across seeds', () => {
    const lines = new Set(Array.from({ length: 50 }, (_, s) => feedbackLine('correct', 'Peru', s)));
    expect(lines.size).toBeGreaterThan(1);
  });
});
