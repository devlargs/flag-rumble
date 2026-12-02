# Data Model: 1v1 Flag Battle

**Feature**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

There are two layers:
1. **Domain state** (`game-core`, pure TypeScript): what the battle reducer operates on.
2. **Persistence** (Supabase Postgres, versioned migrations in `supabase/migrations/`): how that
   state and the account data are stored and protected.

All times are server epoch milliseconds (domain) or `timestamptz` (DB).

---

## 1. Domain state (`libs/game-core/src/battle/`)

### BattleSettings
| Field | Type | Rules |
|---|---|---|
| region | `Region` | Same options as solo (FR-009); default `World` |
| difficulty | `Difficulty` | `easy` \| `hard`; default `easy` |

There's no `relaxed` field: battles are always timed (FR-015).

### Seat
| Field | Type | Rules |
|---|---|---|
| role | `'host' \| 'guest'` | Exactly one of each when full (FR-005) |
| userId | `string` | `auth.uid()`; never sent to the other player |
| nickname | `string` | Validated with `validateNickname` (FR-008) |
| kind | `'guest' \| 'account'` | From the JWT `is_anonymous` claim (FR-001a) |
| lastSeenAt | `number` | Updated by heartbeat (R7) |
| rttMs | `number` | Server-measured median RTT, default 300 (R4) |
| wantsRematch | `boolean` | Reset when a new battle starts |
| forfeited | `boolean` | Set when away for more than 30 s or after Leave |

Derived: `connection = now − lastSeenAt ≤ 10 s ? 'online' : 'away'`.

### BattleQuestion
| Field | Type | Rules |
|---|---|---|
| index | `0…9` | |
| answer | `CountryCode` | **Never sent to clients before `revealed`** (FR-019) |
| choices | `Choices` | Same order for both seats (FR-013) |
| showAt | `number \| null` | Scheduled server time (R3) |
| closesAt | `number \| null` | `showAt + 20 000` (FR-015) |
| closedAt | `number \| null` | Both answered or deadline (FR-017) |
| answers | `Record<SeatRole, BattleAnswer \| null>` | |

### BattleAnswer
| Field | Type | Rules |
|---|---|---|
| picked | `CountryCode \| null` | `null` = no answer or late |
| receivedAt | `number` | Server time |
| clientElapsedMs | `number` | As reported by the device |
| elapsedUsedMs | `number` | After `clampElapsed` (FR-018a) |
| correct | `boolean` | |
| points | `number` | `pointsFor(correct, 20 000 − elapsedUsedMs, false)` (FR-018) |

The first answer per seat per question is final; any later answer is rejected (FR-016).

### Battle
| Field | Type | Rules |
|---|---|---|
| number | `number` | 1, 2, … within the room (rematches) |
| seed | `number` | Server crypto RNG; never sent to clients |
| settings | `BattleSettings` | Copied from the room at start |
| questions | `BattleQuestion[10]` | `generateQuestions(pool, rng, …)`; unique answers (FR-012) |
| current | `number` | Index of the active question |
| phase | `BattlePhase` | See the state machine |
| countdownEndsAt | `number \| null` | 3-2-1 before Q1 (FR-014) |
| revealEndsAt | `number \| null` | `closedAt + 3 000` (FR-022) |
| result | `BattleResult \| null` | Set on `finished` |

### BattleResult
| Field | Type | Rules |
|---|---|---|
| scores | `Record<SeatRole, number>` | |
| correct | `Record<SeatRole, number>` | |
| outcome | `{ winner: SeatRole } \| { tie: true } \| null` | Higher score, then more correct, then tie (FR-024); `null` only when `cancelled` |
| reason | `'completed' \| 'forfeit' \| 'cancelled'` | A forfeit makes the remaining seat the winner; `cancelled` = both away for more than 30 s (FR-028, R21) |
| missed | `Record<SeatRole, CountryCode[]>` | For the results screen (FR-026) |

### Room (aggregate root, what the reducer receives)
| Field | Type | Rules |
|---|---|---|
| id | `string` (uuid) | |
| code | `RoomCode` | 6 chars from `ROOM_CODE_ALPHABET` (FR-002) |
| status | `RoomStatus` | `waiting \| playing \| finished \| closed` |
| closedReason | `'hostLeft' \| 'expired' \| 'left' \| 'cancelled' \| null` | Why the room closed |
| lastEvent | `{ type: 'guestJoined' \| 'guestLeft'; nickname } \| null` | For friendly notices (FR-029a) |
| settings | `BattleSettings` | Host-editable only while `waiting` or `finished` (FR-009/010) |
| seats | `{ host: Seat; guest: Seat \| null }` | |
| battle | `Battle \| null` | Current or last battle |
| expiresAt | `number` | `waiting`: created + 10 min; `finished`: last activity + 10 min (FR-006) |
| version | `number` | Optimistic concurrency (R1) |

