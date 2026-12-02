# Quickstart & Validation: 1v1 Flag Battle

How to prove the feature works end to end. Details live in [data-model.md](./data-model.md) and
[contracts/](./contracts/). This is a run and validation guide, not an implementation guide.

## Prerequisites

- Node 24, pnpm (pinned in the repo), Docker (for local Supabase).
- Supabase CLI available through `pnpm exec supabase` (dev dependency). **Never run `supabase
  login`**: local commands don't need it, and remote deploys use CI secrets only (research R11).
- Two browsers/profiles, or a browser plus the iOS simulator / Android emulator.

## Setup (local)

```bash
pnpm install
pnpm exec supabase start                 # local Postgres, Auth, Realtime (Docker)
pnpm exec supabase db reset              # applies supabase/migrations + seed
pnpm exec nx run supabase:bundle-core    # builds supabase/functions/_shared/game-core.js
pnpm exec supabase functions serve battle --env-file supabase/.env.local
```

Copy the local URL and anon key that `supabase start` prints into:
- `apps/web/.env.local` → `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `NEXT_PUBLIC_WEB_ORIGIN=http://localhost:3000`
- `apps/mobile/.env.local` → `EXPO_PUBLIC_SUPABASE_URL` (use your LAN IP for devices),
  `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_WEB_ORIGIN`

In local Supabase config (`supabase/config.toml`), anonymous sign-ins are enabled and email
confirmations are captured by Inbucket.

## 1. Shared logic (required gate)

```bash
pnpm exec nx test game-core        # battle guarantees B1–B18 (contracts/game-core-battle-api.md)
pnpm exec nx test battle-client    # store, version ordering, clock sync, tick scheduling
pnpm exec nx test supabase         # Edge Function handlers with in-memory repo and fake clock
pnpm exec supabase test db         # pgTAP: RLS for rooms, seats, history, stats, realtime.messages
```

Expected: all pass. B10 (no answer, pick, seed or userId before reveal) and B9 (latency clamp)
are property tests.

## 2. Boundaries

```bash
pnpm run lint && pnpm run typecheck && pnpm run test
node tools/check-forbidden-deps.mjs
```

Expected: `game-core` has no `@supabase/*` import (lint), `battle-client` doesn't import React,
and no forbidden SDKs.

## 3. Web: two players

`pnpm web`, then open `http://localhost:3000` in two browser profiles.

| Step | Expected | Covers |
|---|---|---|
| A: Battle a Friend, nickname "Ana" | Code + share link `…/join/XXXXXX` | FR-001, FR-002 |
| B: open the link | Code pre-filled; join with "Ana" | FR-002a; same nickname → "You" / "Ana" |
| C (third profile) joins the same code | "This battle is full" | FR-005, SC-004 |
| Enter a bad code 11 times in 1 minute | "Slow down" after the 10th | FR-007 |
| A changes to Europe / Hard | B sees it, read-only | FR-009, FR-010 |
| A starts | 3-2-1 on both, then the same flag and choices together | FR-013, FR-014 |
| A answers | A: "Waiting for Ana…"; B: ✓ Answered badge only | FR-020 |
| Let one question time out | Reveal on both after 20 s; 0 points | FR-017 |
| Finish 10 questions | Same result on both; missed flags listed | FR-023–FR-026 |
| Both tap Rematch | New battle, new flags | FR-027 |

Automated: `pnpm exec nx e2e web-e2e --grep battle` (Playwright, two contexts against local
Supabase, including axe checks).

## 4. Disconnects and leaving

| Step | Expected | Covers |
|---|---|---|
| B goes offline (DevTools) for 15 s, then back | A sees "lost connection…"; B rejoins at the current question, score kept | FR-028, SC-006 |
| B offline for 35 s | Battle ends; A wins; "Your friend had to leave" | FR-028 |
| Host leaves the waiting room | Guest sees "The battle was closed" and goes to Join | FR-029 |
| Guest leaves the waiting room | Host sees "<friend> left. Share the code again!"; same code still works for a new guest | FR-029a |
| Both players go offline for 35 s mid-battle, then call `/sweep` | Room closed as cancelled; returning player sees "This battle ended…"; no history rows | FR-028, B18 |
| Turn off the network, tap Battle a Friend | Friendly offline message; solo still plays | FR-033 |

## 5. Mobile (iPhone and Android)

```bash
pnpm ios       # iOS simulator
pnpm android   # Android emulator
```

- Web vs. mobile: create on web, join on the simulator/emulator by code, and play a full battle
  (FR-034).
- Background the app for 10 s mid-question, then return: it rejoins (FR-028).
- Deep link (dev): `xcrun simctl openurl booted "flagrumble://join/ABC234"` and
  `adb shell am start -a android.intent.action.VIEW -d "flagrumble://join/ABC234"` open Join
  with the code filled.
- Universal / App Links (needs a release build on the real domain with the owner's Team ID and
  signing fingerprint): tap `https://<domain>/join/<CODE>` in Notes/Messages and it opens the app.
  Then uninstall and tap again: the website Join page opens.
- Maestro: `maestro test apps/mobile/.maestro/battle-join.yaml`.

## 6. Accounts

| Step | Expected | Covers |
|---|---|---|
| Make an account without ticking "I'm 13 or older" | Create stays disabled; API call with `over13: false` → `AGE_NOT_CONFIRMED`; no user created | FR-001c |
| Make an account with the box ticked | Logged in at once; "Check your email…" banner shown | FR-001b, FR-001d |
| Play a battle before confirming | No history row and totals unchanged | FR-001d |
| Confirm via Inbucket (`http://localhost:54324`), play again | Banner gone; this battle is saved; nickname saved | FR-036, FR-037 |
| Password reset for an unconfirmed or unknown email | API returns 200; no email in Inbucket | R20 |
| Logged-in vs guest battle | Allowed; badge shows Player / Guest | FR-001a |
| After the battle, open Account | Totals +1, history lists the opponent nickname, scores, result, date; no email | FR-037, FR-038 |
| A player leaves mid-battle | Counts as a loss for the leaver, a win for the other | FR-039 |
| Log in on a second device | Same nickname pre-filled | FR-036 |
| SQL as user X: `select * from battle_history` | Only X's rows | FR-038 |
| Account → Delete my account with a wrong password | "That password didn't match"; nothing deleted | FR-040 |
| Delete with the right password (while in a waiting room) | Leaves the room; `auth.users`, `profiles`, `player_stats`, `battle_history` rows for X gone; app back in guest mode; opponent's history still shows X's nickname | FR-040 |

## 7. Anti-cheat (SC-005)

Using `curl` with player A's JWT against the local function:
- `GET /rooms/:id` during a question: there's no `answer`, `picked`, `seed` or `userId` in the JSON.
- Second `POST /answer` for the same question → `409 ALREADY_ANSWERED`.
- `POST /answer` with `clientElapsedMs: 0` sent 5 s after `showAt` → points match ≥ 4 s elapsed.
- Direct `select` on `rooms` with the anon key → 0 rows (RLS).

## 8. Cleanup (FR-006, FR-031)

`select cron.schedule(...)` jobs exist. In tests, advance time by calling `/sweep` with a fake
clock: waiting rooms over 10 min close, closed rooms over 24 h are deleted, and `battle_history`
rows remain.

## Done when

- Sections 1–2 are green in CI; sections 3–8 have been run once on web + iOS + Android.
- `CHANGELOG.md` is updated under Unreleased.
