# Implementation Plan: 1v1 Flag Battle

**Branch**: `feature/002-1v1-flag-battle` (work lands on `staging` per owner workflow) | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-1v1-flag-battle/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add real-time 1v1 battles between two friends on web and mobile (any mix of guests and
email/password accounts). Players meet only via a 6-character room code or a share link that
opens the app on iPhone/Android, or the website otherwise. Both players get the same 10 flag
questions at the same moment, and the server checks answers and scores them with a latency-fair
speed bonus. Results, rematch, 30-second reconnects, and private history/stats for logged-in
players complete the feature.

Technical approach: a pure **battle reducer in `game-core`** (same rules as solo) runs inside a
single **Supabase Edge Function** that is the only writer of battle state. State is
deadline-driven: clients ask the server to `tick` when a deadline passes, and the server re-checks
its own clock. Questions are scheduled at future server times, and clients align with an
NTP-style clock offset. Sanitized, seat-neutral snapshots go out over **private Realtime
Broadcast channels** protected by RLS. Guests use **Supabase anonymous sign-in**, so every table
is protected by `auth.uid()` RLS. A new **`battle-client`** library holds the networking, shared
by both apps. Supabase is configured only through env vars and CI secrets, never `supabase login`.

## Technical Context

**Language/Version**: TypeScript ~6.0, `strict` + `noUncheckedIndexedAccess` +
`exactOptionalPropertyTypes` (existing `tsconfig.base.json`); Node 24 tooling; Deno (Supabase Edge
Runtime) for the `battle` function; SQL (Postgres 15+) for migrations.

**Primary Dependencies**: Existing: Nx 24, Next.js 16, Expo SDK 56 + Expo Router, `obscenity`,
esbuild. New: `@supabase/supabase-js` v2 (in `battle-client` only); `supabase` CLI (dev
dependency, local + CI); `@react-native-async-storage/async-storage` (already in mobile) for the
mobile auth session; Supabase extensions `pg_cron`, `pg_net`, `supabase_vault`.

**Storage**: Supabase Postgres. Tables `rooms` (state JSONB + version), `room_seats`,
`battle_answers`, `join_attempts`, and account tables `profiles`, `player_stats`,
`battle_history`. RLS is on for all tables. Rooms and battles are deleted 24 h after close;
history is kept for accounts. The device keeps the existing local profile and Supabase session.

**Testing**: Vitest + fast-check (`game-core` battle guarantees B1–B17, `battle-client`,
function handlers with an in-memory repo); pgTAP via `supabase test db` (RLS); Playwright
two-context e2e against local Supabase + axe; jest-expo + Maestro flows on iOS simulator and
Android emulator.

**Target Platform**: Evergreen browsers (web, Railway-hosted Next.js); iOS 16+ and Android 8+
(Expo); Supabase Cloud (Edge Functions, Realtime, Auth, Postgres).

**Project Type**: Nx monorepo: 2 apps + shared libs + a new `supabase/` backend project.

**Performance Goals**: Question and reveal shown within 1 s on both devices in ≥ 95% of questions
(SC-002; target < 150 ms skew via clock sync); answer → reveal broadcast p95 < 500 ms; home →
first question < 60 s (SC-001).

**Constraints**: Server-authoritative (FR-019); no answer, pick, seed or user id in snapshots
before reveal; latency allowance ≤ 1 s (FR-018a); no chat or free text beyond nicknames
(FR-030); no secrets in the repo; only the anon key ships in apps; solo stays fully offline and
unaffected; no ads or trackers (no Firebase/Branch for links).

**Scale/Scope**: Casual friends-and-family use: up to ~hundreds of concurrent rooms, 2 players
each, ~12 heartbeats/min per player, ~1 function call per answer/tick. That's well within Supabase
free/pro limits. About 6 new screens per app.

