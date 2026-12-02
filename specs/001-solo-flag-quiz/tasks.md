---

description: "Task list for Solo Flag Quiz Mode"
---

# Tasks: Solo Flag Quiz Mode

**Input**: Design documents from `/specs/001-solo-flag-quiz/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (game-core-api, flag-data-schema, ui-screens), quickstart.md

**Tests**: REQUIRED. Constitution Principle VII (NON-NEGOTIABLE) mandates tests for all shared
game logic; guarantees G1–G16 in `contracts/game-core-api.md` and dataset checks in
`contracts/flag-data-schema.md` each map to a test task below. Write shared-logic tests first and
confirm they fail before implementing.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested
independently.

**Git (Principle VIII)**: Work on branch `feature/001-solo-flag-quiz`. Every commit uses
Conventional Commits (e.g. `feat(game-core): add round reducer`) and adds a line under
`## [Unreleased]` in `CHANGELOG.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story the task belongs to (US1–US4)

## Path Conventions

Nx monorepo at repository root: `apps/web`, `apps/web-e2e`, `apps/mobile`, `libs/game-core`,
`libs/flag-data`, `libs/kid-copy` (see plan.md → Project Structure).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Bootstrap the empty repository into the Nx workspace described in plan.md.

- [X] T001 Create branch `feature/001-solo-flag-quiz` and add `CHANGELOG.md` at repo root with Keep a Changelog header and an empty `## [Unreleased]` section
- [X] T002 Initialize Nx workspace (integrated, pnpm, Node 24) at repo root: `package.json` (with `packageManager`), `nx.json`, `pnpm-workspace.yaml`, `.npmrc` (`node-linker=hoisted`), `.nvmrc`, `.gitignore`
- [X] T003 Create `tsconfig.base.json` with `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true` and path aliases `@flag-rumble/game-core`, `@flag-rumble/flag-data`, `@flag-rumble/kid-copy`
- [X] T004 [P] Generate `libs/game-core` with `@nx/js` (Vitest, tags `scope:shared,type:core`) and add `fast-check` + `obscenity` deps in root `package.json`
- [X] T005 [P] Generate `libs/flag-data` with `@nx/js` (Vitest, tags `scope:shared,type:data`) including `libs/flag-data/assets/flags/` directory
- [X] T006 [P] Generate `libs/kid-copy` with `@nx/js` (Vitest, tags `scope:shared,type:copy`)
- [X] T007 [P] Generate `apps/web` with `@nx/next` (App Router, `src/` dir, tags `scope:web,type:app`) and `apps/web-e2e` with `@nx/playwright`
- [X] T008 [P] Generate `apps/mobile` with `@nx/expo` (Expo Router, jest-expo, tags `scope:mobile,type:app`)
- [X] T009 Configure root `eslint.config.mjs`: `@nx/enforce-module-boundaries` with tag constraints from plan.md, plus `no-restricted-imports` for `libs/**` banning `react`, `react-native`, `next*`, `expo*`, and DOM globals (`no-restricted-globals`: window, document, localStorage); for `libs/**` also set `@typescript-eslint/no-explicit-any: error`, `@typescript-eslint/ban-ts-comment: error` and `@typescript-eslint/no-non-null-assertion: error`
- [X] T010 [P] Add Prettier config `.prettierrc` and `.editorconfig` at repo root
- [X] T011 [P] Add lefthook (`lefthook.yml`): a `commit-msg` hook running commitlint (`@commitlint/config-conventional`, `commitlint.config.mjs`), a `pre-commit` hook failing unless `CHANGELOG.md` is staged, and a `pre-push` branch-name check `tools/check-branch-name.mjs` for conventionalbranch.org prefixes
- [X] T012 Add CI workflow `.github/workflows/ci.yml`: install, `nx affected -t lint typecheck test build`, Playwright e2e for web, plus a job that fails if `CHANGELOG.md` is unchanged in the PR

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Country data, shared types, pools, copy skeleton, platform ports and app shells that
every story needs.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Flag data

