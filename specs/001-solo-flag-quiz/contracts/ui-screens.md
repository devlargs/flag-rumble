# Contract: Solo quiz screens (web + mobile)

Both apps implement the same screens and behaviors; they differ only in rendering. All rules come
from `game-core`; all strings come from `kid-copy`.

## Routes

| Screen | Web (single page `/`) | Mobile (Expo Router) |
|--------|-----------------------|----------------------|
| Start | `StartScreen` (no round / abandoned) | `app/index.tsx` |
| Quiz | `PlayScreen` (created / question / feedback) | `app/play.tsx` |
| Summary | `SummaryScreen` (finished) | `app/summary.tsx` |

Web: the quiz is one client-side page whose screen follows the round phase (`SoloApp`), so no
server navigation happens mid-game and play keeps working offline (found by the offline e2e test:
Next.js route changes fetch server data that is not available offline). Round state lives in
memory only; reloading returns to Start.

## Start screen

- Nickname field (prefilled from Profile; max 12; inline friendly error from `validateNickname`).
- Region picker: 6 large buttons with icon + word (World default).
- Difficulty: Easy / Hard toggle with short helper text ("Famous flags" / "All flags").
- Relaxed switch: "No timer" (off by default).
- Play button: disabled until nickname valid. On press: save Profile, create round, go to Quiz.

## Quiz screen

- Header: "Question N of 10", current score, streak badge (only when streak ≥ 2).
- Flag: large, centered; a11y label "Flag, question N of 10".
- Timer (timed only): ring + whole-second number; no color-only urgency.
- 4 answer buttons in a 2×2 grid (1 column on narrow phones), ≥ 64 pt tall, 16 pt gaps.
- Feedback state:
  - correct: ✓ icon + cheer + points ("+176"), correct button highlighted.
  - miss/timeout: friendly icon + `encourage.*` line naming the correct country; correct button
    highlighted; picked button gets a neutral outline (no red X, no shake, no sad sound).
  - milestone: celebration overlay (confetti/stars; reduced-motion → static badge).
  - Next button visible; auto-advance after 3 s; screen reader active → wait for announcement
    to finish, then 3 s.
- Quit button → confirm-free return to Start (round abandoned, no penalty text).
- Lifecycle: dispatch `PAUSE` on hidden/background, `RESUME` on visible/active.

## Summary screen

- Nickname, total score, "You got X out of 10!".
- Perfect round: special celebration, no missed list.
- Otherwise: "Flags to learn" list — each missed flag with its country name.
- 0 correct: encouraging copy only.
- Buttons: Play Again (same settings), Change Settings (→ Start).

## Copy rules (`kid-copy`)

- Message families: `correct.*`, `encourage.*` (miss), `timeout.*`, `streak.3|5|10`,
  `perfect.*`, `summary.*`, `nickname.*`.
- Banned words in any `encourage.*`/`timeout.*`/`summary.*` string: "wrong", "fail", "bad",
  "lose", "lost", "oops" — enforced by a unit test.
- Max 8 words per feedback line; reading level checked in copy review.

## Accessibility acceptance

- axe (web) reports 0 serious/critical violations on all three screens.
- All controls reachable by keyboard (web) and screen reader (both).
- Result never conveyed by color alone (icon + words always present).
- System font scaling up to 200% (web zoom) / largest accessibility size (mobile) keeps all
  four answers visible without horizontal scrolling (may scroll vertically).
