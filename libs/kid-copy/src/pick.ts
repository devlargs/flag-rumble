import { messages } from './messages.en';

/** Mirrors `FeedbackKind` in game-core (kept independent so copy and rules stay separate). */
export type FeedbackKind = keyof typeof messages.feedback;
export type StreakMilestone = keyof typeof messages.streak;

type Params = Readonly<Record<string, string | number>>;

/** Fill `{placeholders}` in a template. Unknown placeholders are left as-is. */
export function format(template: string, params: Params = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match,
  );
}

/** Small integer hash so the same seed always picks the same variant. */
function variantIndex(seed: number, count: number): number {
  let h = seed | 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h ^= h >>> 16;
  return (h >>> 0) % count;
}

/** Feedback after an answer, e.g. "Nice try! This is Peru." Same seed → same line. */
export function feedbackLine(kind: FeedbackKind, country: string, seed: number): string {
  const variants = messages.feedback[kind];
  return format(variants[variantIndex(seed, variants.length)] ?? variants[0], { country });
}

export function streakLine(milestone: StreakMilestone): string {
  return messages.streak[milestone];
}

/** All strings, flattened as `path → text` (used by tests and the tone review). */
export function allStrings(): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const walk = (node: unknown, path: string) => {
    if (typeof node === 'string') out.push([path, node]);
    else if (node && typeof node === 'object')
      for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k);
  };
  walk(messages, '');
  return out;
}
