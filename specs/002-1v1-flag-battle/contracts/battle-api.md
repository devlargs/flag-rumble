# Contract: `battle` Edge Function and RPCs

Base URL: `${SUPABASE_URL}/functions/v1/battle`. Every request carries the user's Supabase JWT
(`Authorization: Bearer <access_token>`): a guest uses an anonymous session, an account a normal
session. Requests without a valid JWT → `401`. Bodies are JSON. A shared `zod`-free validator
lives in `battle-client` and the function (hand-written type guards, so no extra dependency).

Every successful mutating call returns `{ snapshot: RoomSnapshot }` (the caller's view). The
same state change is broadcast to the room channel (see [realtime-events.md](./realtime-events.md)).

## Routes

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `POST /rooms` | `{ nickname }` | `201 { snapshot, code, shareUrl }` | `BAD_NICKNAME` |
| `POST /rooms/join` | `{ code, nickname }` | `200 { snapshot }`; an existing member gets their seat back (rejoin) | `NOT_FOUND`, `ROOM_FULL`, `ROOM_CLOSED`, `BAD_NICKNAME`, `RATE_LIMITED` |
| `GET /rooms/:id` | — | `200 { snapshot, serverNow }` | `NOT_MEMBER`, `NOT_FOUND` |
| `POST /rooms/:id/settings` | `{ region, difficulty }` | `200` | `NOT_HOST`, `WRONG_PHASE`, `BAD_SETTINGS` |
| `POST /rooms/:id/start` | — | `200` | `NOT_HOST`, `NEEDS_GUEST`, `WRONG_PHASE` |
| `POST /rooms/:id/answer` | `{ questionIndex, code, clientElapsedMs }` | `200 { snapshot, accepted: boolean }` (`accepted: false` = late) | `ALREADY_ANSWERED`, `QUESTION_CLOSED`, `BAD_CHOICE`, `WRONG_PHASE` |
| `POST /rooms/:id/tick` | `{ version }` | `200` (no-op if nothing is due) | `NOT_MEMBER` |
| `POST /rooms/:id/rematch` | — | `200` | `WRONG_PHASE` |
| `POST /rooms/:id/leave` | — | `200` | — (idempotent) |
| `GET /sync` | — | `200 { serverNow, nonce }` | — |
| `POST /sync/echo` | `{ roomId?, nonce }` | `200 { serverNow, rttMs }`; stores the RTT on the caller's seat | `BAD_NONCE` |
| `GET /me` | — | `200 { kind, nickname?, stats?, history? }` (accounts: stats + last 50 battles) | — |
| `PUT /me/nickname` | `{ nickname }` | `200` (accounts only) | `BAD_NICKNAME`, `NOT_ACCOUNT` |
| `POST /account/signup` | `{ email, password, nickname, over13: true }` | `201 { needsConfirmation: true }`; converts the caller's guest session in place when anonymous (R19) | `AGE_NOT_CONFIRMED`, `BAD_NICKNAME`, `WEAK_PASSWORD`, `EMAIL_TAKEN` |
| `POST /account/password-reset` | `{ email }` | always `200` (sends only for an existing, confirmed account) (R20) | — |
| `DELETE /me` | `{ password }` | `204`; leaves any room first, then deletes the account and all linked data (R18) | `NOT_ACCOUNT`, `WRONG_PASSWORD`, `RATE_LIMITED` |
| `POST /sweep` | — (header `x-sweep-secret`) | `200 { processed }` | `403` |

`nonce` = `base64(serverNow).HMAC-SHA256(secret)`. It's valid for 5 s and single use.

## Error envelope

```json
{ "error": { "code": "ROOM_FULL" } }
```

| Code | HTTP | Kid-friendly copy id (`kid-copy`) |
|---|---|---|
| `NOT_FOUND` / `ROOM_CLOSED` | 404 / 410 | `battle.join.notFound` — "We can't find that battle. Check the code!" |
| `ROOM_FULL` | 409 | `battle.join.full` — "This battle is full" |
| `RATE_LIMITED` | 429 | `battle.join.slowDown` / `account.slowDown` |
| `AGE_NOT_CONFIRMED` | 422 | `account.signup.over13` — "Accounts are for players 13 and older" |
| `WRONG_PASSWORD` | 403 | `account.delete.wrongPassword` — "That password didn't match" |
| `WEAK_PASSWORD` / `EMAIL_TAKEN` | 422 / 409 | `account.signup.weakPassword` / `account.signup.emailTaken` |
| `BAD_NICKNAME` | 422 | same message as solo |
| `NOT_HOST`, `NEEDS_GUEST`, `WRONG_PHASE`, `ALREADY_ANSWERED`, `QUESTION_CLOSED`, `BAD_CHOICE`, `BAD_SETTINGS`, `NOT_MEMBER`, `NOT_ACCOUNT`, `BAD_NONCE` | 403/409/422 | none (the UI prevents these; they're logged) |
| `VERSION_CONFLICT` | — | never returned: the function retries up to 3 times internally |
| network / 5xx | — | `battle.offline` — "You need internet to battle. You can still play solo!" |

## Postgres RPC

`touch_seat(p_room_id uuid) returns void`: the heartbeat, called every 5 s via
`supabase.rpc('touch_seat', …)`. It does nothing for non-members. See data-model §2.

## Authorization rules (all enforced server-side)

- A caller acts only as the seat whose `user_id = auth.uid()` (FR-032); `role` is never taken
  from the body.
- `GET /me`, `PUT /me/nickname` and `DELETE /me` only touch the caller's own rows (FR-038, FR-040); the email used for re-authentication comes from the caller's JWT, never the body.
- `GET /me` returns `emailConfirmed: boolean`; history/stats are written only for confirmed accounts (FR-001d).
- The response never includes another user's `user_id` or email.
- `/sweep` only accepts the secret from `pg_cron` (stored in Supabase Vault).