- [X] T013 [P] Write dataset tests (checks 1–6 from contracts/flag-data-schema.md: 195 entries, unique codes/names, VA+PS present, region spot-checks RU→Europe TR→Asia CY→Asia EG→Africa SA→Asia MX→Americas JM→Americas KZ→Asia, contiguous unique ranks per region, symmetric lookAlikes, SVG exists for every code and no orphans, ≥10 per region) in `libs/flag-data/src/__tests__/dataset.spec.ts`
- [X] T014 [P] Define types `CountryCode`, `Region`, `Difficulty`, `Country` and `REGIONS` constant in `libs/flag-data/src/types.ts`
- [X] T015 Author `libs/flag-data/src/data/countries.json`: 195 entries (193 UN members + VA + PS) with kid-friendly English `name`, UN M49 `region`, editorial `easy`, unique `rank` per region, and `lookAlikes` (at least TD↔RO, ID↔MC, NZ↔AU, IE↔CI, NL↔LU, SN↔ML) per FR-024/FR-025/FR-025a
- [X] T016 [P] Vendor 195 4:3 SVGs from flag-icons (MIT) into `libs/flag-data/assets/flags/{code}.svg` (lowercase) and record source + license in `libs/flag-data/assets/flags/LICENSES.md`
- [X] T017 Export `COUNTRIES`, `getCountry(code)` and types from `libs/flag-data/src/index.ts`; make T013 pass

### Game-core foundations

- [X] T018 [P] Write tests for `createSeededRng` (determinism, range [0,1)) and `shuffle` (permutation, determinism) in `libs/game-core/src/__tests__/rng.spec.ts`
- [X] T019 [P] Write tests for `buildPool` (Hard = all region countries; World Hard = 195; Easy = easy-flagged topped up by lowest rank to ≥10 per region — guarantee G5; World Easy = union of regional Easy pools) in `libs/game-core/src/__tests__/pool.spec.ts`
- [X] T020 [P] Add constants (`QUESTIONS_PER_ROUND`, `QUESTION_TIME_MS`, `FEEDBACK_MS`, `BASE_POINTS`, `MAX_SPEED_BONUS`, `STREAK_MILESTONES`, `DEFAULT_SETTINGS`) in `libs/game-core/src/constants.ts`
- [X] T021 [P] Define `RoundSettings`, `Question`, `QuestionResult`, `RoundPhase`, `RoundState`, `RoundEvent`, `RoundSummary`, `Profile`, `FeedbackKind` types per data-model.md in `libs/game-core/src/round/types.ts`
- [X] T022 Implement `Rng`, `createSeededRng` (mulberry32) and `shuffle` (Fisher–Yates) in `libs/game-core/src/rng.ts`; make T018 pass
- [X] T023 Implement `buildPool(countries, region, difficulty)` in `libs/game-core/src/pool.ts`; make T019 pass
- [X] T024 Define `ProfileStore` port interface and `parseProfile(raw)` (tolerant: invalid/old data → null; includes `muted`, default false) with tests in `libs/game-core/src/profile.ts` and `libs/game-core/src/__tests__/profile.spec.ts`
- [X] T025 Export public API surface from `libs/game-core/src/index.ts` matching contracts/game-core-api.md (stubs allowed for later-story functions)

### Kid copy foundations

- [X] T026 [P] Write tests in `libs/kid-copy/src/__tests__/copy.spec.ts`: every `FeedbackKind` (correct/miss/timeout) and streak milestone maps to a non-empty family; no string in `encourage.*`, `timeout.*`, `summary.*` contains banned words (wrong, fail, bad, lose, lost, oops — case-insensitive); feedback lines ≤ 8 words
- [X] T027 Create English message table for families `correct.*`, `encourage.*`, `timeout.*`, `streak.3|5|10`, `perfect.*`, `summary.*`, `nickname.*`, `ui.*` (button labels, "Question {n} of {total}") with `{country}`/`{n}` placeholders in `libs/kid-copy/src/messages.en.ts`
- [X] T028 Implement `t(id, params)` and `feedbackLine(kind, milestone, seed)` (picks a variant from the matching family, same result for the same seed) in `libs/kid-copy/src/pick.ts`, export from `libs/kid-copy/src/index.ts`; make T026 pass
- [X] T029 [P] Add Nx target `kid-copy:print` that prints all strings (`libs/kid-copy/project.json`, `libs/kid-copy/scripts/print.ts`) for the SC-006 tone review

