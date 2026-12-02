# Quickstart & Validation: Solo Flag Quiz Mode

How to prove the feature works end to end. Contracts: [game-core-api](./contracts/game-core-api.md),
[flag-data-schema](./contracts/flag-data-schema.md), [ui-screens](./contracts/ui-screens.md).

## Prerequisites

- Node 24 LTS, pnpm (version from `packageManager`), Git.
- For mobile: Xcode (iOS Simulator) and/or Android Studio emulator; Expo Go or a dev build.
- Optional: Maestro CLI for the mobile end-to-end flow.

## Setup

```bash
pnpm install
pnpm nx graph        # confirm apps/web, apps/mobile depend on libs; libs never depend on apps
```

## 1. Shared logic (required gate)

```bash
pnpm nx run-many -t lint typecheck test -p game-core flag-data kid-copy
```

Expected: all pass, including guarantees G1–G16 (game-core), dataset checks 1–6 (flag-data) and
the banned-words test (kid-copy). Coverage for `game-core` ≥ 90% lines/branches.

## 2. Boundaries

```bash
pnpm nx lint game-core
```

Expected: fails if `game-core` imports `react`, `react-native`, `next`, `expo*`, DOM globals or
any app project (Nx `enforce-module-boundaries` + `no-restricted-imports`).

## 3. Web

```bash
pnpm nx dev web                 # http://localhost:3000
pnpm nx e2e web-e2e             # Playwright
```

Manual check:
1. Enter nickname "Mia", keep World / Easy, press Play → first flag in < 30 s from page open (SC-001).
2. Answer quickly and correctly → ✓ + "+1xx" points; wait → auto-advance after 3 s.
3. Answer wrong → gentle message naming the correct country; no red X / shake.
4. Let one question time out → same gentle message, 0 points.
5. Get 3 right in a row → streak celebration.
6. Finish → summary shows score, "X out of 10", and exactly the missed flags.
7. Reload → nickname "Mia" is prefilled; settings kept.

Playwright suite covers: full round, timeout, Relaxed (no timer shown), Europe/Hard pool check,
tab-hidden pause, axe scan, and **offline**: load once, `context.setOffline(true)`, play a full
round with all flags rendering (SC-007).

## 4. Mobile

```bash
pnpm nx start mobile            # press i / a for simulator
pnpm nx test mobile             # jest-expo + RNTL
maestro test apps/mobile/.maestro/solo-round.yaml   # optional e2e
```

Manual check: repeat steps 1–7 above in airplane mode; background the app mid-question for 10 s
and return → timer resumed with the same remaining time; enable VoiceOver/TalkBack → flag
announced as "Flag, question N of 10", feedback announced before auto-advance; enable Reduce
Motion → celebrations are static.

## 5. Tone review (SC-006)

```bash
pnpm nx run kid-copy:print      # dumps all player-facing strings
```

A parent and child review every `encourage.*`, `timeout.*` and `summary.*` line; any line judged
mean or sad is rewritten before release.

## Done when

- Steps 1–4 pass on web and at least one mobile platform.
- `CHANGELOG.md` has an entry under `## [Unreleased]` for this feature.
