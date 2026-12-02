# Design — Flag Rumble

A locked design system for Flag Rumble (web and mobile). Every screen redesign reads this file
before emitting code. Do not regenerate per screen — extend or amend this file when the system
needs to grow. The constitution (`.specify/memory/constitution.md`) still wins on safety,
accessibility and offline rules; this file covers the look.

Players are kids aged about 6–10. Tone: playful and warm, never babyish. Everything a child does
gets a visible, friendly response, and nothing ever looks like a "fail" state.

## Genre
playful (Hallmark catalog theme: **Hum**)

## Macrostructure family
- Start screen: **Split** — headline + setup card on one side, a tilted stack of real flag cards
  and the mascot on the other (stacks above on phones). Never a centred hero stack.
- Play screen: **Workbench** — the flag is the stage; timer overlaps the stage corner (the one
  off-grid moment); answers below; feedback card below the answers.
- Summary screen: **Stat-Led** — the child's real score is the giant figure, always paired with
  words ("You got 7 out of 10!"); "Flags to learn" as tilted flag cards.

## Theme

Light only (no dark mode). Cream paper, never pure white; ink, never pure black.

| Token | OKLCH (web) | Hex (mobile) | Job |
|---|---|---|---|
| `--color-paper` | oklch(97% 0.012 95) | #f7f5ec | page ground |
| `--color-paper-2` | oklch(94% 0.016 95) | #eeebdf | bands, inputs |
| `--color-paper-3` | oklch(91% 0.020 95) | #e5e1d3 | hover |
| `--color-surface` | oklch(99.5% 0.004 95) | #fefdfa | cards, answer buttons |
| `--color-ink` | oklch(20% 0.012 250) | #12171b | text |
| `--color-ink-2` | oklch(42% 0.015 250) | #474e55 | muted text (AA on paper) |
| `--color-rule` | oklch(84% 0.022 95) | #cfcbbb | borders, button edges |
| `--color-pear` | oklch(86% 0.18 95) | #f6ce00 | primary action, mascot, the stage |
| `--color-pear-deep` | oklch(72% 0.15 85) | #cf9b00 | push-button edge |
| `--color-pear-tint` | oklch(95% 0.06 95) | #fbefc2 | stage band |
| `--color-cyan` | oklch(66% 0.18 235) | #009fef | selection, "learn" |
| `--color-cyan-ink` | oklch(44% 0.13 240) | #005892 | cyan text (AA) |
| `--color-cyan-tint` | oklch(94% 0.035 235) | #d6f0ff | reveal / learn surfaces |
| `--color-coral` | oklch(68% 0.24 18) | #ff3a5d | ONE high-energy moment: streak cheers, star bursts |
| `--color-coral-ink` | oklch(50% 0.19 22) | #b7162d | coral text (AA) |
| `--color-mint` | oklch(80% 0.16 150) | #66da85 | correct answer |
| `--color-mint-ink` | oklch(46% 0.12 150) | #0f6a31 | correct text (AA) |
| `--color-mint-tint` | oklch(94% 0.05 150) | #d5f5da | correct surfaces |
| `--color-focus` | oklch(50% 0.17 250) | #0064be | focus ring (≥3:1) |

Accent rules: each accent owns one job (pear = do it, cyan = learn it / selected, mint = right,
coral = celebrate). No gradients between accents. A wrong pick is never red — it gets a dashed
neutral outline, and the correct answer is shown in mint with a ✓ and the word "Answer".

## Typography
- Display + body: **Plus Jakarta Sans** (400 / 500 / 700 / 800), self-hosted (web: `next/font`,
  mobile: `@expo-google-fonts/plus-jakarta-sans`). Never loaded from a third-party server at run
  time (constitution V).
- No mono, no serif. Numbers use `tabular-nums`.
- Display tracking `-0.025em`, weight 800; headings never italic.
- Scale: `--text-sm` 1rem · `--text-md` 1.25rem (body, 20px min) · `--text-lg` 1.5rem ·
  `--text-xl` 2rem · `--text-display` clamp(2.5rem, 6vw + 1rem, 4.25rem) ·
  `--text-figure` clamp(4rem, 12vw, 7rem).

## Spacing
4-point named scale (`--space-3xs` … `--space-3xl`). Shell width `--shell: 1080px`, gutter
`--gutter: clamp(16px, 4vw, 40px)`. Pages use tokens, never raw values.

## Shape and physics ("chunky toy")
- Radii: cards 28px, answer buttons 22px, inputs 16px, pills 999px. No square corners.
- **Push button** (one per screen moment): pear face, solid 5px `--color-pear-deep` edge +
  soft ground shadow; lifts 2px on hover, presses DOWN 4px on `:active`. No scale, no wobble.
- **Answer / choice buttons**: surface face with a solid `--color-rule` edge (4px) that presses
  down the same way. Selected choices get a cyan 4px border + ✓ (never colour alone).
- Cards: borderless tinted blocks with a hard 6px edge-shadow in the band's deep tone.

## Motion
- Easings: `--ease-out` cubic-bezier(0.16, 1, 0.3, 1) · `--ease-snap` cubic-bezier(0.22, 1, 0.36, 1)
  · `--ease-press` cubic-bezier(0.2, 0.7, 0.3, 1) · `--ease-spring` cubic-bezier(0.34, 1.56, 0.64, 1)
  (spring only on the mascot cheer and the celebration card).
- Durations: press 70ms, hover 140ms, reveal 320ms, score count-up 1200ms.
- Reduced motion: no waving, no count-up (final value), no star bursts, opacity-only reveals.
- Flashing is forbidden; nothing blinks faster than once a second.

## Character moment
One **mascot flag** per screen, drawn in CSS / react-native-svg (pole + pear cloth with a cyan
star). It waves gently at rest (4s loop), cheers (fast wave + coral star burst) on a correct
answer or milestone. Never reacts to a wrong answer with anything sad — it just keeps waving.

## Microinteractions stance
- Silent success, no toasts. The press is the feedback.
- Feedback card slides up 12px + fades in (320ms).
- Streak milestones: coral celebration card + star burst, once per milestone.
- Score on Summary counts up from 0 to the real score (honest number only).

## CTA voice
- Primary: push button, sentence case, a verb with "!" ("Play!", "Next →").
- Secondary: surface button with rule edge ("Change game", "Stop").

## Top bar and footer
- Top bar (N9 edge-aligned): small mascot-free wordmark left, Sound switch right. Nothing between.
- Footer (Ft2 single line, Start only): "No ads. No chat. Just flags." + flag credit.

## Per-screen allowances
- Start may show a decorative stack of real bundled flags (aria-hidden) — no stock art.
- Play and Summary: no decoration beyond the mascot.
- Copy always comes from `libs/kid-copy`.

## What screens MUST share
Wordmark, palette and accent jobs, Plus Jakarta Sans, push-button + chunky-edge physics,
radii, the mascot, focus ring, and the "never red for wrong" rule.

## What screens MAY differ on
Macrostructure within the family above; which accent band carries the screen
(Start = paper, Play = pear stage, Summary = paper with mint/cyan cards).

## Exports

### tokens.css (web: `apps/web/src/styles/tokens.css`)
See that file — it is the canonical source; it mirrors the table above.

### React Native (mobile: `apps/mobile/src/theme/tokens.ts`)
Hex values from the table above; same names in camelCase.