### Web shell

- [X] T030 [P] Add design tokens (sizes: answer ≥64px, control ≥48px, gap 16px, body ≥20px; AA-contrast palette; reduced-motion media query) in `apps/web/src/styles/tokens.css` and import in `apps/web/src/app/layout.tsx`
- [X] T031 [P] Configure Nx asset glob to copy `libs/flag-data/assets/flags/*.svg` to `apps/web/public/flags/` in `apps/web/project.json`; create `Flag` component (`<img src="/flags/{code}.svg">`, a11y label prop) in `apps/web/src/components/Flag.tsx`
- [X] T032 [P] Implement web platform adapters: `localStorageProfileStore` (key `flagrumble.profile.v1`) and `randomSeed()` via `crypto.getRandomValues` in `apps/web/src/platform/profileStore.ts` and `apps/web/src/platform/seed.ts`
- [X] T033 Set up Serwist (`@serwist/next`) service worker precaching app shell, `/`, `/play`, `/play/summary` and all `/flags/*.svg`, plus PWA manifest, in `apps/web/next.config.js`, `apps/web/src/app/sw.ts`, `apps/web/src/app/manifest.ts` (FR-023)

### Mobile shell

- [X] T034 [P] Add design tokens (same values as web, in pt) and accessibility helpers (`useReduceMotion`, `announce()` wrapping `AccessibilityInfo`) in `apps/mobile/src/theme/tokens.ts` and `apps/mobile/src/platform/a11y.ts`
- [X] T035 [P] Configure `react-native-svg-transformer` in `apps/mobile/metro.config.js`; add Nx target `flag-data:gen-mobile-assets` generating `apps/mobile/src/platform/flagAssets.ts` (static imports map `CountryCode → SvgComponent`) via `libs/flag-data/scripts/gen-mobile-assets.ts`, with a CI drift check
- [X] T036 [P] Create mobile `Flag` component using `flagAssets` with a11y label prop in `apps/mobile/src/components/Flag.tsx`
- [X] T037 [P] Implement mobile platform adapters: AsyncStorage `ProfileStore` and `randomSeed()` via `expo-crypto` in `apps/mobile/src/platform/profileStore.ts` and `apps/mobile/src/platform/seed.ts`

**Checkpoint**: Libraries build and test green; both apps launch to an empty shell with flags renderable.

---

## Phase 3: User Story 1 - Play a 10-question flag round (Priority: P1) 🎯 MVP

**Goal**: Enter a nickname, play 10 non-repeating flag questions with 4 choices and a 20 s timer,
see friendly feedback revealing the correct country, auto-advance after 3 s, and see a final score.
Uses default World / Easy settings; correct answers score base points (speed bonus arrives in US2).

**Independent Test**: Enter a nickname, play a round with defaults answering some right, some
wrong, and letting one time out; confirm feedback after each question, no repeats, and a final
score screen (quickstart.md §3 steps 1–4, 7).

### Tests for User Story 1 ⚠️ (write first, confirm failing)