### State machines

**Room**
```
waiting ──START (host, guest present)──▶ playing ──last reveal / forfeit──▶ finished
   │  ▲                                                                       │
   │  └── guest LEAVE: seat freed, same code, expiresAt = now+10 min ◀───┐    │
   │                                                                     │    │
   ├─ host LEAVE / expiresAt ─▶ closed        finished ─both REMATCH─▶ playing (battle n+1)
                                               finished ─LEAVE / expiresAt─▶ closed
```

**Battle phase**
```
countdown ──countdownEndsAt──▶ question(i) ──both answered | closesAt──▶ reveal(i)
reveal(i) ──revealEndsAt, i<9──▶ question(i+1)        reveal(9) ──revealEndsAt──▶ finished
any non-finished ──one seat away > 30 s / LEAVE──▶ finished (reason: forfeit)
any non-finished ──both seats away > 30 s──▶ finished (reason: cancelled) and room → closed
```

### Reducer events (server-applied, `now` injected)
`CREATE`, `JOIN`, `SET_SETTINGS`, `START`, `ANSWER{role, code, clientElapsedMs}`, `TICK`,
`HEARTBEAT{role}`, `SET_RTT{role, rttMs}`, `REQUEST_REMATCH{role}`, `LEAVE{role}`, `SWEEP`.
Each event returns a new `Room`, or an error code from [contracts/battle-api.md](./contracts/battle-api.md).

### Client view (`RoomSnapshot`): what players can see
Produced by `toSnapshot(room, now)`. It is **seat-neutral**: both players receive the same object
(the client marks its own seat as "You"). Hiding rules:
- Seats show only `role`, `nickname`, `kind`, `connection`, `wantsRematch` and `isYou`.
  `userId` and `rttMs` are omitted.
- For the current question **before** reveal: the flag to draw, `choices`, `showAt`, `closesAt`,
  and for each seat `answered: boolean` only (FR-020). Which choice is correct, and each `picked`,
  are omitted. The flag is only sent once the question phase opens, ≤ `SHOW_LEAD_MS` before `showAt`.
- After reveal: `answer`, each seat's `picked`, `correct` and `points`, and both scores (FR-021).
- `seed` is never included.

---

## 2. Persistence (Supabase Postgres)

RLS is **enabled on every table** (Constitution IV). Unless a policy is listed, `anon` and
`authenticated` have **no access**; only the `battle` Edge Function (service role) reads and writes.

