# Contract: Realtime channel and `RoomSnapshot`

## Channel

- Topic: `battle:<roomId>`, **private** (`config: { private: true }`). Joining requires the RLS
  policy on `realtime.messages`, so only seat holders can join (data-model §2).
- Broadcast event `snapshot`, sent by the `battle` function only. Clients have no send permission.
- Presence (key = seat role) is a **hint** for showing "friend is here". Authoritative
  connection state is in the snapshot.

Snapshots are **seat-neutral**: both players receive the identical object. The client marks its
own seat as "You" using the role it got from the HTTP response (`myRole`). No rule hides
something from one player while showing it to the other, so one broadcast serves both.

## `RoomSnapshot` (v1)

```ts
interface RoomSnapshot {
  v: 1;
  roomId: string;
  code: RoomCode;
  version: number;                 // apply only if > the last applied version
  serverNow: number;               // for drift checks
  status: 'waiting' | 'playing' | 'finished' | 'closed';
  closedReason?: 'hostLeft' | 'expired' | 'left' | 'cancelled';
  lastEvent: null | { type: 'guestJoined' | 'guestLeft'; nickname: string };   // FR-029a notices
  settings: { region: Region; difficulty: Difficulty };
  seats: {
    host: SeatView;
    guest: SeatView | null;
  };
  battle: null | {
    number: number;
    phase: 'countdown' | 'question' | 'reveal' | 'finished';
    countdownEndsAt: number | null;
    current: number;               // 0..9
    question: null | {
      index: number;
      choices: [CountryCode, CountryCode, CountryCode, CountryCode];
      flag: CountryCode;           // the flag to draw at showAt (sent ≤ 600 ms early)
      showAt: number;
      closesAt: number;
      answered: { host: boolean; guest: boolean };   // FR-020
      reveal: null | {                               // only in phase 'reveal' / 'finished'
        answer: CountryCode;
        host: { picked: CountryCode | null; correct: boolean; points: number };
        guest: { picked: CountryCode | null; correct: boolean; points: number };
      };
    };
    revealEndsAt: number | null;
    scores: { host: number; guest: number };
    result: null | {
      outcome: { winner: 'host' | 'guest' } | { tie: true } | null;   // null only when cancelled
      reason: 'completed' | 'forfeit' | 'cancelled';
      correct: { host: number; guest: number };
      missed: { host: CountryCode[]; guest: CountryCode[] };   // FR-026
    };
  };
}

interface SeatView {
  role: 'host' | 'guest';
  nickname: string;
  kind: 'guest' | 'account';
  connection: 'online' | 'away';
  wantsRematch: boolean;
}
```

### Note on `flag` and the answer

The flag image *is* the question, so its country code must be sent for the question to be
playable. To keep FR-019 meaningful:
- The question phase (with `flag`) is only opened by the `TICK` that ends the countdown or the
  previous reveal, and it's scheduled `SHOW_LEAD_MS` (600 ms) ahead. Clients get the flag at most
  ~600 ms early and don't draw it before `showAt`. Future questions are never sent.
- The snapshot has no `answer` or "correct" field before the reveal, and the client decides
  nothing. Answer checking and scoring happen only on the server.
- **Known limit (research R17)**: a device has to know which flag it's drawing, so a modified app
  could match the flag to a choice. This can't be prevented in any flag quiz, so it's an accepted
  risk for a friends-only game. The server still controls timing, so such an app gains at most
  correct answers, not impossible speed.
- Also protected: the opponent's pick before the reveal, the seed, and every `userId`.

## Client rules

1. Keep `lastVersion`; drop snapshots with `version <= lastVersion`.
2. On (re)subscribe, app foreground, `visibilitychange → visible` or reconnect, call
   `GET /rooms/:id` and replace the local state.
3. Render times with `serverNow()` = `Date.now() + clockOffset` (from `/sync`).
4. When `serverNow() >= nextDeadline` and nothing has arrived, call `POST /rooms/:id/tick`
   (at most once per deadline, with 0–250 ms jitter so both clients don't always collide).