- [X] T038 [P] [US1] Tests for `generateQuestions`: length = min(10, pool) (G1), unique answers (G1/FR-008), 4 distinct choices from pool incl. answer (G2), uniform answer position via χ² over 10k seeded rounds (G3), Easy never pairs look-alikes (G4), fast-check property over random pools in `libs/game-core/src/__tests__/questions.spec.ts`
- [X] T039 [P] [US1] Tests for `roundReducer` core flow: START→question; first ANSWER only (G6); ANSWER with remaining>0 accepted, ≤0 → timeout with 0 pts (G7); TICK past 20 s → timeout (FR-010); feedback auto-advances on TICK ≥3000 ms and ADVANCE advances immediately (G12); PAUSE/RESUME exclude paused time from timer and feedback delay (G11); ABANDON → abandoned; invalid events return same object; last ADVANCE → finished; determinism for same seed+events (G14) in `libs/game-core/src/__tests__/round.spec.ts`
- [X] T040 [P] [US1] Tests for selectors `remainingMs`, `feedbackRemainingMs`, `currentQuestion` in `libs/game-core/src/__tests__/selectors.spec.ts`
- [X] T041 [P] [US1] Tests for `validateNickname`: trims/collapses spaces; rejects empty, >12 chars, disallowed chars, profanity incl. leetspeak (G16); accepts `Zoë`, `José`, `Ana-María`; rejects emoji-only and `<script>` in `libs/game-core/src/__tests__/nickname.spec.ts`
- [X] T042 [P] [US1] Test G15: miss → `feedback: 'miss'`, timeout → `'timeout'`, no streak-lost signal, in `libs/game-core/src/__tests__/feedback.spec.ts`

### Implementation for User Story 1 — shared core

- [X] T043 [US1] Implement `generateQuestions(pool, rng, { avoidLookAlikes })` in `libs/game-core/src/questions.ts`; make T038 pass
- [X] T044 [US1] Implement `pointsFor(correct, remainingMs, relaxed)` returning `BASE_POINTS` for correct and 0 otherwise (speed bonus added in US2) in `libs/game-core/src/scoring.ts`
- [X] T045 [US1] Implement `createRound` and `roundReducer` (START, ANSWER, TICK timeout + feedback auto-advance, ADVANCE, PAUSE, RESUME, ABANDON, finished), score/correctCount, `feedback` kind, in `libs/game-core/src/round/reducer.ts`; make T039 and T042 pass
- [X] T046 [US1] Implement selectors `remainingMs`, `feedbackRemainingMs`, `currentQuestion` in `libs/game-core/src/round/selectors.ts`; make T040 pass
- [X] T047 [US1] Implement `validateNickname` with `obscenity` English preset in `libs/game-core/src/nickname.ts`; make T041 pass
- [X] T048 [US1] Export new functions from `libs/game-core/src/index.ts` and verify `nx lint game-core` passes boundary rules

### Implementation for User Story 1 — web

- [X] T049 [P] [US1] Create `useRound` hook: holds RoundState via `useReducer(roundReducer)`, 100 ms ticker dispatching TICK with `Date.now()`, `visibilitychange` → PAUSE/RESUME, in `apps/web/src/features/solo/useRound.ts`
- [X] T050 [P] [US1] Create round context provider (in-memory round shared by `/play` and `/play/summary`) in `apps/web/src/features/solo/RoundProvider.tsx` and wrap in `apps/web/src/app/layout.tsx`
- [X] T051 [P] [US1] Create `AnswerButton` (≥64px, icon + label states: idle / correct-highlight / picked-neutral outline, no red X) in `apps/web/src/features/solo/components/AnswerButton.tsx`
- [X] T052 [P] [US1] Create `TimerRing` (SVG ring + whole-second number, `aria-label` "N seconds left") in `apps/web/src/features/solo/components/TimerRing.tsx`
- [X] T053 [P] [US1] Create `FeedbackPanel` (✓ / friendly icon + `kid-copy` line naming correct country, `aria-live="polite"`, Next button) in `apps/web/src/features/solo/components/FeedbackPanel.tsx`
- [X] T054 [US1] Build Start screen: nickname input prefilled from ProfileStore, inline friendly validation errors, Play disabled until valid; on Play save profile, `createRound` with DEFAULT_SETTINGS and `randomSeed()`, navigate to `/play`, in `apps/web/src/app/page.tsx`
- [X] T055 [US1] Build Quiz screen: header "Question N of 10" + score, Flag ("Flag, question N of 10"), TimerRing, 2×2 AnswerButton grid (1 column < 360px), FeedbackPanel, Quit → ABANDON and return to `/`; redirect to `/` when no active round, in `apps/web/src/app/play/page.tsx`
- [X] T056 [US1] Build minimal end screen showing nickname and total score with Play Again (same settings) in `apps/web/src/app/play/summary/page.tsx`
- [X] T057 [P] [US1] Component tests for Start validation, AnswerButton states and FeedbackPanel copy in `apps/web/src/features/solo/__tests__/solo.spec.tsx`
- [X] T058 [US1] Playwright e2e: full round with defaults (mix of correct, wrong, timeout via fake clock `page.clock`), no repeated flags, auto-advance after 3 s, nickname prefilled after reload, in `apps/web-e2e/src/solo-round.spec.ts`

