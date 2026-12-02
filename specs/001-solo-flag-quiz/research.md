# Research: Solo Flag Quiz Mode

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-12-02

The repository is greenfield (no workspace yet), so this research also fixes the baseline
tooling that every later feature inherits. Each item: Decision / Rationale / Alternatives.

## R1. Workspace & package manager

- **Decision**: Nx workspace (current stable major) with **pnpm** and Node **24 LTS**, versions
  pinned via `packageManager` in `package.json` and `.nvmrc`. Plugins: `@nx/next`, `@nx/expo`,
  `@nx/js`, `@nx/vite` (for Vitest), `@nx/playwright`, `@nx/eslint`.
- **Rationale**: Constitution I mandates Nx. pnpm's strict node_modules catches undeclared deps,
  which matters for keeping `game-core` free of platform imports. Expo supports pnpm (with
  `node-linker=hoisted` in `.npmrc`, which is the officially recommended setting for Expo monorepos).
- **Alternatives**: npm/yarn workspaces (weaker dependency strictness); Turborepo (not allowed
  by the constitution).

## R2. Shared library split

- **Decision**: Three libraries:
  - `libs/game-core` — pure TS rules: pools, question generation, round state machine, scoring,
    streaks, timer math, nickname validation. Zero runtime deps except the profanity matcher.
  - `libs/flag-data` — country dataset (JSON), region/rank/Easy metadata, flag SVG assets, and a
    typed loader. No logic beyond lookup.
  - `libs/kid-copy` — all player-facing strings (feedback lines, streak cheers, summary messages)
    keyed by message IDs that `game-core` emits.
  Nx tags: `scope:shared, type:core|data|copy`, `scope:web|mobile, type:app`. Lint rule: apps may
  depend on any shared lib; `game-core` may depend only on `flag-data` types; shared libs MUST NOT
  depend on apps, React, React Native, Next or Expo.
- **Rationale**: Constitution II (rules live once, platform-agnostic). Separating data lets the
  country list grow (e.g. Kosovo later) with no rule changes; separating copy lets kid-language be
  reviewed (SC-006) without touching logic and enables localization later.
- **Alternatives**: One big `shared` lib (blurs boundaries, harder to enforce "no React" rule);
  putting copy inside apps (duplicates tone rules per platform — violates II).

## R3. Round engine style

- **Decision**: A pure, serializable reducer `roundReducer(state, event) → state` plus selector
  functions; time and randomness are **inputs** (`now` timestamps on events, seeded RNG at round
  creation). No timers inside the core: apps run a ticker and dispatch `TICK { now }`.
- **Rationale**: Deterministic, trivially testable (Constitution VII), identical on web/mobile,
  and the same reducer can later be run server-side for multiplayer authority (Constitution IV).
- **Alternatives**: XState (good, but adds a dependency and learning cost for a ~8-state machine);
  class with internal `setInterval` (non-deterministic, hard to test, platform-specific).

## R4. Randomness

- **Decision**: Injected `Rng` interface with a built-in seeded implementation (mulberry32) and a
  Fisher–Yates shuffle helper. Apps seed from `crypto.getRandomValues` (web) /
  `expo-crypto` (mobile); tests use fixed seeds.
- **Rationale**: Reproducible rounds in tests; uniform shuffles for answer position (FR-006).
- **Alternatives**: `Math.random` directly (untestable).

## R5. Timer, pause & auto-advance

- **Decision**: Core stores `questionStartedAt`, `pausedAt`, and accumulated `pausedMs`; remaining
  time = `20000 − (now − startedAt − pausedMs)`. Same mechanism for the 3 s feedback auto-advance
  (`feedbackShownAt`). Apps dispatch `PAUSE/RESUME` on visibility change (web:
  `document.visibilitychange`; mobile: `AppState`). Ticker at ~100 ms; display rounds up to
  whole seconds.
- **Rationale**: Wall-clock-based math is immune to throttled timers in background tabs; meets
  FR-009/FR-019 and pause edge cases. Answer is accepted if `remaining > 0` at the event's `now`.
- **Alternatives**: Decrementing counters per tick (drifts, breaks when throttled).

## R6. Scoring formula

- **Decision**: Timed correct: `100 + round(100 × remainingMs / 20000)` → 100…200. Relaxed
  correct: 100. Wrong/timeout: 0. Score is monotonic non-decreasing.
- **Rationale**: Matches spec default. The bonus is 1 point per 200 ms, so scores never decrease
  as time left grows and an answer ≥ 0.2 s sooner always scores more (SC-008; tests assert `>=`
  per ms and `>` across ≥ 200 ms differences; see contract G8).
- **Alternatives**: Stepped tiers (less satisfying, coarser).

## R7. Flag assets

- **Decision**: Source SVGs from the **flag-icons** project (MIT), 4:3 variants, vendored into
  `libs/flag-data/assets/flags/{iso2}.svg` with a `LICENSES.md` (Constitution: asset licensing
  recorded). Web: copied to `public/flags/` via Nx asset glob and precached. Mobile: bundled via
  `react-native-svg` + `react-native-svg-transformer`, exposed through a generated
  `flagAssets.ts` map (static `require`s so Metro bundles them).