### `rooms`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK default `gen_random_uuid()` | |
| code | text not null | `CHECK (code ~ '^[A-HJKMNP-Z2-9]{6}$')` |
| status | text not null | `CHECK IN ('waiting','playing','finished','closed')` |
| settings | jsonb not null | `BattleSettings` |
| state | jsonb not null | Full domain `Room` minus the columns above (seats' battle-time fields, current `Battle`) |
| version | int not null default 0 | |
| expires_at | timestamptz not null | |
| closed_at | timestamptz | |
| created_at / updated_at | timestamptz | |

Indexes: `UNIQUE (code) WHERE status <> 'closed'` (FR-003); `(status, expires_at)` for the sweep.

### `room_seats`
| Column | Type | Notes |
|---|---|---|
| room_id | uuid FK → rooms ON DELETE CASCADE | |
| role | text `CHECK IN ('host','guest')` | PK (room_id, role) |
| user_id | uuid FK → auth.users ON DELETE CASCADE | `UNIQUE (room_id, user_id)` |
| last_seen_at | timestamptz | Written by `touch_seat` |

Used for RLS membership checks and heartbeats, and kept in sync with `state.seats` by the function.
**Policy**: none for clients. Membership is checked by the `SECURITY DEFINER` helper
`is_room_member(room_id)`.

### `battle_answers` (audit / idempotency)
| Column | Type | Notes |
|---|---|---|
| room_id, battle_no, question_index, role | PK | One row per seat per question (FR-016) |
| picked | text null | |
| client_elapsed_ms, elapsed_used_ms, points | int | |
| received_at | timestamptz | |

### `join_attempts`
| Column | Type | Notes |
|---|---|---|
| user_id | uuid | |
| at | timestamptz default now() | Index `(user_id, at)`; rows older than 1 day are deleted (R8) |

### `profiles` (accounts only)
| Column | Type | Notes |
|---|---|---|
| user_id | uuid PK FK → auth.users ON DELETE CASCADE | Only non-anonymous users; created by `account/signup` |
| nickname | text not null | Validated by the function (FR-036) |
| updated_at | timestamptz | |

**Policies**: SELECT and UPDATE where `user_id = auth.uid()` and the JWT is not anonymous.
Nickname updates go through the function (validation), so the client UPDATE policy is limited to
`updated_at`. The simplest form: the client gets no UPDATE, and the function's `profile` route
handles it.

### `player_stats` (accounts only)
| Column | Type | Notes |
|---|---|---|
| user_id | uuid PK FK → auth.users ON DELETE CASCADE | |
| played, wins, losses, ties | int not null default 0 | `played = wins + losses + ties` (CHECK) |

**Policy**: SELECT where `user_id = auth.uid()` (FR-038).

### `battle_history` (accounts only)
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → auth.users ON DELETE CASCADE | Owner |
| opponent_nickname | text not null | Snapshot; **no opponent id or email** (FR-038) |
| opponent_kind | text `CHECK IN ('guest','account')` | |
| my_score, opponent_score | int not null | |
| result | text `CHECK IN ('win','loss','tie')` | |
| reason | text `CHECK IN ('completed','forfeit')` | FR-039 (cancelled battles are never written) |
| region, difficulty | text | |
| ended_at | timestamptz not null | Index `(user_id, ended_at desc)` |

**Policy**: SELECT where `user_id = auth.uid()`. It survives the 24-hour room cleanup (FR-031).

### `realtime.messages` (Realtime Authorization)
**Policy** (SELECT, `authenticated`): `realtime.topic() = 'battle:' || room_id::text` and
`is_room_member(room_id)` for the current user. Clients can't send broadcasts (no INSERT policy);
only the service role broadcasts.

### RPC `touch_seat(p_room_id uuid) → void`
`SECURITY DEFINER`. It updates `room_seats.last_seen_at = now()` where `room_id = p_room_id AND
user_id = auth.uid()`. It does nothing for a non-member (R7, FR-032).

### Account deletion (FR-040)
Every account-linked table (`profiles`, `player_stats`, `battle_history`, `room_seats`,
`join_attempts`) references `auth.users(id) ON DELETE CASCADE`, so `auth.admin.deleteUser`
removes all of the player's data in one step. No table stores another player's `user_id` or
email, so other players' history is untouched (R18).

### Scheduled jobs (`pg_cron`)
- `battle_sweep`: every minute, calls `battle/sweep` via `pg_net` with a secret header (R14).
- `join_attempts_cleanup`: daily.

---

## 3. Validation rules mapped to requirements

| Rule | Where enforced | FR |
|---|---|---|
| Nickname 1–12 chars, filtered | `validateNickname` in function | FR-008, FR-036 |
| Max 2 seats; third join → `ROOM_FULL` | reducer `JOIN` + PK (room_id, role) | FR-005 |
| Only the host changes settings or starts; start needs a guest | reducer | FR-010, FR-011 |
| 10 unique flags, 4 choices from pool | `generateQuestions` | FR-012 |
| First answer final; answers after close → ignored | reducer + `battle_answers` PK | FR-016, FR-017 |
| Elapsed clamp, late cutoff | `clampElapsed` | FR-018a |
| Answer hidden until reveal | `toSnapshot` | FR-019, FR-020 |
| Winner, tie-breaks | `decideOutcome` | FR-024 |
| 30 s forfeit; both away → cancelled, no history | reducer `TICK`/`SWEEP` | FR-028, FR-039 |
| Guest leaves while waiting → seat freed, expiry restarts | reducer `LEAVE` | FR-029a |
| History/stats only for confirmed-email accounts | function at finish (`email_confirmed_at`) | FR-001d, FR-037 |
| 13+ checkbox required, never stored | function `account/signup` | FR-001c |
| Delete account: password re-check, leave room, cascade delete | function `DELETE /me` | FR-040 |
| 10 failed joins/min | function + `join_attempts` | FR-007 |
| Only own room / own history | RLS + function auth checks | FR-032, FR-038 |