### Implementation for User Story 1 — mobile

- [X] T059 [P] [US1] Create `useRound` hook (useReducer, 100 ms ticker, `AppState` → PAUSE/RESUME) in `apps/mobile/src/features/solo/useRound.ts` and round context in `apps/mobile/src/features/solo/RoundProvider.tsx` wrapped in `apps/mobile/app/_layout.tsx`
- [X] T060 [P] [US1] Create `AnswerButton`, `TimerRing` (react-native-svg ring + number), `FeedbackPanel` (announces via `announce()`) in `apps/mobile/src/features/solo/components/`
- [X] T061 [US1] Build Start screen (nickname prefilled from AsyncStorage, validation, Play) in `apps/mobile/app/index.tsx`
- [X] T062 [US1] Build Quiz screen (header, Flag with a11y label, TimerRing, answers grid, FeedbackPanel, Quit) in `apps/mobile/app/play.tsx`
- [X] T063 [US1] Build minimal end screen (nickname, score, Play Again) in `apps/mobile/app/summary.tsx`
- [X] T064 [P] [US1] RNTL tests for Start validation and Quiz answer/feedback flow with fake timers in `apps/mobile/src/features/solo/__tests__/solo.spec.tsx`

**Checkpoint**: MVP — a child can play a full 10-question round on web and mobile, offline.

---

## Phase 4: User Story 2 - Faster answers score more, streaks get celebrated (Priority: P2)

**Goal**: Speed bonus (100 + up to 100) and streak celebrations at 3, 5, 10 with silent resets.

**Independent Test**: Two all-correct rounds, one fast and one slow — fast scores higher; streak
celebration appears at 3/5/10; nothing negative after a miss.

### Tests for User Story 2 ⚠️

- [X] T065 [P] [US2] Tests for `pointsFor`: timed correct ∈ [100,200], wrong = 0, non-decreasing in remainingMs and strictly greater for ≥100 ms difference (G8, SC-008), fast-check property, in `libs/game-core/src/__tests__/scoring.spec.ts`
- [X] T066 [P] [US2] Tests for streaks: `streakAfter`, `bestStreak`, `milestone` set exactly at 3/5/10, miss resets to 0 with no streak-lost message (G10, FR-014), score never decreases across random event sequences (G9) in `libs/game-core/src/__tests__/streak.spec.ts`

### Implementation for User Story 2

