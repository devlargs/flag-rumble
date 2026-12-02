# Research: 1v1 Flag Battle

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-12-02

Each entry: **Decision**, **Rationale**, **Alternatives considered**.

---

## R1. Where the authoritative battle logic runs

**Decision**: A single Supabase **Edge Function** (`battle`, Deno) is the only writer of battle
state. It loads the room from Postgres, applies a pure **battle reducer from `game-core`** with the
server's `now` and a seeded RNG, saves the result with an optimistic-concurrency `version` check,
and broadcasts a sanitized snapshot. Clients never write battle tables directly.

**Rationale**: Constitution II requires one TypeScript rule set shared by solo and multiplayer.
Constitution IV requires the backend to be authoritative. Edge Functions run TypeScript, so the
same `game-core` code that is unit-tested in Vitest runs on the server. Optimistic concurrency
(`UPDATE … WHERE version = $n`) makes simultaneous answers from both players safe without
long-held locks.

**Alternatives considered**:
- *PL/pgSQL RPC functions*: fast and transactional, but they would re-implement question
  generation and scoring in SQL, which duplicates the rules (violates II).
- *Client-hosted (host device is authority)*: easy to cheat and breaks when the host
  disconnects (violates IV and FR-019).
- *A separate Node game server (e.g. on Railway)*: more infrastructure to run, and a second
  backend next to Supabase. Rejected to keep the stack small.

## R2. Advancing questions without a long-running server

**Decision**: **Deadline-driven state.** Every phase stores its server-time deadlines
(`showAt`, `closesAt`, `revealEndsAt`). Transitions happen when:
1. an `answer` call makes both players answered (the question closes immediately), or
2. either client calls `tick` once its local copy of a deadline has passed. The server checks
   `now >= deadline` and advances. The call is idempotent, so duplicate ticks are no-ops.

A `pg_cron` sweeper runs every minute as a backstop for rooms where both clients are gone
(expiry, forfeits, cleanup).

**Rationale**: Edge Functions are request-scoped and can't hold timers. Each client already runs
a ticker for the countdown UI, so letting it ask the server to advance costs nothing extra. The
server never trusts the client's opinion of time; it only re-checks its own clock.

**Alternatives considered**:
- *pg_cron every second*: pg_cron's minimum interval is too coarse for exact 20 s and 3 s timers,
  and polling every room is wasteful.
- *Supabase Queues with delayed messages*: workable, but it's another moving part and still
  needs a worker to consume messages.

## R3. Starting questions at the same moment on both devices (FR-014, SC-002)

**Decision**: The server schedules every question **in the future**: `showAt = now + 600 ms`
(after the 3-2-1 countdown for Q1, after the 3 s reveal otherwise). Clients estimate their
offset from the server clock using an NTP-style `sync` call (3 samples; keep the one with the
lowest round-trip time), and render the flag when `serverNow() >= showAt`.

**Rationale**: Broadcasting "show now" reaches the two devices at different times. A shared
future timestamp plus clock-offset correction lines both devices up to within the offset error,
typically under 100 ms, which comfortably meets the 1 s target.

**Alternatives considered**: render on message arrival (skew equals the difference in network
delay, often over 1 s on mobile); trust device clocks (they can be minutes off).

## R4. Latency-fair speed bonus (FR-018a)

**Decision**: A pure `game-core` function sets the elapsed time used for scoring:

```
serverElapsed = receivedAt − showAt                (server clock)
allowance     = min(seat.rttMs, 1000)
floor         = max(0, serverElapsed − allowance)
elapsedUsed   = clamp(clientElapsedMs, floor, serverElapsed)
late          = receivedAt > closesAt + allowance  → counts as not answered
```

`seat.rttMs` is measured **by the server**. The `sync` endpoint returns a signed nonce with the
server time. The client echoes it straight back, and the server records `now − nonceTime`. The
median of the last 3 samples is stored on the seat.

**Rationale**: The client's own see-to-tap time is the fair measure, but the server bounds it.
The client cannot claim a time shorter than the server-observed time minus at most 1 s, so the
most a tampered client can gain is 1 s, about 5 bonus points. A client that inflates its RTT is
still capped at 1 s.

