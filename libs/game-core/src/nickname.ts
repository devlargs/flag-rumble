import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
} from 'obscenity';
import { NICKNAME_MAX_LENGTH } from './constants';

export type NicknameError = 'empty' | 'tooLong' | 'badChars' | 'notAllowed';
export type NicknameResult =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly reason: NicknameError };

const matcher = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
});

/** Letters in any script (Zoë, José), combining marks, digits, space, hyphen, underscore. */
const ALLOWED = /^[\p{L}\p{M}\p{Nd} _-]+$/u;

type SegmenterLike = new (
  locale?: string,
  options?: { granularity: 'grapheme' },
) => { segment(input: string): Iterable<unknown> };

/** Length in user-perceived characters (grapheme clusters) where supported. */
function visibleLength(value: string): number {
  const Segmenter = (Intl as unknown as { Segmenter?: SegmenterLike }).Segmenter;
  if (Segmenter) {
    return Array.from(new Segmenter(undefined, { granularity: 'grapheme' }).segment(value)).length;
  }
  return Array.from(value).length;
}

export function normalizeNickname(raw: string): string {
  return raw.normalize('NFC').trim().replace(/\s+/g, ' ');
}

/** FR-002: 1–12 characters, safe characters only, no inappropriate words. */
export function validateNickname(raw: string): NicknameResult {
  const value = normalizeNickname(raw);
  if (value.length === 0) return { ok: false, reason: 'empty' };
  if (!ALLOWED.test(value)) return { ok: false, reason: 'badChars' };
  if (visibleLength(value) > NICKNAME_MAX_LENGTH) return { ok: false, reason: 'tooLong' };
  if (matcher.hasMatch(value)) return { ok: false, reason: 'notAllowed' };
  return { ok: true, value };
}