- [X] T067 [US2] Add speed bonus `BASE_POINTS + round(MAX_SPEED_BONUS × remainingMs / QUESTION_TIME_MS)` to `pointsFor` in `libs/game-core/src/scoring.ts`; make T065 pass
- [X] T068 [US2] Track `streak`, `bestStreak`, `milestone` and `streak.*` message ids in `libs/game-core/src/round/reducer.ts`; make T066 pass
- [X] T069 [P] [US2] Web: show "+N" points in FeedbackPanel, `StreakBadge` (shown when streak ≥2) and `Celebration` overlay for milestones (CSS confetti; static badge under `prefers-reduced-motion`) in `apps/web/src/features/solo/components/StreakBadge.tsx` and `apps/web/src/features/solo/components/Celebration.tsx`, wired in `apps/web/src/app/play/page.tsx`
- [X] T070 [P] [US2] Mobile: "+N" points, `StreakBadge`, `Celebration` with Reanimated (static when reduce motion), light haptic on correct via `expo-haptics`, in `apps/mobile/src/features/solo/components/StreakBadge.tsx` and `apps/mobile/src/features/solo/components/Celebration.tsx`, wired in `apps/mobile/app/play.tsx`
- [X] T071 [US2] Playwright e2e: fast vs slow all-correct rounds with `page.clock`; milestone celebration visible at 3 in a row; no celebration/negative text after miss, in `apps/web-e2e/src/scoring-streaks.spec.ts`

**Checkpoint**: US1 + US2 work together; scoring and celebrations verified.

---

## Phase 5: User Story 3 - Choose region, difficulty and Relaxed (Priority: P2)

**Goal**: Pick World/Asia/Europe/Africa/Americas/Oceania, Easy/Hard, and Relaxed (no timer);
settings persist and are kept on Play Again.

**Independent Test**: Play rounds in several region/difficulty combos and confirm every flag and
choice comes from the chosen pool; Relaxed shows no timer and scores base points.

### Tests for User Story 3 ⚠️

- [X] T072 [P] [US3] Tests for settings-driven rounds: for every region × difficulty, all answers and choices ∈ `buildPool(region, difficulty)` (FR-007); Easy choices all from Easy pool; Oceania Easy yields 10 questions; fast-check over seeds, in `libs/game-core/src/__tests__/settings.spec.ts`
- [X] T073 [P] [US3] Tests for Relaxed: no timeout regardless of TICK timing (G13), `remainingMs` returns null, correct = 100 points, streaks still counted, in `libs/game-core/src/__tests__/relaxed.spec.ts`

### Implementation for User Story 3

- [X] T074 [US3] Use `settings.region/difficulty` in `createRound` (pool + `avoidLookAlikes` when Easy) and implement Relaxed handling (skip timeout, `pointsFor(..., relaxed=true)`) in `libs/game-core/src/round/reducer.ts`, `libs/game-core/src/round/selectors.ts`, `libs/game-core/src/scoring.ts`; make T072 and T073 pass
- [X] T075 [P] [US3] Web: `RegionPicker` (6 large icon+word buttons), `DifficultyToggle` ("Famous flags" / "All flags"), `RelaxedSwitch` ("No timer") in `apps/web/src/features/solo/components/`, added to `apps/web/src/app/page.tsx`; persist settings in profile; hide TimerRing when relaxed in `apps/web/src/app/play/page.tsx`
- [X] T076 [P] [US3] Mobile: same pickers in `apps/mobile/src/features/solo/components/`, added to `apps/mobile/app/index.tsx`; persist settings; hide TimerRing when relaxed in `apps/mobile/app/play.tsx`
- [X] T077 [US3] Playwright e2e: Europe/Hard round only shows European countries (check via `data-country` attrs); Relaxed shows no timer and never times out with `page.clock` fast-forward; settings retained after Play Again and reload, in `apps/web-e2e/src/settings.spec.ts`

**Checkpoint**: US1–US3 independently functional.

---

## Phase 6: User Story 4 - End-of-round summary to learn missed flags (Priority: P3)

**Goal**: Summary with nickname, score, "X out of 10", missed flags with names, perfect-round
celebration, encouraging 0-correct message, Play Again / Change Settings.

**Independent Test**: Finish a round with known misses; summary lists exactly those flags with
names and correct counts.

### Tests for User Story 4 ⚠️

- [X] T078 [P] [US4] Tests for `summary(state)`: null unless finished; correct score/correctCount/total; `missed` = wrong + timeout answers in question order; `perfect` true only at 10/10; message id `summary.zero` at 0 correct, in `libs/game-core/src/__tests__/summary.spec.ts`

