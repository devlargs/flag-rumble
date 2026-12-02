/**
 * Hallmark · genre: playful · theme: Hum · design-system: design.md · designed-as-app
 * Mobile mirror of apps/web/src/styles/tokens.css. React Native has no oklch(), so these are
 * the exact hex conversions listed in design.md § Theme. Change design.md first, then both.
 */
export const colors = {
  paper: '#f7f5ec',
  paper2: '#eeebdf',
  paper3: '#e5e1d3',
  surface: '#fefdfa',
  ink: '#12171b',
  ink2: '#474e55',
  rule: '#cfcbbb',
  pear: '#f6ce00',
  pearDeep: '#cf9b00',
  pearTint: '#fbefc2',
  cyan: '#009fef',
  cyanInk: '#005892',
  cyanTint: '#d6f0ff',
  coral: '#ff3a5d',
  coralInk: '#b7162d',
  coralTint: '#ffe2e2',
  mint: '#66da85',
  mintInk: '#0f6a31',
  mintTint: '#d5f5da',
  focus: '#0064be',
  shadow: '#12171b',
} as const;

/** Plus Jakarta Sans, bundled via @expo-google-fonts (no runtime downloads). */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const sizes = {
  tapMin: 48,
  answerMinHeight: 72,
  gap: 16,
  edge: 5,
  radiusCard: 28,
  radiusAnswer: 22,
  radiusInput: 16,
  radiusPill: 999,
  textXs: 14,
  textSm: 16,
  textMd: 20,
  textLg: 24,
  textXl: 30,
  textDisplay: 44,
  textFigure: 76,
} as const;

export const space = {
  s3xs: 4,
  s2xs: 8,
  xs: 12,
  sm: 16,
  md: 24,
  lg: 32,
  xl: 48,
} as const;

export const motion = {
  press: 70,
  hover: 140,
  reveal: 320,
  count: 1200,
} as const;
