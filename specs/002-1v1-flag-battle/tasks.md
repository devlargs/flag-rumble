---

description: "Task list for 1v1 Flag Battle"
---

# Tasks: 1v1 Flag Battle

**Input**: Design documents from `/specs/002-1v1-flag-battle/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R22), data-model.md, contracts/
(game-core-battle-api, battle-api, realtime-events, ui-screens), quickstart.md

**Tests**: REQUIRED. Constitution Principle VII (NON-NEGOTIABLE) mandates tests for all shared
game logic. Each guarantee B1–B18 in `contracts/game-core-battle-api.md` maps to a test task
below, and the Edge Function handlers and RLS policies get tests too. Write shared-logic tests
first and confirm they fail before implementing.

**Organization**: Tasks are grouped by user story. US1–US4 come from spec.md. **US5 (Accounts &
history)** collects the account requirements added in clarification (FR-001a–FR-001d,
FR-036–FR-040), so guest battles can ship first.

**Git (Principle VIII + owner workflow)**: Work lands on `staging`. Every commit uses
Conventional Commits (e.g. `feat(game-core): add battle reducer`) and adds a line under
`## [Unreleased]` in `CHANGELOG.md`. Run `npm run test` and `npm run typecheck` before each push.

**Platforms**: Every mobile task must work on both iPhone and Android.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story the task belongs to (US1–US5)

## Path Conventions

Nx monorepo at the repo root: `apps/web`, `apps/web-e2e`, `apps/mobile`, `libs/game-core`,
`libs/flag-data`, `libs/kid-copy`, new `libs/battle-client`, new `supabase/` Nx project (see
plan.md → Project Structure).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add the new projects, dependencies and config described in plan.md.