### Implementation for User Story 4

- [X] T079 [US4] Implement `summary(state)` selector in `libs/game-core/src/round/selectors.ts` and export it; make T078 pass
- [X] T080 [P] [US4] Web: full Summary screen (nickname, score, "You got X out of 10!", "Flags to learn" grid with Flag + name, perfect celebration, 0-correct encouragement, Play Again / Change Settings) in `apps/web/src/app/play/summary/page.tsx` replacing the T056 minimal version
- [X] T081 [P] [US4] Mobile: full Summary screen with same content in `apps/mobile/app/summary.tsx` replacing the T063 minimal version
- [X] T082 [US4] Playwright e2e: round with 3 misses shows exactly those 3 flags + names; perfect round shows celebration and no list; Change Settings returns to `/` with settings kept, in `apps/web-e2e/src/summary.spec.ts`

**Checkpoint**: All four user stories functional on web and mobile.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Offline, accessibility, sound, mobile e2e and release hygiene across all stories.

- [ ] T083 [P] Screen-reader-aware auto-advance: when a screen reader is active, start the 3 s feedback delay only after the feedback announcement finishes (dispatch PAUSE until announced, then RESUME) in `apps/web/src/features/solo/useRound.ts` and `apps/mobile/src/features/solo/useRound.ts` (plan.md Complexity Tracking)
  - ⚠️ Partial: done on mobile (pause until spoken; iOS `announcementFinished`, Android time estimate). Web has no reliable way to detect a screen reader, so web keeps the plain 3 s auto-advance with an `aria-live` status and autofocused Next.
- [X] T084 [P] Optional sounds (cheerful correct, soft neutral reveal, celebration; no sad sounds) with mute toggle persisted in profile settings, in `apps/web/src/features/solo/sound.ts` and `apps/mobile/src/features/solo/sound.ts` using `expo-audio`; sound assets + licenses in `apps/*/assets/sounds/`
- [X] T085 [P] Playwright offline test: load once, `context.setOffline(true)`, play a full round with every flag image loaded (no failed requests) (SC-007) in `apps/web-e2e/src/offline.spec.ts`
- [X] T086 [P] Playwright axe scan (`@axe-core/playwright`) on Start, Quiz (question + feedback states), Summary: 0 serious/critical violations; keyboard-only full round; 200% zoom keeps four answers visible, in `apps/web-e2e/src/a11y.spec.ts`
- [X] T087 [P] Playwright test: hiding the tab mid-question pauses the timer and resumes with the same remaining time, in `apps/web-e2e/src/pause.spec.ts`
- [ ] T088 [P] Maestro flow for a full round in airplane mode including background/resume in `apps/mobile/.maestro/solo-round.yaml`
  - ⚠️ Flow written (`apps/mobile/.maestro/solo-round.yaml`) but not run: Maestro isn't installed here.
- [ ] T088a [P] Mobile accessibility: RNTL tests asserting `accessibilityLabel`/`accessibilityRole` on Flag, answer buttons, Next, Play and region pickers; plus a manual check (recorded in the PR) at the largest system font size that all four answers stay visible, in `apps/mobile/src/features/solo/__tests__/a11y.spec.tsx`
  - ⚠️ Automated part done (`a11y.spec.tsx`, 5 tests). The manual largest-font-size check on a device still needs doing.
- [X] T089 [P] Verify no network requests in solo mode: Playwright request listener asserts only same-origin requests in `apps/web-e2e/src/no-network.spec.ts`; confirm no analytics/ads deps via a dependency allow-list check in `tools/check-forbidden-deps.mjs` wired into CI
- [X] T090 Enforce ≥90% line/branch coverage for `libs/game-core` in `libs/game-core/vite.config.ts`
- [ ] T091 Run `pnpm nx run kid-copy:print` and conduct the parent/child tone review (SC-006); revise `libs/kid-copy/src/messages.en.ts` as needed
  - ⏳ Needs a parent and child: run `pnpm exec nx run kid-copy:print` and review every line.
