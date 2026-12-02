# Data Model: Solo Flag Quiz Mode

**Feature**: [spec.md](./spec.md) | **Date**: 2026-12-02

All types live in shared libraries (`flag-data` for static data, `game-core` for runtime state).
Nothing in this feature is stored on a server. Times are epoch milliseconds supplied by the
caller (`now`); the core never reads the clock itself.

## Static data (`libs/flag-data`)

### Country

| Field | Type | Rules |
|-------|------|-------|
| `code` | `CountryCode` (ISO 3166-1 alpha-2, uppercase) | Unique. Primary key. Flag asset `{code.lower}.svg` MUST exist. |
| `name` | string | Kid-friendly English display name (see note below). Unique across dataset. |
| `region` | `Region` (not `World`) | Exactly one, per UN M49 mapping (FR-025). |
| `easy` | boolean | Editorially "well-known" (FR-025). |
| `rank` | integer ≥ 1 | Familiarity within its region; unique per region, contiguous 1..n (FR-025a). |
| `lookAlikes` | `CountryCode[]` | Optional. Symmetric (if A lists B, B lists A). Used to keep look-alikes apart on Easy. |

Note on names: one canonical display name per country, chosen for young readers
(e.g. "Côte d'Ivoire" shown as "Ivory Coast", "Türkiye" shown as "Turkey" or "Türkiye" —
editorial list lives in the dataset and is reviewed with the copy review for SC-006).

**Dataset invariants** (enforced by `flag-data` tests):

- Exactly 195 countries; includes `VA` and `PS`.
- Every region has ≥ 10 countries (so every Easy/Hard pool can reach 10).
- Ranks per region are unique and contiguous.
- Every `lookAlikes` reference exists and is symmetric.

### Region

`'World' | 'Africa' | 'Americas' | 'Asia' | 'Europe' | 'Oceania'`. `World` is virtual: it contains
every country.

### Difficulty

`'easy' | 'hard'`.

### Pool (derived, `game-core`)

`buildPool(region, difficulty): Country[]`

- **Hard**: every country in `region` (all 195 for World).
- **Easy (regional)**: countries with `easy = true` in the region; if fewer than 10, append the
  lowest-`rank` non-easy countries of that region until the pool has 10 (FR-025a).
- **Easy (World)**: union of the five effective regional Easy pools.
- Question flags **and** wrong choices are drawn from the same pool (FR-007).

## Runtime state (`libs/game-core`)

### RoundSettings

| Field | Type | Default |
|-------|------|---------|
| `region` | Region | `World` |
| `difficulty` | Difficulty | `easy` |
| `relaxed` | boolean | `false` |

Constants: `QUESTIONS_PER_ROUND = 10`, `QUESTION_TIME_MS = 20_000`, `FEEDBACK_MS = 3_000`,
`BASE_POINTS = 100`, `MAX_SPEED_BONUS = 100`, `STREAK_MILESTONES = [3, 5, 10]`.

### Question

| Field | Type | Rules |
|-------|------|-------|
| `index` | 0..9 | Order in round. |
| `answer` | CountryCode | Unique across the round (FR-008). |
| `choices` | `[CountryCode, CountryCode, CountryCode, CountryCode]` | 4 distinct; contains `answer` at a uniformly random position; others from same pool; on Easy, none is a look-alike of `answer`. |
| `result` | `QuestionResult \| null` | Set once (FR-011). |

### QuestionResult

| Field | Type | Rules |
|-------|------|-------|
| `picked` | CountryCode \| null | `null` = timed out. |
| `correct` | boolean | `picked === answer`. |
| `elapsedMs` | number | Excludes paused time. |
| `points` | number | Timed: `correct ? 100 + round(100 × remainingMs / 20000) : 0`; Relaxed: `correct ? 100 : 0`. |
| `streakAfter` | number | Streak count after this answer. |
| `milestone` | `3 \| 5 \| 10 \| null` | Set when `streakAfter` equals a milestone. |
| `feedback` | `'correct' \| 'miss' \| 'timeout'` | Outcome only (`FeedbackKind`); no copy. Apps pass it to `kid-copy`. |

### RoundState

| Field | Type | Notes |
|-------|------|-------|
| `id` | string | From seed; for logging/tests only. |
| `seed` | number | RNG seed used to build the round. |
| `nickname` | string | Validated. |
| `settings` | RoundSettings | |
| `questions` | Question[] (length = min(10, pool size)) | Built at creation. |
| `current` | number | Index of active question. |
| `phase` | `RoundPhase` | See state machine. |
| `phaseStartedAt` | number | When current question/feedback started. |
| `pausedAt` | number \| null | Non-null while paused. |
| `pausedMs` | number | Accumulated pause in current phase. |
| `score` | number | Sum of `points`; never decreases. |
| `correctCount` | number | |
| `streak` | number | Current; resets to 0 silently on miss (FR-014). |
| `bestStreak` | number | |

Derived (selectors): `remainingMs(state, now)`, `feedbackRemainingMs(state, now)`,
`summary(state)` → `{ nickname, score, correctCount, total, missed: CountryCode[], perfect }`.

### State machine (`RoundPhase`)

```text
            ┌──────────── PAUSE / RESUME (any phase except finished/abandoned) ────────────┐
            ▼                                                                              │
 created ──START──▶ question ──ANSWER──▶ feedback ──ADVANCE | TICK(≥3s)──▶ question (next)
                       │                     ▲                     │
                       └─TICK(time up)──────┘                     └─(last question)──▶ finished
                       (timed only)
 any non-terminal ──ABANDON──▶ abandoned
```

| Event | Payload | Valid in | Effect |
|-------|---------|----------|--------|
| `START` | `now` | created | phase=question, phaseStartedAt=now |
| `ANSWER` | `code, now` | question (not paused) | If time remains (or relaxed): record result, update score/streak, phase=feedback. Else treated as TIMEOUT. Ignored in any other phase (FR-011). |
| `TICK` | `now` | question, feedback | question+timed: if remaining ≤ 0 → result timeout. feedback: if ≥ 3 s elapsed → advance. |
| `ADVANCE` | `now` | feedback | Next question or `finished`. |
| `PAUSE` | `now` | question, feedback | pausedAt=now (idempotent). |
| `RESUME` | `now` | paused | pausedMs += now − pausedAt; pausedAt=null. |
| `ABANDON` | — | non-terminal | phase=abandoned; no summary. |

Invalid events return the same state object (no throw), so UI double-taps are harmless.

### Profile (local, one per device)

| Field | Type | Rules |
|-------|------|-------|
| `v` | `1` | Schema version. |
| `nickname` | string | Validated (1–12 chars, filtered). Replaced on edit. |
| `settings` | RoundSettings | Last used. |
| `muted` | boolean | Default `false`. Sound effects off when true. |

Persisted by the app through the `ProfileStore` port; unknown/invalid stored data → treated as
no profile.

### NicknameValidation

`validateNickname(raw) → { ok: true, value } | { ok: false, reason: 'empty' | 'tooLong' | 'notAllowed' | 'badChars' }`
— trims, collapses spaces, 1–12 characters, allowed character set, profanity check. Each reason
maps to a friendly `kid-copy` message.