**Alternatives considered**: server-clock-only timing (penalizes slow connections, which the owner
rejected); trust the client time fully (trivially cheatable, violates FR-019).

## R5. Realtime transport and hiding the correct answer

**Decision**: **Supabase Realtime Broadcast on private channels** (`battle:<roomId>`), with
Realtime Authorization. An RLS policy on `realtime.messages` only lets a user join the topic of a
room where they hold a seat. The Edge Function broadcasts a **sanitized `RoomSnapshot`**: the
correct answer, opponent picks and seeds are omitted until the reveal. Clients load the current
snapshot with `GET state` on join, rejoin and resume, then apply broadcasts in order of their
`version`. **Presence** on the same channel drives the "friend lost connection…" hint in the UI
only. Authoritative connection state comes from heartbeats (R7).

**Rationale**: Postgres Changes would stream raw rows, and hiding the answer would need per-column
security plus extra views. Broadcast lets the server send exactly the view each player may see.
Private channels with RLS meet FR-032.

**Alternatives considered**: Postgres Changes on a sanitized view (Realtime doesn't support views
well, and it would mean more RLS surface); public broadcast channels (anyone who knew a room ID
could listen).

## R6. Identity: guests, accounts and upgrading

**Decision**:
- **Guests** use **Supabase anonymous sign-in** (`signInAnonymously`), so each device gets an
  `auth.uid()` and the JWT has `is_anonymous = true`. There's no email or password, and the
  session persists on the device.
- **Accounts** use Supabase Auth **email + password** (sign up, log in, log out, reset password
  by email). Email confirmation is on.
- **Guest → account**: a guest who signs up converts their anonymous user (`updateUser({ email,
  password })`), so in-progress room membership keeps the same `uid`.
- A `profiles` row (nickname) exists only for non-anonymous users. Guest nicknames live in the
  seat and in the existing local `Profile`.

**Rationale**: One identity model (`auth.uid()`) covers RLS for both kinds of player (FR-032).
Anonymous sign-in gives guests protected sessions without personal data (FR-001). Converting a
guest in place avoids orphaned seats.

**Alternatives considered**: custom device tokens for guests (would mean building our own auth
and RLS story); requiring accounts for everyone (contradicts FR-001b).

## R7. Disconnects, rejoin and the 30-second grace (FR-028)

