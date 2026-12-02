/**
 * Design tokens — constitution VI: big tap targets, readable text, AA contrast,
 * never color alone. Values mirror apps/web/src/styles/tokens.css.
 */
export const sizes = {
  tapMin: 48,
  answerMinHeight: 64,
  gap: 16,
  radius: 18,
  fontBody: 20,
  fontLarge: 28,
  fontTitle: 36,
} as const;

export const colors = {
  bg: '#fff8ec',
  surface: '#ffffff',
  text: '#1f2a44',
  muted: '#4a5578',
  primary: '#1d4ed8',
  primaryText: '#ffffff',
  correct: '#15803d',
  correctBg: '#dcfce7',
  reveal: '#b45309',
  revealBg: '#fef3c7',
  border: '#c7cfe2',
  celebrate: '#7c3aed',
} as const;