No **NEEDS CLARIFICATION** items remain; all are resolved in [research.md](./research.md) (R1–R17).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | How this plan complies | Pre | Post |
|---|-----------|------------------------|-----|------|
| I | Nx monorepo, strict TS | New `libs/battle-client` (`scope:shared`, `type:client`) and `supabase` Nx project; all strict; module-boundary rules: `type:core` must not depend on `type:client`; apps may use both. | ✅ | ✅ |
| II | Shared game core | Room codes, battle reducer, latency clamp, winner/tie, forfeit, rematch, snapshot sanitizer all in `game-core/battle` (pure, `now` + `Rng` injected). The Edge Function and apps are thin adapters. `game-core` stays free of Supabase (lint). | ✅ | ✅ |
| III | Kid-first safety & privacy (NON-NEGOTIABLE) | ✅ No chat or free text (FR-030); invite-only codes/links, no lobbies or profiles (FR-004); no ads or trackers (deep links without SDKs); guests share nickname only; email never shown to others; RLS. **❌ Email + password accounts conflict with "the only personal data collected from a player MUST be a nickname".** | ❌ | ❌ (pending amendment) |
| IV | Supabase backend & realtime | Supabase Auth (anonymous + email), Postgres + RLS on every table, Realtime private channels, versioned migrations in `supabase/migrations`; backend authoritative for timing and scoring. | ✅ | ✅ |
| V | Offline-capable solo | Battle routes are online-only and excluded from precache; missing network or env → friendly message; the solo code path makes no Supabase calls; `battle-client` is lazy-loaded. | ✅ | ✅ |
| VI | Accessible for kids | Reuses solo components (64 pt answers, ring timer); icon + words for answered/away/results; announcements for every state change; axe gate on new screens. | ✅ | ✅ |
| VII | Tested game logic (NON-NEGOTIABLE) | B1–B17 unit/property tests with injected clock and seed; handler tests; pgTAP RLS tests; all in CI. | ✅ | ✅ |
| VIII | Git discipline | Conventional Commits (`feat(game-core): …`, `feat(supabase): …`); CHANGELOG entry per commit; owner's workflow commits to `staging` (trunk-exempt). | ✅ | ✅ |

**Result**: ❌ **BLOCKED on Principle III** until the constitution is amended. Every other gate
passes. Design artifacts are complete and assume the amendment below. **Do not start
`/speckit-implement` on account features (FR-001b, FR-036–FR-039) until the amendment is
merged.** Guest-only battles (Stories 1–4) comply today and could ship first.

**Required amendment** (run `/speckit-constitution`; MAJOR → v2.0.0, because a NON-NEGOTIABLE rule
is redefined):
- Audience: "Flag Rumble is played by kids and adults."
- Personal data: guests share only a nickname. Optional accounts may collect an email and
  password, used only to sign in, never shown to other players, and never used for marketing.
  No location, photos, contacts or precise age, ever.
- Everything else in III stays as is (no ads/trackers, no open chat, invite-only, no
  discoverable profiles, anonymous aggregate analytics only).

## Project Structure

### Documentation (this feature)

```text
specs/002-1v1-flag-battle/
├── plan.md              # This file
├── research.md          # Phase 0 decisions R1–R17
├── data-model.md        # Domain state, DB tables, RLS, state machines
├── quickstart.md        # Validation guide
├── contracts/
│   ├── game-core-battle-api.md  # Pure battle API + guarantees B1–B17
│   ├── battle-api.md            # Edge Function routes, errors, RPC, authorization
│   ├── realtime-events.md       # Private channel, RoomSnapshot v1, client rules
│   └── ui-screens.md            # Routes, deep links, screens, copy, a11y
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks; not created here)
```

### Source Code (repository root)