- [ ] T092 Run all steps of `specs/001-solo-flag-quiz/quickstart.md` on web and at least one mobile platform and record results in the PR description
  - ⚠️ Partial: quickstart §1–§3 (shared logic, boundaries, web incl. offline) verified; §4 mobile verified by unit tests and an iOS bundle/simulator build only.
- [X] T093 Update `CHANGELOG.md` `## [Unreleased]` → `### Added` with a summary entry for Solo Flag Quiz Mode and add `README.md` with setup/run commands

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none — start immediately (T001 first, then T002–T003, then T004–T012).
- **Foundational (Phase 2)**: depends on Setup — BLOCKS all user stories.
  - T015 depends on T014; T017 on T015–T016; T022/T023 on T020–T021; T023 also on T017.
- **US1 (Phase 3)**: depends on Foundational.
- **US2 (Phase 4)**: depends on US1 core (T044–T046 in `scoring.ts`/`reducer.ts`) and US1 screens it decorates (T055, T062).
- **US3 (Phase 5)**: depends on US1 core (T045) and Start screens (T054, T061). Independent of US2.
- **US4 (Phase 6)**: depends on US1 (T045, T056, T063). Independent of US2/US3.
- **Polish (Phase 7)**: after desired stories are complete.

### User Story Dependencies

```text
Setup → Foundational → US1 (MVP) ─┬─▶ US2
                                   ├─▶ US3
                                   └─▶ US4
                                         └─▶ Polish
```

US2, US3 and US4 can proceed in parallel once US1 is done; each touches different core functions
except `reducer.ts` (US2 T068 and US3 T074) — serialize those two tasks.

### Within Each User Story

- Shared-logic tests first (must fail) → game-core implementation → web and mobile UI (in parallel)
  → e2e.
- Commit after each task or logical group with a Conventional Commit and a CHANGELOG line.

### Parallel Opportunities

- Setup: T004–T008, T010–T011.
- Foundational: T013, T014, T016, T018–T021, T026, T029–T032, T034–T037.
- US1: all tests T038–T042 together; web components T049–T053 in parallel with mobile T059–T060.
- US2: T065 ∥ T066; T069 ∥ T070.
- US3: T072 ∥ T073; T075 ∥ T076.
- US4: T080 ∥ T081.
- Polish: T083–T089.

---

## Parallel Example: User Story 1

```bash
# Shared-logic tests together (all different files):
Task: "Tests for generateQuestions in libs/game-core/src/__tests__/questions.spec.ts"
Task: "Tests for roundReducer core flow in libs/game-core/src/__tests__/round.spec.ts"
Task: "Tests for selectors in libs/game-core/src/__tests__/selectors.spec.ts"
Task: "Tests for validateNickname in libs/game-core/src/__tests__/nickname.spec.ts"

# After core is green, web and mobile UI in parallel:
Task: "Create useRound hook in apps/web/src/features/solo/useRound.ts"
Task: "Create useRound hook in apps/mobile/src/features/solo/useRound.ts"
Task: "Create AnswerButton in apps/web/src/features/solo/components/AnswerButton.tsx"
Task: "Create AnswerButton/TimerRing/FeedbackPanel in apps/mobile/src/features/solo/components/"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 Setup → Phase 2 Foundational.
2. Phase 3 US1 (World / Easy, base points, minimal end screen).
3. **STOP and VALIDATE** with quickstart.md §1–§4 (incl. offline from T033 on web).
4. Demo to a child for first playtest feedback.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 → MVP playable.
3. US2 → speed scoring + streaks (biggest fun boost).
4. US3 → regions, difficulty, Relaxed.
5. US4 → full learning summary.
6. Polish → a11y, sound, offline/no-network gates, tone review, release notes.

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks.
- Every rule lives in `libs/game-core`; if a UI task seems to need a rule, add it to the core with a test instead (Principle II).
- Never add network calls, ads, analytics or free-text communication in this feature (Principle III).
