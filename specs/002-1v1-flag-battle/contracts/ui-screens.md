# Contract: Battle and account screens (web + mobile), routes and deep links

Both apps implement the same screens; only rendering differs. Rules come from `game-core`,
networking from `battle-client`, and strings from `kid-copy` (new `battle.*` and `account.*`
families). Solo screens are untouched, and solo keeps working offline (Constitution V).

## Routes

| Screen | Web (Next.js App Router) | Mobile (Expo Router) |
|---|---|---|
| Home (adds "Battle a Friend", "Join a Battle", account button) | `/` (existing `SoloApp` start screen) | `app/index.tsx` |
| Create / waiting room | `/battle` | `app/battle/index.tsx` |
| Join (code entry, pre-filled from link) | `/join` and `/join/[code]` | `app/join/index.tsx`, `app/join/[code].tsx` |
| Battle (countdown, question, reveal) | `/battle/[roomId]` | `app/battle/[roomId].tsx` |
| Results | same route, `finished` state | same route, `finished` state |
| Account (log in, sign up, log out, nickname, stats, history) | `/account` | `app/account.tsx` |

Battle routes are online-only. They are excluded from the web service-worker precache, and if
there's no network (or Supabase env vars are missing), every battle entry point shows
`battle.offline` and offers "Play solo" (FR-033).

## Deep links (FR-002a)

| Item | Value |
|---|---|
| Share URL | `https://<WEB_ORIGIN>/join/<CODE>` (`WEB_ORIGIN` from env: `NEXT_PUBLIC_WEB_ORIGIN` / `EXPO_PUBLIC_WEB_ORIGIN`) |
| Web | `/join/[code]` page pre-fills the code and nickname, so it's one tap to join |
| iOS | `app.json` → `ios.associatedDomains: ["applinks:<host>"]`; web serves `GET /.well-known/apple-app-site-association` (JSON, no redirect, no extension) with `applinks.details[].appIDs: ["<APPLE_TEAM_ID>.app.flagrumble.mobile"]`, `components: [{ "/": "/join/*" }, { "/": "/account/confirmed" }, { "/": "/account/reset" }]` |
| Android | `app.json` → `android.intentFilters: [{ action: "VIEW", autoVerify: true, data: [{ scheme: "https", host: "<host>", pathPrefix: "/join" }, { scheme: "https", host: "<host>", path: "/account/confirmed" }, { scheme: "https", host: "<host>", pathPrefix: "/account/reset" }], category: ["BROWSABLE","DEFAULT"] }]`; web serves `GET /.well-known/assetlinks.json` with `package_name: "app.flagrumble.mobile"` and `sha256_cert_fingerprints` from `ANDROID_SHA256_FINGERPRINTS` |
| Fallback | Scheme `flagrumble://join/<CODE>` (dev builds / Expo Go) |
| Share action | Web: `navigator.share` if available, otherwise copy to clipboard. Mobile: `Share.share` (iOS share sheet / Android chooser) |

`app.json` becomes `app.config.ts` so the host comes from env at build time.

## Create / waiting room (Stories 1 and 4)

- Big room code, spaced in two groups ("ABC 234"), with a "Read it out" a11y label that spells
  each character; a Share button; a Copy button.
- Both seats: avatar initial + nickname. The viewer's own seat is labeled **"You"** (handles
  duplicate nicknames). A badge shows "Guest" or "Player" (account), using icon + word.
- Host: region (6 buttons) and difficulty (Easy/Hard) pickers, same as solo. Guest: the same
  values shown read-only, with the hint "Your friend picks" (FR-010).
- Start button (host only): disabled with "Waiting for your friend…" until a guest joins (FR-011).
- Leave button. When the host leaves, the guest sees `battle.closed` and goes to Join (FR-029).
  When the guest leaves, the host's guest seat empties, the room stays open with the same code,
  and the host sees `battle.wait.guestLeft` ("<friend> left. Share the code again!") (FR-029a).

## Join screen

- Code field: 6 large character boxes, auto-uppercase, look-alikes rejected as you type, paste
  supported. Nickname field pre-filled (account nickname, else local profile).
- Errors (inline, friendly, icon + words): `battle.join.notFound`, `battle.join.full`,
  `battle.join.slowDown`, nickname errors as in solo.

