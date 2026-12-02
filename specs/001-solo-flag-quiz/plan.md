# Implementation Plan: Solo Flag Quiz Mode

**Branch**: `feature/001-solo-flag-quiz` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-solo-flag-quiz/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Deliver the first playable mode of Flag Rumble: a 10-question solo flag quiz on web and mobile,
fully offline, with speed scoring, streak celebrations, region/difficulty/Relaxed settings and an
end-of-round "flags to learn" summary. Because the repository is empty, this feature also
bootstraps the Nx workspace. All rules live in a pure, deterministic `game-core` reducer (time and
randomness injected), country data and bundled flag SVGs live in `flag-data`, and every
player-facing string lives in `kid-copy`. The Next.js and Expo apps are thin renderers that
dispatch events and persist a single local profile. No backend is used.

## Technical Context

**Language/Version**: TypeScript 5.x, `strict: true` everywhere; Node 24 LTS for tooling

**Primary Dependencies**: Nx (`@nx/next`, `@nx/expo`, `@nx/js`, `@nx/vite`, `@nx/playwright`,
`@nx/eslint`); Next.js (App Router) + Serwist; Expo SDK (current) + Expo Router,
react-native-svg, react-native-reanimated, expo-audio, expo-haptics, AsyncStorage; `obscenity`
(nickname filter, in game-core); flag SVGs from flag-icons (MIT, vendored)

**Storage**: Device only — `localStorage` (web) / AsyncStorage (mobile) for one versioned
profile `{ nickname, settings }`. No server storage.

**Testing**: Vitest + fast-check (shared libs), Vitest + React Testing Library and Playwright
with axe + offline mode (web), jest-expo + React Native Testing Library and Maestro (mobile)

**Target Platform**: Modern evergreen browsers (desktop + tablet + phone, installable PWA);
iOS 16+ and Android 8+ via Expo

**Project Type**: Nx monorepo — web app + mobile app + 3 shared libraries

**Performance Goals**: 60 fps feedback/celebration animations on mid-range devices; flag and
choices visible ≤ 100 ms after advancing; first flag ≤ 30 s from launch for a first-time player
(SC-001)

**Constraints**: Fully offline for solo play; no network requests, ads or trackers; flag assets
bundled (~1–2 MB total); tap targets ≥ 48 pt (answers ≥ 64 pt); WCAG 2.1 AA; reduced-motion and
mute respected

**Scale/Scope**: 195 countries, 6 regions × 2 difficulties × timed/relaxed; 3 screens per app;
single local player profile

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | How this plan complies | Pre | Post |
|---|-----------|------------------------|-----|------|
| I | Nx monorepo, strict TS | Workspace bootstrapped with Nx; `strict` in `tsconfig.base.json`; module-boundary tags enforced in lint. | ✅ | ✅ |
| II | Shared game core | Pools, question gen, timer math, scoring, streaks, auto-advance, nickname rules all in `game-core` reducer; apps only render + dispatch. Copy in `kid-copy`, data in `flag-data`. Lint forbids platform imports in libs. | ✅ | ✅ |
| III | Kid-first safety (NON-NEGOTIABLE) | Nickname only, profanity-filtered, stored on device only; no ads/trackers/network; no communication features. | ✅ | ✅ |
| IV | Supabase backend | Not needed for solo (no data leaves device). Reducer is serializable so it can run server-side later for multiplayer authority. | ✅ N/A | ✅ N/A |
| V | Offline solo play | Flags vendored as SVG and bundled; web precached via Serwist; Playwright offline test; mobile airplane-mode check. | ✅ | ✅ |
| VI | Accessible for young kids | 64 pt answers, icon + words + color feedback, ring + number timer, screen-reader labels/announcements, reduced motion, axe gate. | ✅ | ✅ |
| VII | Tested game logic (NON-NEGOTIABLE) | Guarantees G1–G16 unit/property-tested with seeded RNG and injected time; dataset invariant tests; CI gate. | ✅ | ✅ |
| VIII | Git discipline | Branch `feature/001-solo-flag-quiz`; Conventional Commits (`feat(game-core): …`); `CHANGELOG.md` created with `## [Unreleased]` and updated each commit. | ✅ | ✅ |

**Result**: PASS — no violations; Complexity Tracking not required.

## Project Structure

### Documentation (this feature)

```text
specs/001-solo-flag-quiz/
├── plan.md              # This file
├── research.md          # Phase 0 decisions R1–R15
├── data-model.md        # Entities, pools, round state machine
├── quickstart.md        # Validation guide
├── contracts/
│   ├── game-core-api.md     # Public TS API + guarantees G1–G16
│   ├── flag-data-schema.md  # Dataset schema, assets, validation
│   └── ui-screens.md        # Screens, copy rules, a11y acceptance
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
apps/
├── web/                         # Next.js (App Router), PWA via Serwist
│   ├── src/app/                 # page.tsx → SoloApp (Start/Play/Summary screens by round phase)
│   ├── src/features/solo/       # useRound hook (ticker, visibility→PAUSE/RESUME), screens, components
│   ├── src/platform/            # localStorage ProfileStore, crypto seed
│   └── public/flags/            # copied from libs/flag-data/assets at build
├── web-e2e/                     # Playwright: full round, offline, axe, pause
└── mobile/                      # Expo + Expo Router
    ├── app/                     # index.tsx (Start), play.tsx, summary.tsx
    ├── src/features/solo/       # useRound hook (AppState→PAUSE/RESUME), screens, components
    ├── src/platform/            # AsyncStorage ProfileStore, expo-crypto seed, flagAssets.ts
    └── .maestro/solo-round.yaml

libs/
├── game-core/src/
│   ├── constants.ts  rng.ts  pool.ts  questions.ts  scoring.ts
│   ├── round/        # types.ts, reducer.ts, selectors.ts
│   ├── nickname.ts   profile.ts   index.ts
│   └── __tests__/    # unit + fast-check property tests (G1–G16)
├── flag-data/
│   ├── src/data/countries.json  src/index.ts  src/__tests__/
│   └── assets/flags/*.svg  LICENSES.md
└── kid-copy/src/
    ├── messages.en.ts  pick.ts  index.ts  __tests__/   # banned-words + coverage of every MessageId

CHANGELOG.md  nx.json  tsconfig.base.json  package.json  pnpm-workspace.yaml  .npmrc  .nvmrc
```

**Structure Decision**: Nx integrated monorepo with `apps/` (web, web-e2e, mobile) and `libs/`
(game-core, flag-data, kid-copy). Tags `scope:shared|web|mobile` and `type:app|core|data|copy`
with `enforce-module-boundaries`: `type:core` → may depend on `type:data` (types) only;
`type:data`/`type:copy` → no deps; `type:app` → any shared lib. A shared UI library is
deliberately deferred (see research R14).

## Complexity Tracking

No constitution violations to justify.

| Note | Why | Simpler alternative considered |
|------|-----|--------------------------------|
| Screen-reader delay on auto-advance | FR-019's 3 s would cut off spoken feedback for screen-reader users (FR-027/VI). Delay starts after the announcement ends. | Fixed 3 s always — rejected as inaccessible. |
| `kid-copy` as a separate lib | Tone rules (FR-017, SC-006) need one reviewable, testable source for both apps. | Strings in each app — duplicates tone rules (violates II). |