```text
libs/
├── game-core/src/battle/          # NEW: pure battle engine (no Supabase)
│   ├── constants.ts  types.ts  roomCode.ts  latency.ts  outcome.ts
│   ├── reducer.ts    snapshot.ts index.ts
│   └── __tests__/                 # B1–B17 unit + fast-check property tests
├── battle-client/                 # NEW: shared networking (supabase-js), no React
│   └── src/
│       ├── config.ts              # reads injected env; "battle unavailable" when missing
│       ├── auth.ts                # anonymous sign-in, email/password, guest→account upgrade
│       ├── api.ts                 # typed calls to /functions/v1/battle (contracts/battle-api.md)
│       ├── clock.ts               # /sync offset + RTT echo
│       ├── channel.ts             # private Realtime channel, version ordering
│       ├── store.ts               # createBattleStore(): observable state, tick scheduler, heartbeat
│       ├── ports.ts               # Storage + Lifecycle ports (injected by apps)
│       └── __tests__/
├── kid-copy/src/messages.en.ts    # + battle.* and account.* families, banned-words test extended
└── flag-data/                     # unchanged

supabase/                          # NEW Nx project "supabase"
├── config.toml                    # anonymous sign-ins on, email confirm on, realtime private
├── migrations/
│   ├── <ts>_battle_tables.sql     # rooms, room_seats, battle_answers, join_attempts + RLS
│   ├── <ts>_accounts.sql          # profiles, player_stats, battle_history + RLS
│   ├── <ts>_realtime_auth.sql     # realtime.messages policy, is_room_member(), touch_seat()
│   └── <ts>_cron.sql              # pg_cron sweep (pg_net + vault secret), cleanup
├── functions/
│   ├── _shared/game-core.js       # GENERATED by nx run supabase:bundle-core (gitignored)
│   └── battle/
│       ├── index.ts               # Deno.serve router → handlers
│       ├── handlers.ts            # create/join/state/settings/start/answer/tick/rematch/leave/sync/me/sweep
│       ├── repo.ts                # BattleRepo port + Postgres impl (version-checked writes)
│       ├── broadcast.ts           # Realtime broadcast via service role
│       └── handlers.test.ts       # Vitest with in-memory repo + fake clock
├── tests/rls.test.sql             # pgTAP
├── project.json                   # targets: bundle-core, test, db-test, serve
└── .env.example                   # names only, no values

apps/web/src/
├── app/battle/page.tsx  app/battle/[roomId]/page.tsx
├── app/join/page.tsx    app/join/[code]/page.tsx   app/account/page.tsx
├── app/.well-known/apple-app-site-association/route.ts
├── app/.well-known/assetlinks.json/route.ts
├── features/battle/               # useBattle hook, Waiting/Join/Battle/Results screens
├── features/account/              # Account screen
└── platform/battle.ts             # web Storage/Lifecycle ports, env wiring

apps/mobile/
├── app.config.ts                  # replaces app.json: associatedDomains + intentFilters from env
├── app/battle/index.tsx  app/battle/[roomId].tsx
├── app/join/index.tsx    app/join/[code].tsx      app/account.tsx
├── src/features/battle/  src/features/account/
├── src/platform/battle.ts         # AsyncStorage + AppState ports
└── .maestro/battle-join.yaml

apps/web-e2e/src/battle.spec.ts    # two-context Playwright
.github/workflows/ci.yml           # + local Supabase job (db tests + e2e battle)
.github/workflows/deploy-supabase.yml  # db push + functions deploy via secrets (no login)
```

**Structure Decision**: Keep the Nx layout from feature 001 and add one shared library
(`battle-client`, `type:client`) and one backend project (`supabase`). The Edge Function
consumes `game-core` through an esbuild bundle (R10) so Deno never resolves workspace paths.
Module boundaries: `type:core` → `type:data` only; `type:client` → `type:core`, `type:data`;
`type:app` → any. A lint rule forbids `@supabase/*` imports outside `battle-client` and
`supabase/`.

## Complexity Tracking

| Violation / Addition | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| **Principle III: email collected for accounts** (blocking; needs constitution v2.0.0) | Owner decision in clarification: audience is kids and adults; logged-in players with email/password and saved history (FR-001b, FR-036–FR-039) | Guest-only (current constitution): rejected by the owner. Parent-held accounts: not chosen. Mitigation: email is used for sign-in only, never shown or shared, and guests remain nickname-only. |
| New `battle-client` library | Both apps need the same protocol, clock sync, ordering and heartbeat logic | Per-app networking code would duplicate the protocol (violates II's spirit and doubles test effort) |
| New `supabase` Nx project + generated `game-core` bundle | Server must run the same rules as clients (II, IV) | SQL re-implementation duplicates the rules; a separate Node server adds a second backend |
| Deadline/tick model instead of server timers | Edge Functions can't hold timers | pg_cron per-second polling is too coarse; a long-running worker means more infrastructure |
| Accepted risk: modified client can identify the flag (R17) | Inherent to drawing a flag on the device | Server-rendered obfuscated images are heavy, break bundled assets and still don't fully prevent it |