- [X] T001 Add dependencies in root `package.json`: `@supabase/supabase-js` (v2) to `dependencies`, `supabase` CLI to `devDependencies`; run `pnpm install` and commit `pnpm-lock.yaml`
- [X] T002 [P] Generate `libs/battle-client` with `@nx/js` (Vitest, tags `scope:shared,type:client`), add path alias `@flag-rumble/battle-client` in `tsconfig.base.json`, and apply `sharedLibConfig` from root `eslint.config.mjs` in `libs/battle-client/eslint.config.mjs` (React is forbidden)
- [X] T003 [P] Run `pnpm exec supabase init` to create `supabase/config.toml`; enable anonymous sign-ins, email confirmations with "allow unverified email sign-ins", site URL `http://localhost:3000`, additional redirect URLs for `/account/confirmed`, and Realtime; never run `supabase login`
- [X] T004 [P] Create Nx project `supabase/project.json` (tags `scope:backend,type:backend`) with targets `bundle-core` (esbuild bundling `libs/game-core/src/index.ts` + `flag-data` JSON + `obscenity` into `supabase/functions/_shared/game-core.js`, ESM, platform `neutral`), `test` (Vitest for `supabase/functions/**/*.test.ts`), `db-test` (`supabase test db`) and `serve` (`supabase functions serve battle --env-file supabase/.env.local`)
- [X] T005 [P] Add `supabase/functions/_shared/game-core.js`, `supabase/.env.local`, `apps/web/.env.local` and `apps/mobile/.env.local` to `.gitignore`; add `supabase/.env.example` with variable names only (`SWEEP_SECRET`, `NONCE_SECRET`, `WEB_ORIGIN`)
- [X] T006 Update root `eslint.config.mjs`: module-boundary constraints `type:core` → `type:data` only, `type:client` → `type:core|type:data`, `type:app` → any; add `no-restricted-imports` banning `@supabase/*` everywhere except `libs/battle-client/**` and `supabase/**`
- [X] T007 [P] Add `.github/workflows/deploy-supabase.yml`: on push to `staging`, skip unless secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF` and `SUPABASE_DB_PASSWORD` exist; then `supabase link --project-ref`, `supabase db push`, `nx run supabase:bundle-core`, `supabase functions deploy battle` (token from env, no `supabase login`)
- [X] T008 [P] Extend `.github/workflows/ci.yml` with a `supabase` job: `supabase start`, `supabase db reset`, `nx run supabase:bundle-core`, `nx run supabase:db-test`, `nx run supabase:test`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Battle types, persistence and RLS, function skeleton, client SDK skeleton, copy and
app wiring that every story needs.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### game-core battle foundations

- [X] T009 Create `libs/game-core/src/battle/constants.ts` with `BATTLE_QUESTIONS`, `COUNTDOWN_MS`, `SHOW_LEAD_MS`, `REVEAL_MS`, `AWAY_AFTER_MS`, `FORFEIT_AFTER_MS`, `MAX_LATENCY_ALLOWANCE_MS`, `ROOM_IDLE_MS`, `ROOM_CODE_ALPHABET`, `ROOM_CODE_LENGTH` per contracts/game-core-battle-api.md
- [X] T010 Create `libs/game-core/src/battle/types.ts` with `BattleSettings`, `SeatRole`, `SeatKind`, `Seat`, `BattleQuestion`, `BattleAnswer`, `Battle`, `BattlePhase`, `BattleResult` (reason `completed|forfeit|cancelled`, outcome nullable), `Room` (incl. `closedReason`, `lastEvent`, `version`), `RoomCode`, `BattleEvent`, `BattleError`, `BattleStep` and `RoomSnapshot` v1, per data-model.md §1 and contracts/realtime-events.md
- [X] T011 [P] Write tests for B1 (room-code alphabet, length, `normalizeRoomCode`) in `libs/game-core/src/battle/__tests__/roomCode.spec.ts`
- [X] T012 [P] Implement `generateRoomCode` and `normalizeRoomCode` in `libs/game-core/src/battle/roomCode.ts`
- [X] T013 Create `libs/game-core/src/battle/index.ts` and re-export it from `libs/game-core/src/index.ts`; confirm `nx lint game-core` still forbids Supabase/platform imports

### Database and RLS

- [X] T014 Create migration `supabase/migrations/<ts>_battle_tables.sql`: `rooms`, `room_seats`, `battle_answers`, `join_attempts` with the columns, CHECKs, indexes (partial unique `code`) and `ON DELETE CASCADE` FKs from data-model.md §2; enable RLS on every table with no client policies
- [X] T015 Create migration `supabase/migrations/<ts>_realtime_auth.sql`: `is_room_member(room_id uuid)` SECURITY DEFINER helper, `touch_seat(p_room_id uuid)` SECURITY DEFINER RPC, and a `realtime.messages` SELECT policy allowing topic `battle:<room_id>` for members only (no INSERT policy)
- [X] T016 [P] Write pgTAP tests in `supabase/tests/rls.test.sql`: anon and authenticated users can't select `rooms`, `room_seats`, `battle_answers` or `join_attempts`; `touch_seat` updates only the caller's seat; non-members can't read the `battle:<id>` topic

### Edge Function skeleton

- [X] T017 Create `supabase/functions/battle/repo.ts`: `BattleRepo` port (`loadRoom`, `loadRoomByCode`, `saveRoom` with version check, `upsertSeat`, `deleteSeat`, `insertAnswer`, `countRecentFailedJoins`, `recordFailedJoin`) plus a Postgres implementation using the service-role client and an in-memory implementation in `supabase/functions/battle/repo.memory.ts` for tests
- [X] T018 [P] Create `supabase/functions/battle/broadcast.ts`: send `snapshot` events to the private topic `battle:<roomId>` with the service role, behind a `Broadcaster` port with a fake for tests
- [X] T019 [P] Create `supabase/functions/battle/http.ts`: JSON helpers, error envelope `{ error: { code } }` with HTTP statuses from contracts/battle-api.md, JWT → `{ uid, isAnonymous, email }` extraction, and the `VERSION_CONFLICT` retry wrapper (3 attempts)
- [X] T020 Create `supabase/functions/battle/index.ts`: `Deno.serve` router mapping every route in contracts/battle-api.md to handlers in `supabase/functions/battle/handlers.ts` (stubs returning 501), injecting `now`, a crypto-seeded RNG, the repo and the broadcaster; importing rules only from `../_shared/game-core.js`
- [X] T021 Implement `GET /sync` and `POST /sync/echo` (HMAC nonce, 5 s validity, single use, stores the median of the last 3 RTT samples on the caller's seat) in `supabase/functions/battle/handlers.ts`, with tests in `supabase/functions/battle/sync.test.ts`

### battle-client foundations

- [ ] T022 [P] Create `libs/battle-client/src/ports.ts` (`KeyValueStorage`, `Lifecycle` with `onForeground`/`onBackground`, `Online` status) and `libs/battle-client/src/config.ts` (accepts `{ supabaseUrl, anonKey, webOrigin }`; reports `available: false` when missing)
- [ ] T023 [P] Create `libs/battle-client/src/auth.ts`: create the Supabase client with injected storage; `ensureSession()` signs in anonymously if there's no session; expose `currentUser()` (`kind`, `emailConfirmed`)
- [ ] T024 [P] Create `libs/battle-client/src/api.ts`: typed wrappers for every route in contracts/battle-api.md returning `{ ok, data } | { ok: false, code }`, mapping network errors to `OFFLINE`
- [ ] T025 [P] Create `libs/battle-client/src/clock.ts`: 3-sample `/sync` offset estimate (lowest RTT), echo for server RTT, `serverNow()`; tests in `libs/battle-client/src/__tests__/clock.spec.ts` with a fake transport
- [ ] T026 Create `libs/battle-client/src/channel.ts`: subscribe to the private `battle:<roomId>` channel, apply snapshots only when `version > lastVersion`, re-fetch `GET /rooms/:id` on (re)subscribe; tests in `libs/battle-client/src/__tests__/channel.spec.ts`
- [ ] T027 Create `libs/battle-client/src/store.ts`: `createBattleStore()` observable `{ status, snapshot, myRole, error }`, heartbeat loop (`touch_seat` every 5 s), deadline tick scheduler (one `tick` per deadline, 0–250 ms jitter), resume on `Lifecycle.onForeground`; tests in `libs/battle-client/src/__tests__/store.spec.ts`; export everything from `libs/battle-client/src/index.ts`

### Copy and app wiring

- [ ] T028 [P] Add `battle.*` and `account.*` message families from contracts/ui-screens.md to `libs/kid-copy/src/messages.en.ts`, and extend the banned-words test in `libs/kid-copy/src/__tests__/` to cover `battle.result.encourage.*`, `battle.result.friendLeft`, `battle.reveal.*`, `battle.away.*` and `battle.cancelled`
- [ ] T029 [P] Create the web platform ports and lazy store factory in `apps/web/src/platform/battle.ts` (`localStorage`, `visibilitychange`, `navigator.onLine`, env `NEXT_PUBLIC_SUPABASE_URL`/`_ANON_KEY`/`NEXT_PUBLIC_WEB_ORIGIN`) and a `useBattle` hook in `apps/web/src/features/battle/useBattle.ts`
- [ ] T030 [P] Create the mobile platform ports and lazy store factory in `apps/mobile/src/platform/battle.ts` (AsyncStorage, `AppState`, NetInfo-free online check via fetch failure, env `EXPO_PUBLIC_SUPABASE_URL`/`_ANON_KEY`/`EXPO_PUBLIC_WEB_ORIGIN`) and a `useBattle` hook in `apps/mobile/src/features/battle/useBattle.ts`
- [ ] T031 [P] Add an "offline / battle unavailable" gate component that shows `battle.offline` and a "Play solo" button: web `apps/web/src/features/battle/BattleGate.tsx`, mobile `apps/mobile/src/features/battle/BattleGate.tsx` (FR-033)
- [ ] T032 Exclude `/battle`, `/join` and `/account` routes from the Serwist precache in `apps/web/src/app/sw.ts`, and confirm the solo offline e2e test still passes (Constitution V)

**Checkpoint**: Foundation ready. `nx test game-core battle-client supabase` and `supabase test db` pass.

---

## Phase 3: User Story 1 - Start a battle and invite a friend with a room code (Priority: P1) 🎯 MVP

**Goal**: A player creates a room, gets a 6-character code and a share link, and a friend joins by
code or link; both see each other in the waiting room. Guest leaving is handled.

**Independent Test**: On two devices, create a room on one, join it on the other with the code
(and with the link), and confirm both see each other's nickname, a third join gets "full", a bad
code gets "can't find", and the Start button is available to the host only once the guest is in.

### Tests for User Story 1

- [X] T033 [P] [US1] Write tests for B2 (JOIN errors: full, closed, bad nickname) and B14 (host leave closes; guest leave frees the seat, keeps the code, restarts expiry, sets `lastEvent`) in `libs/game-core/src/battle/__tests__/room.spec.ts`
- [X] T034 [P] [US1] Write handler tests for `POST /rooms`, `POST /rooms/join` (incl. rejoin by the same uid, `RATE_LIMITED` after 10 failures/min), `GET /rooms/:id` (`NOT_MEMBER`) and `POST /rooms/:id/leave` in `supabase/functions/battle/rooms.test.ts`

### Implementation for User Story 1

- [X] T035 [US1] Implement `createRoom` and the reducer cases `JOIN`, `LEAVE` (waiting phase), `HEARTBEAT` and `SWEEP` (waiting expiry) in `libs/game-core/src/battle/reducer.ts`
- [X] T036 [US1] Implement `toSnapshot(room, now)` for the waiting phase (seat views, settings, `lastEvent`, `closedReason`; no `userId`) in `libs/game-core/src/battle/snapshot.ts`
- [X] T037 [US1] Implement handlers `POST /rooms` (unique code with 5 retries, `shareUrl = ${WEB_ORIGIN}/join/<CODE>`), `POST /rooms/join` (normalize code, rate limit via `join_attempts`, rejoin), `GET /rooms/:id` and `POST /rooms/:id/leave` in `supabase/functions/battle/handlers.ts`, broadcasting after each change
- [ ] T038 [US1] Add `createRoom`, `joinRoom`, `leaveRoom` and `loadRoom` actions to `libs/battle-client/src/store.ts`, including `myRole` tracking and a "You" label helper
- [ ] T039 [P] [US1] Build the web Home entry buttons ("Battle a Friend", "Join a Battle") in the existing start screen under `apps/web/src/features/solo/`, linking to `/battle` and `/join`
- [ ] T040 [P] [US1] Build the web waiting room `apps/web/src/app/battle/page.tsx` + `apps/web/src/features/battle/WaitingRoom.tsx`: spaced code, Share (`navigator.share` or copy), "You" labels, Guest/Player badges, Start disabled with "Waiting for your friend…", Leave, `battle.wait.guestLeft` and `battle.closed` notices
- [ ] T041 [P] [US1] Build the web join screens `apps/web/src/app/join/page.tsx` and `apps/web/src/app/join/[code]/page.tsx` + `apps/web/src/features/battle/JoinScreen.tsx`: 6 character boxes, look-alikes rejected, nickname pre-filled, friendly errors (not found, full, slow down, nickname)
- [ ] T042 [P] [US1] Build the mobile Home entry buttons in `apps/mobile/app/index.tsx`, the waiting room `apps/mobile/app/battle/index.tsx` + `apps/mobile/src/features/battle/WaitingRoom.tsx` (Share via `Share.share`) and the join screens `apps/mobile/app/join/index.tsx`, `apps/mobile/app/join/[code].tsx` + `apps/mobile/src/features/battle/JoinScreen.tsx`
- [ ] T043 [US1] Convert `apps/mobile/app.json` to `apps/mobile/app.config.ts`: `ios.associatedDomains: ["applinks:<host>"]` and `android.intentFilters` (autoVerify, https, host, `pathPrefix: /join`, path `/account/confirmed`) built from `EXPO_PUBLIC_WEB_ORIGIN`; keep the `flagrumble` scheme
- [ ] T044 [P] [US1] Add web route handlers `apps/web/src/app/.well-known/apple-app-site-association/route.ts` (JSON, no redirect, `appIDs` from `APPLE_TEAM_ID`, components `/join/*` and `/account/confirmed`) and `apps/web/src/app/.well-known/assetlinks.json/route.ts` (`app.flagrumble.mobile`, fingerprints from `ANDROID_SHA256_FINGERPRINTS`)
- [ ] T045 [US1] Write Playwright e2e `apps/web-e2e/src/battle-join.spec.ts` with two browser contexts against local Supabase: create, join by code, join by link, third player gets "full", bad code, host leaves → guest told, guest leaves → host told and the code still works; include axe checks
- [ ] T046 [P] [US1] Write Maestro flow `apps/mobile/.maestro/battle-join.yaml` (join by code and via the `flagrumble://join/<CODE>` link) for the iOS simulator and Android emulator

**Checkpoint**: Two players can meet in a private room on web, iPhone and Android.

---

## Phase 4: User Story 2 - Play a 10-question battle at the same time (Priority: P1)

**Goal**: Host starts; both see the 3-2-1 countdown and the same question at the same moment;
answers are checked and scored by the server with the latency-fair speed bonus; reveals and
advances are in sync; disconnects are handled.

**Independent Test**: With two joined players, play a full battle (some right, some wrong, one
time-out), and confirm both devices always show the same question, reveal and scores. Drop one
player for 15 s (rejoins) and for 35 s (forfeit), and drop both for 35 s (cancelled).

### Tests for User Story 2

- [X] T047 [P] [US2] Write tests for B3 (`START` needs host and guest), B4 (10 unique questions from the pool, same for both), B5 (countdown → question with `showAt = now + SHOW_LEAD_MS`) and B11 (`TICK` before a deadline is a no-op and idempotent) in `libs/game-core/src/battle/__tests__/start.spec.ts`
- [X] T048 [P] [US2] Write tests for B6 (second answer rejected), B7 (close on both answered or deadline; missing answers count as 0) and B8 (points match solo `pointsFor`) in `libs/game-core/src/battle/__tests__/answer.spec.ts`
- [X] T049 [P] [US2] Write fast-check property tests for B9 (`clampElapsed` bounds and the `late` rule) in `libs/game-core/src/battle/__tests__/latency.spec.ts`
- [X] T050 [P] [US2] Write fast-check property tests for B10 (no correct-answer field, `picked`, `seed` or `userId` before the reveal, over random event sequences) and B17 (seat-neutral snapshot) in `libs/game-core/src/battle/__tests__/snapshot.spec.ts`
- [X] T051 [P] [US2] Write tests for B13 (single seat away for more than 30 s or `LEAVE` while playing → forfeit) and B18 (both away for more than 30 s → cancelled, checked first) in `libs/game-core/src/battle/__tests__/connection.spec.ts`
- [X] T052 [P] [US2] Write handler tests for `start`, `answer` (incl. `accepted: false` when late, `ALREADY_ANSWERED`), `tick` (idempotent, version conflict retry) and the `sweep` secret check in `supabase/functions/battle/play.test.ts`

### Implementation for User Story 2

- [X] T053 [US2] Implement `clampElapsed` in `libs/game-core/src/battle/latency.ts` and `seatConnection` / `nextDeadline` helpers in `libs/game-core/src/battle/selectors.ts`
- [X] T054 [US2] Implement reducer cases `START` (uses `buildPool` + `generateQuestions` with the solo top-up rule), `ANSWER`, `TICK` (countdown → question, question close, reveal → next question, last reveal → finished), `SET_RTT`, forfeit and cancel checks (in `TICK`/`SWEEP`), and `LEAVE` while playing in `libs/game-core/src/battle/reducer.ts`
- [X] T055 [US2] Extend `toSnapshot` in `libs/game-core/src/battle/snapshot.ts` for countdown, question (flag, choices, `showAt`, `closesAt`, `answered` flags only) and reveal (answer, picks, correct, points, scores)
- [X] T056 [US2] Implement handlers `POST /rooms/:id/start`, `/answer` (stores `battle_answers` row, uses the seat's RTT), `/tick` and `POST /sweep` (loops over due rooms) in `supabase/functions/battle/handlers.ts`
- [X] T057 [US2] Create migration `supabase/migrations/<ts>_cron.sql`: enable `pg_cron`, `pg_net`, `supabase_vault`; schedule `battle_sweep` every minute calling `/functions/v1/battle/sweep` with the vault secret; daily `join_attempts` cleanup; hourly hard-delete of `closed` rooms older than 24 h
- [ ] T058 [US2] Add `start` and `answer` actions to `libs/battle-client/src/store.ts`, measuring `clientElapsedMs` from local render at `showAt` (via `serverNow()`), and add away/cancelled/forfeit state mapping
- [ ] T059 [P] [US2] Build the web battle screen `apps/web/src/app/battle/[roomId]/page.tsx` + `apps/web/src/features/battle/BattleScreen.tsx`, reusing the solo Flag, timer and answer-button components: countdown, two score chips, locked pick with "Waiting for <friend>…", ✓ "Answered" badge, away banner, reveal with icon + words per player, auto-advance (screen-reader aware), Leave confirm sheet
- [ ] T060 [P] [US2] Build the mobile battle screen `apps/mobile/app/battle/[roomId].tsx` + `apps/mobile/src/features/battle/BattleScreen.tsx` with the same behavior, reusing the solo components and announcing state changes with `AccessibilityInfo`
- [ ] T061 [US2] Write Playwright e2e `apps/web-e2e/src/battle-play.spec.ts`: full 10-question battle on two contexts (same question and reveal on both), one time-out, a 15 s offline rejoin, a 35 s offline forfeit, and both offline → cancelled after `/sweep`
- [ ] T062 [P] [US2] Write Maestro flow `apps/mobile/.maestro/battle-background.yaml`: background the app for 10 s mid-question, return and continue, on iOS and Android

**Checkpoint**: US1 + US2 is a complete, playable guest MVP on web, iPhone and Android.

---

## Phase 5: User Story 3 - See who won and play again (Priority: P2)

**Goal**: Results screen with the same winner/tie on both devices, encouraging copy, missed flags,
and a rematch when both agree.

**Independent Test**: Finish a battle; both devices show the same result and missed flags; tap
Rematch on both and a new battle starts with new flags; if one leaves, the other is told.

### Tests for User Story 3

- [X] T063 [P] [US3] Write tests for B12 (`decideOutcome`: score, then correct count, then tie; result after the 10th reveal) and B15 (rematch only when both request; new seed, same settings, `number + 1`) in `libs/game-core/src/battle/__tests__/result.spec.ts`
- [X] T064 [P] [US3] Write handler tests for `POST /rooms/:id/rematch` and finished-room idle expiry (B16) in `supabase/functions/battle/rematch.test.ts`

### Implementation for User Story 3

- [X] T065 [US3] Implement `decideOutcome` and missed-flag lists in `libs/game-core/src/battle/outcome.ts`, and the `REQUEST_REMATCH` and finished-room `SWEEP` cases in `libs/game-core/src/battle/reducer.ts`
- [ ] T066 [US3] Implement `POST /rooms/:id/rematch` in `supabase/functions/battle/handlers.ts` and the `rematch` action in `libs/battle-client/src/store.ts`
- [ ] T067 [P] [US3] Build the web results view `apps/web/src/features/battle/ResultsScreen.tsx`: nicknames, scores, "X out of 10", winner/tie celebration (reduced motion → static badge), encouraging copy, forfeit and cancelled messages, "Flags to learn", Rematch with "Wants a rematch!" badge, Home and New battle
- [ ] T068 [P] [US3] Build the mobile results view `apps/mobile/src/features/battle/ResultsScreen.tsx` with the same behavior
- [ ] T069 [US3] Write Playwright e2e `apps/web-e2e/src/battle-results.spec.ts`: same result on both contexts, tie case via a seeded test helper, rematch starts a new battle, a friend leaving during rematch is shown

**Checkpoint**: Battles have a clear ending and quick rematch.

---

## Phase 6: User Story 4 - Host picks region and difficulty for the battle (Priority: P3)

**Goal**: The host changes region/difficulty in the waiting room; the guest sees it read-only;
questions come from the chosen pool.

**Independent Test**: As host, pick Europe / Hard; the guest sees it update; every flag and choice
in the battle is European.

### Tests for User Story 4

- [X] T070 [P] [US4] Write tests for `SET_SETTINGS` (host only; `NOT_HOST` for the guest; only while waiting or finished) and pool use for a non-World region in `libs/game-core/src/battle/__tests__/settings.spec.ts`

### Implementation for User Story 4

- [ ] T071 [US4] Implement the `SET_SETTINGS` reducer case in `libs/game-core/src/battle/reducer.ts`, `POST /rooms/:id/settings` in `supabase/functions/battle/handlers.ts` (`BAD_SETTINGS` validation) and the `setSettings` action in `libs/battle-client/src/store.ts`
- [ ] T072 [P] [US4] Add region and difficulty pickers (host editable, guest read-only with "Your friend picks") to `apps/web/src/features/battle/WaitingRoom.tsx`, reusing the solo picker components
- [ ] T073 [P] [US4] Add the same pickers to `apps/mobile/src/features/battle/WaitingRoom.tsx`
- [ ] T074 [US4] Extend `apps/web-e2e/src/battle-join.spec.ts` with a settings case: host picks Europe/Hard, guest sees it, all flags in the battle are European

**Checkpoint**: All four spec user stories work for guests.

---

## Phase 7: User Story 5 - Accounts, history and deletion (Priority: P3, from clarifications)

**Goal**: Players 13+ can create an email/password account (converting their guest session),
play immediately, save battle history and stats once confirmed, and delete the account in-app.

**Independent Test**: Sign up without the checkbox (blocked), sign up with it (playing at once,
banner shown), play a battle (not saved), confirm the email, play again (saved), view stats and
history, then delete the account (wrong password refused; right password removes everything).

### Tests for User Story 5

- [X] T075 [P] [US5] Write pgTAP tests in `supabase/tests/accounts.test.sql`: users read only their own `profiles`, `player_stats` and `battle_history`; no client INSERT/UPDATE/DELETE; deleting an `auth.users` row cascades to all account rows
- [X] T076 [P] [US5] Write handler tests in `supabase/functions/battle/account.test.ts`: `account/signup` (`AGE_NOT_CONFIRMED` without `over13`, guest conversion keeps the uid, `over13` never persisted), `password-reset` (always 200, sends only for confirmed users), `DELETE /me` (`NOT_ACCOUNT`, `WRONG_PASSWORD`, rate limit, leaves the room first), and history written at finish only for confirmed accounts, never for cancelled battles, with forfeits counted

### Implementation for User Story 5

- [X] T077 [US5] Create migration `supabase/migrations/<ts>_accounts.sql`: `profiles`, `player_stats` (CHECK `played = wins + losses + ties`) and `battle_history` per data-model.md §2, with `ON DELETE CASCADE` to `auth.users`, RLS enabled and SELECT-own policies only
- [X] T078 [US5] Implement `POST /account/signup`, `POST /account/password-reset` and `DELETE /me` (password re-check via a throwaway anon client, LEAVE any active room, `auth.admin.deleteUser`) in `supabase/functions/battle/account.ts` and register them in `supabase/functions/battle/index.ts`
- [X] T079 [US5] Implement `GET /me` (kind, nickname, `emailConfirmed`, stats, last 50 history rows) and `PUT /me/nickname` in `supabase/functions/battle/account.ts`
- [X] T080 [US5] On battle finish in `supabase/functions/battle/handlers.ts`, write `battle_history` and upsert `player_stats` in the same transaction, only for account seats whose `email_confirmed_at` is set at that moment; skip cancelled battles (FR-001d, FR-037–FR-039)
- [X] T081 [US5] Set the seat `kind` from the JWT `is_anonymous` claim and pre-fill the account nickname on create/join in `supabase/functions/battle/handlers.ts` (FR-001a, FR-036)
- [ ] T082 [US5] Add `signUp`, `logIn`, `logOut`, `resendConfirmation`, `requestPasswordReset`, `deleteAccount` (sign out, then new anonymous session) and `loadMe` to `libs/battle-client/src/auth.ts` and `libs/battle-client/src/api.ts`, with tests in `libs/battle-client/src/__tests__/auth.spec.ts`
- [ ] T083 [P] [US5] Build the web account screen `apps/web/src/app/account/page.tsx` + `apps/web/src/features/account/AccountScreen.tsx`: log in / make an account tabs, "Accounts are for players 13 and older" + required "I'm 13 or older" checkbox and "Play as a guest" link, unconfirmed-email banner with "Send again", nickname edit, stats tiles, history list, Log out, Delete my account sheet with password
- [ ] T084 [P] [US5] Build the web confirmation landing `apps/web/src/app/account/confirmed/page.tsx` and show the confirm-email banner on Home in `apps/web/src/features/solo/` start screen
- [ ] T085 [P] [US5] Build the mobile account screen `apps/mobile/app/account.tsx` + `apps/mobile/src/features/account/AccountScreen.tsx` and the confirmation route `apps/mobile/app/account/confirmed.tsx`, with the same behavior as T083–T084
- [ ] T086 [US5] Show Guest/Player badges and the "Saved to your battles" / "Confirm your email to save battles" line on results in `apps/web/src/features/battle/ResultsScreen.tsx` and `apps/mobile/src/features/battle/ResultsScreen.tsx`
- [ ] T087 [US5] Write Playwright e2e `apps/web-e2e/src/accounts.spec.ts` using Inbucket (`http://localhost:54324`): checkbox gate, play before confirming (not saved), confirm, play (saved), logged-in vs guest battle, history shows the opponent nickname and no email, delete with a wrong then right password

**Checkpoint**: Accounts work end to end; guests are unaffected.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T088 [P] Run the full quickstart.md sections 1–8 on web, the iOS simulator and the Android emulator, and fix any gaps found
- [ ] T089 [P] Accessibility pass on all battle and account screens: axe (web), VoiceOver (iOS) and TalkBack (Android) labels and announcements, 200% font scale, 48 pt targets (answers 64 pt), no color-only states
- [ ] T090 [P] Tone review of all new `battle.*` and `account.*` copy with a parent/child reader (SC-009); update `libs/kid-copy/src/messages.en.ts`
- [X] T091 [P] Anti-cheat checks from quickstart.md §7 as an automated test in `supabase/functions/battle/anticheat.test.ts` (SC-005)
- [ ] T092 [P] Update `README.md` with local Supabase setup, required env vars (names only) and the owner-supplied values (Supabase URL/keys, web domain, Apple Team ID, Android SHA-256), stressing that `supabase login` is never needed
- [ ] T093 Run `node tools/check-forbidden-deps.mjs`, `npm run lint`, `npm run typecheck` and `npm run test`; add the final `CHANGELOG.md` entries under `## [Unreleased]`

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: depends on Setup; **blocks all stories**.
- **US1 (Phase 3)**: depends on Foundational.
- **US2 (Phase 4)**: depends on US1 (players must be in a room to start).
- **US3 (Phase 5)**: depends on US2 (needs a finished battle).
- **US4 (Phase 6)**: depends on US1 only (waiting room); can run in parallel with US2/US3.
- **US5 (Phase 7)**: depends on Foundational for sign-up, login and delete; history writing
  (T080) depends on US2's finish path. Can start in parallel with US2.
- **Polish (Phase 8)**: after the stories you plan to ship.

### Within each story

Tests first (they must fail), then `game-core` reducer/helpers, then Edge Function handlers, then
`battle-client` actions, then web and mobile screens (in parallel), then e2e.

### Story completion order

```text
Setup → Foundational → US1 → US2 → US3
                         ├──→ US4
                         └──(Foundational)──→ US5 (T080 after US2)
```

## Parallel Examples

### Foundational

```text
T011 roomCode tests  |  T016 RLS pgTAP  |  T018 broadcaster  |  T019 http helpers
T022 ports/config    |  T023 auth       |  T024 api client   |  T025 clock
T028 kid-copy        |  T029 web ports  |  T030 mobile ports |  T031 offline gates
```

### User Story 1

```text
T033 reducer tests  |  T034 handler tests
then: T039 web home | T040 web waiting room | T041 web join | T042 mobile screens | T044 .well-known routes
```

### User Story 2

```text
T047 | T048 | T049 | T050 | T051 | T052   (all test files, in parallel)
then: T059 web battle screen | T060 mobile battle screen
```

### User Story 5

```text
T075 pgTAP | T076 handler tests
then: T083 web account | T084 web confirm landing | T085 mobile account
```

## Implementation Strategy

### MVP first (guest battles)

1. Phase 1 Setup, then Phase 2 Foundational.
2. Phase 3 (US1) and Phase 4 (US2): **stop and validate** with quickstart §3–§5 on web, iPhone
   and Android. This is a playable guest-only 1v1 battle.
3. Deploy: the owner adds the Supabase secrets, and `deploy-supabase.yml` pushes migrations and
   the function.

### Incremental delivery

4. US3 (results + rematch), then validate.
5. US4 (region/difficulty), then validate.
6. US5 (accounts, history, deletion), then validate quickstart §6. Universal/App Links need the
   owner's domain, Apple Team ID and Android signing fingerprint.
7. Polish.

### Notes

- Never run `supabase login`; local uses Docker and remote uses CI secrets only.
- Game rules live only in `libs/game-core`; the Edge Function and apps are thin adapters
  (Constitution II).
- Every commit goes to `staging` with a CHANGELOG entry; run `npm run test` and
  `npm run typecheck` before pushing.