**Decision**: Clients send a `heartbeat` every 5 s through a cheap `SECURITY DEFINER` Postgres RPC
(`touch_seat(room_id)`) that only updates `last_seen_at` for the caller's own seat. The battle
reducer treats a seat as **away** when `now − lastSeenAt > 10 s` (the peer is shown "lost
connection…") and **forfeited** when it is over 30 s. Forfeits are applied on the next `tick` or
`answer` from the other player, or by the minute sweeper. On resume (app foreground, page
visibility, reconnect), the client calls `GET state` and re-subscribes. If the seat is not
forfeited, the player continues at the current question with their score intact. Questions
missed while away were already closed as unanswered.

**Rationale**: Presence alone isn't readable from Edge Functions and flickers on mobile.
Heartbeats are explicit, server-timestamped and cheap: about 12 calls per minute per player,
handled by Postgres without an Edge Function cold start.

**Alternatives considered**: presence-driven forfeits (not authoritative, and spoofable from the
client); forfeiting on the first missed heartbeat (too harsh on mobile networks).

## R8. Room codes and anti-guessing (FR-002, FR-003, FR-007)

**Decision**: Codes are 6 characters from the 31-symbol alphabet `ABCDEFGHJKMNPQRSTUVWXYZ23456789`
(no 0/O, 1/I/L), about 887 million combinations, generated by `game-core` from an injected RNG.
The server uses crypto-backed randomness. A partial unique index on `rooms(code) WHERE status IN
('waiting','playing','finished')` guarantees uniqueness among live rooms, with up to 5 retries on
collision. Failed joins are recorded in `join_attempts(user_id, at)`; more than 10 failures in 60 s
returns `RATE_LIMITED` with a friendly "Slow down" message. Supabase's own anonymous sign-in rate
limit (per IP) also stops anyone farming new guest identities.

**Rationale**: Short, speakable codes for kids (SC-007). With at most a few hundred live rooms,
a guess succeeds with probability below 10⁻⁶ per attempt, and the 10 per minute limit makes
brute force impractical.

## R9. Share links and deep links on iPhone and Android (FR-002a)

**Decision**: Share links take the form `https://<web-origin>/join/<CODE>`.
- **Web**: a Next.js route `app/join/[code]/page.tsx` pre-fills the code.
- **iPhone (Universal Links)**: `ios.associatedDomains: ["applinks:<web-origin-host>"]` in
  `app.json`. The web app serves `/.well-known/apple-app-site-association` (Next route handler,
  `application/json`, no redirect) with `appID = <TEAM_ID>.app.flagrumble.mobile` and path
  `/join/*`.
- **Android (App Links)**: an `android.intentFilters` entry with `autoVerify: true`, scheme
  `https`, host `<web-origin-host>`, `pathPrefix: /join`. The web app serves
  `/.well-known/assetlinks.json` with the release signing SHA-256 fingerprint(s).
- **Expo Router** maps `/join/[code]` to `app/join/[code].tsx`, so the same path works in the
  app. The existing `flagrumble://join/<CODE>` scheme stays as a dev fallback.
- The web origin, Apple Team ID and Android SHA-256 fingerprint come from env/CI secrets (owner
  supplies them, just like the Supabase keys).

**Rationale**: One normal HTTPS link works everywhere. It opens the app when installed and the
website otherwise, which is exactly what the owner chose.

**Alternatives considered**: Firebase Dynamic Links (shut down, and a tracking SDK);
`flagrumble://` scheme only (fails when the app isn't installed and is blocked in many chat apps).

## R10. Sharing `game-core` with Deno Edge Functions

**Decision**: An Nx target `supabase:bundle-core` uses **esbuild** (already a dev dependency) to
bundle `libs/game-core` + `libs/flag-data` (including `countries.json`) + `obscenity` into
`supabase/functions/_shared/game-core.js` (ESM, platform `neutral`). The battle function imports
only that bundle. The bundle is generated, gitignored, and built in CI before deploy and before
`supabase functions serve` locally.

**Rationale**: Deno's resolution of TS path aliases and JSON imports across the monorepo is
fragile. A single pre-built ESM file is deterministic and keeps Edge Functions free of workspace
config.

**Alternatives considered**: Deno import maps pointing into `libs/` (breaks on JSON imports and
`paths`); publishing game-core to npm (unnecessary overhead for a private app).

## R11. Supabase setup without `supabase login` (spec Assumptions)

**Decision**:
- **Local dev**: `supabase start` (Docker) and `supabase functions serve` need no account login.
- **Remote deploy (CI only)**: GitHub Actions job `deploy-supabase` runs on push to `staging`
  (and later `main`) with secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF` and
  `SUPABASE_DB_PASSWORD`. The CLI reads the token from the environment, so there's no interactive
  login. Steps: `supabase link --project-ref`, `supabase db push`, `nx run supabase:bundle-core`,
  `supabase functions deploy battle`. The job is skipped while the secrets are absent.
- **Client config**: `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` (web, Railway
  env) and `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` (EAS env). The service-role
  key exists only inside Edge Functions (injected by Supabase) and is never committed.
- If the public env vars are missing, battle entry points show the "need internet" style message
  and solo play is unaffected (FR-033).

## R12. Shared client SDK

**Decision**: A new library `libs/battle-client` (tags `scope:shared`, `type:client`) wraps
`@supabase/supabase-js`. It provides a typed API client for the Edge Function, Realtime channel
subscription with version ordering, clock sync and RTT echo, a heartbeat loop, and
`createBattleStore()`, a framework-agnostic observable store that both apps consume through a
small `useBattle` hook. Storage and app-lifecycle signals are injected (`localStorage` /
`visibilitychange` on web; AsyncStorage / `AppState` on mobile).

**Rationale**: It keeps networking out of `game-core` (II), avoids duplicating protocol code in
two apps, and stays testable with a fake transport.

## R13. Accounts: history and stats storage (FR-036–FR-039)

**Decision**: When a battle finishes, the function writes one `battle_history` row per
**logged-in** seat (opponent nickname snapshot, own/opponent score, result, ended_at) and upserts
`player_stats` with `played/wins/losses/ties` in the same transaction as the final state.
Forfeits count. RLS: `user_id = auth.uid()` for SELECT only; there's no client write path.
Neither table stores the opponent's `user_id` or email.

**Rationale**: History must outlive the 24-hour cleanup of rooms and battles (FR-031). Storing a
nickname snapshot instead of a foreign key avoids exposing the opponent's account (FR-038).

## R14. Data retention and cleanup (FR-006, FR-031)

**Decision**: A `pg_cron` job (`battle_sweep`, every minute) calls the `battle` function's
`sweep` route with a shared secret. The sweep:
- expires `waiting` rooms older than 10 min,
- closes `finished` rooms idle for over 10 min,
- applies overdue forfeits and deadlines,
- hard-deletes `closed` rooms (cascading to seats, battles and answers) 24 h after close.

A nightly job deletes `join_attempts` older than 1 day.

## R15. Testing strategy

**Decision**:
- **`game-core` battle module** (Vitest + fast-check, deterministic): reducer transitions,
  identical questions for both seats, no repeated flags, first answer final, close on both
  answered or deadline, latency clamp (FR-018a), winner and tie-breaks, forfeits, rematch,
  sanitizer never leaking the answer before the reveal, and room-code alphabet.
- **Edge Function handlers**: written against a `BattleRepo` port, unit-tested in Vitest with an
  in-memory repo, a fake clock and a fake broadcaster (authorization, version conflicts, rate
  limits, error codes).
- **Database**: pgTAP tests (`supabase test db`) for RLS. A user can't read another room's
  seats, history or stats, and can't select battle tables directly. Run in CI against local
  Supabase.
- **E2E**: Playwright with two browser contexts against local Supabase, covering the full battle,
  a full room, a bad code, a disconnect and rejoin, and a rematch. Mobile gets Maestro flows on
  the iOS simulator and Android emulator for join via link and backgrounding during a battle.

## R16. Constitution check for accounts (resolved)

**Finding**: Constitution v1.0.0 Principle III allowed only a nickname as personal data. The owner
amended it to **v2.0.0** (2026-12-02): guests are nickname-only, while optional accounts may hold an
email and password used only to sign in. That email is never shown to others, and account data
must be deleted with the account.

**Decision**: The design matches v2.0.0. Email lives only in Supabase Auth, never in app tables,
snapshots or history. Account deletion is in-app (R18), accounts are 13+ (R19), and guests keep
working with no personal data.

## R17. Accepted limit: the device knows which flag it draws

**Finding**: To draw a question, the device must receive the flag (as a country code for a
bundled SVG, or as image data). A modified app could therefore work out the right choice before
answering. That's inherent to every client-rendered flag quiz.

**Decision**: Accept it, with these mitigations. The flag is only sent ≤ 600 ms before it's shown,
future questions and the seed are never sent, the API has no "correct" field before the reveal
(SC-005 is tested against the API), and the speed clamp (R4) stops impossible times. Battles are
invite-only between people who know each other, so the risk is low.

**Alternatives considered**: sending rasterized, noise-perturbed flag images from the server
(heavy, hurts offline-bundled assets and accessibility, and is still matchable); dropping the
speed bonus (doesn't address it).

## R18. In-app account deletion (FR-040)

**Decision**: The `battle` function exposes `DELETE /me` with body `{ password }`:
1. It rejects anonymous callers (`NOT_ACCOUNT`).
2. It re-verifies the password by calling GoTrue `signInWithPassword(email, password)` with a
   throwaway anon client (the email comes from the caller's verified JWT, never the body). A failure
   returns `WRONG_PASSWORD`, with a rate limit of 5 attempts per 10 min.
3. If the caller holds a seat in a non-closed room, it applies `LEAVE` first (a forfeit if
   playing, per FR-040's edge case).
4. It calls `auth.admin.deleteUser(uid)` with the service role. `ON DELETE CASCADE` on
   `profiles`, `player_stats`, `battle_history`, `room_seats` and `join_attempts` removes all
   linked rows in the same operation.
5. The client signs out and starts a fresh anonymous session, so the player can keep playing as
   a guest.

Other players' `battle_history` rows hold only a nickname snapshot, so they're unaffected.

**Rationale**: This meets constitution III (data deleted with the account) and the App Store and
Google Play in-app deletion rules, with a password check against accidental deletion on a shared
device.

**Alternatives considered**: a 7-day grace period or deletion by email request (both rejected by
the owner in clarification).

## R19. 13+ account gate without storing age (FR-001c)

**Decision**: Sign-up goes through the function, `POST /account/signup` with
`{ email, password, nickname, over13: true }`. The function returns `AGE_NOT_CONFIRMED` unless
`over13 === true`, then validates the nickname. With the **caller's** JWT it:
- **anonymous caller** (normal case): calls `auth.updateUser({ email, password })`. This converts
  the guest in place (R6), keeps the same `uid` and sends the confirmation email.
- **no session**: calls `auth.signUp({ email, password })`.

The function then inserts `profiles(nickname)`. `over13` is never written anywhere: not to user
metadata, a table or logs.

**Rationale**: The check is enforced server-side, not just in the UI. No age data is stored
(constitution III forbids precise age).

**Alternatives considered**: a Supabase "before user created" auth hook reading user metadata
(that would persist `over13` in `raw_user_meta_data`); client-only checkbox (bypassable).

## R20. Play before email confirmation (FR-001d)

**Decision**:
- Supabase Auth setting: **"Allow unverified email sign-ins" on** (email confirmation enabled,
  but sessions are issued before confirmation). The confirmation link opens
  `https://<web-origin>/account/confirmed`, which is also deep-linked into the app (same
  Universal Link / App Link setup as R9, path `/account/*`).
- History and stats: at battle finish, the function writes `battle_history` and `player_stats`
  only for account seats whose `auth.users.email_confirmed_at IS NOT NULL` **at that moment**,
  read via the service role. Earlier battles are never back-filled.
- Banner: shown while `session.user.email_confirmed_at` is null, with "Send again" calling
  `auth.resend({ type: 'signup', email })`.
- Password reset goes through the function, `POST /account/password-reset` with `{ email }`. It
  sends a reset email only if that user exists **and** is confirmed, and always answers `200` so
  it never reveals whether an email has an account.

## R21. Both players gone (FR-028 cancelled battles)

**Decision**: When both seats are away for more than 30 s during `playing`, the reducer moves the
battle to `finished` with `result.reason = 'cancelled'`, `outcome = null`, and the room to
`closed` (`closedReason: 'cancelled'`). The minute sweep detects this, since neither client can
send a tick. Cancelled battles write no history or stats. A player who returns gets `GET state`
with `status: 'closed'`, `closedReason: 'cancelled'`, and sees "This battle ended. Start a new one?"

**Note**: With a 1-minute sweep, the cancellation is applied 30–90 s after the second drop. That's
fine because nobody is watching, and if one player returns before the sweep they rejoin normally,
as long as their own 30 s haven't run out while the other is still present. Order of checks in
`TICK`/`SWEEP`: if both are away for more than 30 s, cancel; otherwise, if one is, forfeit.

## R22. Guest leaves the waiting room (FR-029a)

**Decision**: Guest `LEAVE` (or guest heartbeat lost for more than 30 s) while `waiting` frees the
guest seat and deletes that `room_seats` row. The guest's Realtime access ends because the
`realtime.messages` policy checks membership on join, and the client unsubscribes. The room
resets `expiresAt = now + 10 min`. The code stays the same, and the host's snapshot carries
`lastEvent: { type: 'guestLeft', nickname }` so the UI can say "<friend> left. Share the code
again!".