- **Rationale**: Constitution V — bundled, never hotlinked. SVG keeps the bundle small (≈1–2 MB
  total) and crisp at large sizes.
- **Alternatives**: PNG sprites (bigger, blurry at scale); hotlinking flagcdn (forbidden).

## R8. Country dataset & regions

- **Decision**: Hand-maintained `countries.json` (195 entries: 193 UN members + VA + PS), each
  with `iso2`, kid-friendly English `name`, `region` per UN M49 (FR-025 mapping), `easy`
  boolean, unique `rank` within region, and optional `lookAlikes` (iso2 list). A Vitest data
  test validates schema, counts per region, unique ranks, ≥10 effective Easy per region, and
  that every flag asset exists.
- **Rationale**: Clarified decisions Q1 (195), Q2 (rank top-up), Q3 (UN M49). Data tests make
  editorial changes safe.
- **Alternatives**: Pull from an npm countries package at runtime (names not kid-friendly, region
  rules differ, adds dependency).

## R9. Nickname filtering

- **Decision**: `obscenity` (TS, platform-agnostic, handles leetspeak) with its English preset,
  wrapped in `validateNickname()` in `game-core`. Allowed: Unicode letters (`\p{L}`, so names like
  Zoë or José work), combining marks, digits, space, `-` and `_`; no emoji or other symbols.
  Length measured in grapheme clusters, 1–12 after trimming.
- **Rationale**: FR-002 + Constitution III; works identically on both platforms.
- **Alternatives**: Custom word list (weaker against variants); server-side check (solo is
  offline).

## R10. Local persistence

- **Decision**: `ProfileStore` interface in core (`load(): Profile | null`, `save(p)`). Web impl:
  `localStorage` (key `flagrumble.profile.v1`). Mobile impl: `@react-native-async-storage/async-storage`.
  Stored value is versioned JSON `{ v: 1, nickname, region, difficulty, relaxed }`.
- **Rationale**: Single local profile (clarification Q4); nothing leaves the device (III).
- **Alternatives**: Supabase anonymous auth for solo (unneeded network dependency; violates V's
  spirit for solo).

## R11. Web app & offline

- **Decision**: Next.js App Router. The solo quiz is fully client-side (`'use client'` screens,
  statically renderable routes). Offline via **Serwist** (`@serwist/next`) service worker
  precaching the app shell, quiz routes, and all `/flags/*.svg`. Installable PWA manifest.
- **Rationale**: FR-023 / SC-007. Serwist is the maintained successor of next-pwa.
- **Alternatives**: `output: 'export'` only (still needs a SW for offline); Workbox by hand.

## R12. Mobile app

- **Decision**: Expo (current SDK) with Expo Router; `react-native-reanimated` for celebrations
  (respecting `AccessibilityInfo.isReduceMotionEnabled`), `expo-audio` for optional sounds,
  `expo-haptics` for a light tap on correct answers.
- **Rationale**: Standard Expo stack; offline by default since assets are bundled.
- **Alternatives**: Bare React Native (more native maintenance, no benefit here).

## R13. Testing stack

- **Decision**:
  - `game-core`, `flag-data`, `kid-copy`: **Vitest** (unit + property tests with `fast-check`
    for invariants: no repeats, 4 distinct choices, same pool, score monotonicity).
  - Web: Vitest + React Testing Library for components; **Playwright** e2e including an
    offline run (`context.setOffline(true)`) and an axe accessibility scan.
  - Mobile: `jest-expo` + React Native Testing Library for screens; **Maestro** flow for a full
    round on simulator (manual/CI-optional).
- **Rationale**: Constitution VII requires shared-logic tests; property tests catch generator
  edge cases (small pools, look-alikes). Jest is required on the Expo side (jest-expo preset).
- **Alternatives**: Jest everywhere (slower for pure TS libs); Detox (heavier than Maestro).

## R14. Accessibility & kid UX

- **Decision**: Shared design tokens in each app (not a shared UI lib yet): answer buttons
  ≥ 64 pt tall, other controls ≥ 48 pt, 16 pt gaps; body text ≥ 20 pt; WCAG AA contrast; result
  shown as icon (✓ / ★ vs ↺-style "try again" icon) + words + color; timer rendered as a
  shrinking ring **plus** a number. Screen reader: flag `accessibilityLabel` = "Flag, question
  N of 10" (does not reveal the answer); feedback announced via live region /
  `AccessibilityInfo.announceForAccessibility`. Auto-advance (3 s) is extended until the
  announcement finishes when a screen reader is active.
- **Rationale**: Constitution VI and FR-016/FR-027; the screen-reader extension prevents the
  auto-advance from cutting off the spoken answer (clarification Q1 side-effect).
- **Alternatives**: Shared cross-platform UI lib (react-native-web / Tamagui) — deferred; not
  needed for one feature and adds complexity.

## R15. Supabase

- **Decision**: Not used by this feature. No network calls in solo mode.
- **Rationale**: Spec says nothing leaves the device; Supabase arrives with multiplayer.