## Battle screen (Story 2)

- Countdown: full-screen 3 → 2 → 1, with numbers and sound; reduced motion shows a static number.
- Question: header "Question N of 10"; two score chips ("You 340", "Mia 290"); the solo flag and
  timer components; 4 answer buttons in the solo layout (≥ 64 pt).
- After answering: the picked button is locked with a "Your pick" outline; status line
  "Waiting for <friend>…". The friend's chip shows a ✓ "Answered" badge (not which choice)
  (FR-020).
- Friend away: banner "<friend> lost connection…" with an icon (not color only).
- Reveal: the correct button is highlighted with ✓ and the country name; per player, an icon +
  words ("You got it! +176", "Mia: not this time") and updated scores (FR-021). It advances
  automatically after 3 s; with a screen reader, after the announcement (as in solo).
- Leave: a confirm sheet ("Leave the battle? Your friend wins this one."), which leads to a forfeit.

## Results screen (Story 3)

- Both nicknames, scores and "X out of 10". Winner celebration (confetti/stars; reduced-motion
  shows a static badge). Tie: both are celebrated with `battle.result.tie`. Not winning:
  `battle.result.encourage.*` (FR-025). A forfeit shows `battle.result.friendLeft`.
- "Flags to learn": your missed flags with country names (FR-026).
- Cancelled battle (both dropped): a returning player sees `battle.cancelled` ("This battle
  ended. Start a new one?") with New battle and Home (FR-028).
- Buttons: **Rematch** (shows "Waiting for <friend>…" and the friend's "Wants a rematch!" badge
  once requested), **Home**. If the friend leaves, show `battle.rematch.friendLeft` with Home
  and "New battle".
- Logged-in players see a small line: "Saved to your battles".

## Account screen (FR-001b, FR-036, FR-037)

- Logged out: "Log in" and "Make an account" tabs (email, password ≥ 8 chars, show-password
  toggle), plus "Forgot password?". Copy says it's optional: "You can always play as a guest."
- Make an account: the line "Accounts are for players 13 and older" and a required checkbox
  "I'm 13 or older" (≥ 48 pt target, labeled for screen readers). Create is disabled until it's
  ticked, with a "Play as a guest" link for younger players (FR-001c). No birthdate field.
- Unconfirmed email: a persistent banner on Home and Account, icon + words: "Check your email to
  save your battles", plus a "Send again" button (FR-001d). Results show "Confirm your email to
  save battles" instead of "Saved to your battles".
- Delete my account: at the bottom of Account, a secondary-style button. A confirm sheet explains
  what is deleted (nickname, stats, battle history) and asks for the password. A wrong password
  shows `account.delete.wrongPassword`. On success: signed out, guest mode, `account.deleted`
  ("Your account is gone. You can still play as a guest.") (FR-040).
- Logged in: nickname (editable, same rules), lifetime totals as four tiles (Played, Wins,
  Losses, Ties, each with an icon + number + word), past battles list (opponent nickname, both
  scores, result word + icon, date), and a Log out button. Email is shown only here, to its
  owner.
- Signing up while playing as a guest converts the guest session (R6).

## Copy rules (`kid-copy` additions)

- New families: `battle.home.*`, `battle.wait.*`, `battle.join.*`, `battle.countdown.*`,
  `battle.answered.*`, `battle.away.*`, `battle.reveal.*`, `battle.result.win|tie|encourage|friendLeft`,
  `battle.rematch.*`, `battle.closed`, `battle.cancelled`, `battle.wait.guestLeft`, `battle.offline`,
  `account.*` (incl. `account.signup.over13`, `account.confirm.banner`, `account.delete.*`).
- The existing banned-words test is extended to `battle.result.encourage.*`,
  `battle.result.friendLeft`, `battle.reveal.*` and `battle.away.*` (SC-009).
- Max 8 words per in-game line.

## Accessibility acceptance

- axe: 0 serious/critical violations on all battle and account screens (web).
- Every state change is announced: friend joined, friend answered, reveal result, friend away,
  result.
- Tap targets ≥ 48 pt (answers ≥ 64 pt); the room code is readable at 200% font scale.
- Results, connection and answered states always use icon + words, never color alone.
