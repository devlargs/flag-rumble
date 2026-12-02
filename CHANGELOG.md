# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Project constitution v1.0.0 and Spec Kit setup.
- Solo flag quiz spec, plan, research, data model, contracts and tasks (`specs/001-solo-flag-quiz`).
- 1v1 flag battle spec (`specs/002-1v1-flag-battle`): invite-only rooms, server-scored
  real-time battles, results and rematch, backed by Supabase without CLI login.
- 1v1 battle spec clarifications: guest and email/password logged-in players (any matchup),
  private battle history and lifetime totals for logged-in players, share links that open the app
  on iPhone/Android or fall back to the website, and latency-fair speed scoring.
- 1v1 battle implementation plan (`specs/002-1v1-flag-battle`): research, data model, contracts
  (game-core battle API, Edge Function API, realtime snapshot, screens and deep links) and
  quickstart. Server-authoritative Supabase Edge Function design with anonymous guest sessions.
- 1v1 battle spec clarifications (round 2): in-app account deletion, accounts for players 13+
  (checkbox, no birthdate), play-before-confirming email, guest leaving the waiting room keeps
  the room open, and battles where both players drop are cancelled.
- 1v1 battle plan refresh: constitution v2.0.0 check now passes; design for in-app account
  deletion, 13+ sign-up gate, play-before-email-confirmation, guest-leaves rule and cancelled
  battles (research R18–R22, guarantee B18, new account API routes).
- 1v1 battle task list (`specs/002-1v1-flag-battle/tasks.md`): 93 tasks across setup, foundations,
  five user stories (guest battles first, then results, settings and accounts) and polish.
- Nx workspace (pnpm, Node 24, strict TypeScript) with `game-core`, `flag-data` and `kid-copy`
  libraries, a Next.js web app, Playwright e2e project and an Expo mobile app.
- Lint guards for shared libraries (no UI/platform imports, no `any`, no `Date.now`/`Math.random`
  in game rules), lefthook hooks for Conventional Commits, branch names and CHANGELOG updates, and
  a CI workflow.
- Country dataset: 195 countries (193 UN members + Vatican City + Palestine) with UN regions,
  Easy pools and familiarity ranks, plus bundled flag-icons SVGs (MIT).
- `game-core`: seeded randomness, region/difficulty pools, question generation, the solo round
  reducer (timer, time-outs, pause/resume, 3-second auto-advance), nickname validation and the
  local profile.
- `kid-copy`: all player-facing English text with tests that ban shaming words.
- Web: offline-ready solo quiz (Start, Play, end screens) with a precaching service worker.
- Mobile: Expo Router solo quiz (Start, Play, end screens) with bundled SVG flags, background
  pause and screen-reader announcements.
- Speed scoring (100 base + up to 100 bonus, 1 point per 0.2 s) and streak celebrations at 3, 5
  and 10 in a row on web and mobile; streaks reset quietly after a miss.
- Region (World, Africa, Americas, Asia, Europe, Oceania), difficulty (Easy/Hard) and Relaxed
  "No timer" settings, remembered on the device.
- End-of-round summary: score, "X out of 10", the flags to learn with their names, a perfect-round
  celebration, and Play again / Change game.
- Sound effects (cheerful chimes and a soft neutral tone, never a buzzer) with a Sound switch;
  generated in-repo, no third-party audio.
- Mobile: with VoiceOver/TalkBack on, the 3-second auto-advance waits until the feedback has been
  spoken.
- Checks: offline full-round, axe accessibility, keyboard-only, 200% zoom, tab-pause and
  no-external-requests Playwright tests; mobile accessibility tests; a Maestro flow; a
  forbidden-dependency check (ads, trackers, chat SDKs); 90% coverage gate for `game-core`.
- README with setup, run and test commands.
- `pnpm app` launcher (menu) plus `pnpm web`, `pnpm web:prod`, `pnpm ios` and `pnpm android`
  shortcuts.
- 1v1 battle setup: `@flag-rumble/battle-client` library, `supabase/` Nx project (config,
  game-core bundling for the Edge Function), env examples, Supabase import boundaries in ESLint,
  a Supabase CI job, CI on `staging` pushes, and a staging deploy workflow driven by repo secrets.
- `game-core` battle engine: room codes, a pure battle reducer (join, leave, settings, start,
  answers with latency-fair scoring, timed ticks, forfeit/cancel, rematch, sweep) and a
  seat-neutral snapshot that hides answers until the reveal, with tests for B1–B18.
- Supabase migrations for battles and accounts: rooms, seats, answers, join attempts, profiles,
  stats and history with RLS on every table, a heartbeat RPC, members-only Realtime topics,
  account data that cascades on delete, and `pg_cron` sweep/cleanup jobs; pgTAP tests.
- `battle` Edge Function: rooms (create, join by code with rate limit, rejoin, leave), settings,
  start, server-scored answers, deadline ticks, rematch, clock sync, the cron sweep, and account
  routes (13+ sign-up that converts the guest session, password reset, profile, stats, history,
  in-app account deletion). History and totals are saved only for confirmed accounts.
- `battle-client` library: config, typed API client, Supabase auth (guest sessions, sign-up,
  log in/out, delete), clock sync, private Realtime channel with version ordering, and an
  observable battle store with heartbeats, deadline ticks and foreground resume.
- Web 1v1 battles: "Battle a Friend" / "Join a Battle" / "Account" on the start screen, create
  and join screens (share links pre-fill the code), waiting room with share/copy and host
  settings, synced battle screen with server-timed questions and reveals, results with missed
  flags and rematch, account screen (13+ sign-up, log in/out, stats, history, delete), email
  confirmation page, `.well-known` files for iPhone/Android links, and an offline gate. Battle
  copy added to `kid-copy`. Battle pages are not precached by the service worker.
- Mobile app linked to its EAS project (`extra.eas.projectId`, owner `devlargs`).
- Mobile 1v1 battles (iPhone and Android): the same Home entries, create/join, waiting room with
  the share sheet, battle, results and account screens as the web, plus `app.config.ts` that adds
  universal links / app links for `/join`, `/battle` and `/account/confirmed` when
  `EXPO_PUBLIC_WEB_ORIGIN` is an https site, and Maestro flows for joining and backgrounding.
- "Confirm your email" banner on the web and mobile Home screens, Guest/Player badges on battle
  results, and a README section on running battles locally (Supabase in Docker, no CLI login),
  the env var names and the values the project owner supplies.
- Battle e2e tests (run with `BATTLE_E2E=1` against local Supabase): a time-out, a 15 s offline
  rejoin, a 35 s offline forfeit, both players offline cancelled by the sweep, a tie, rematch and
  a friend leaving, host settings (Europe/Hard flags only), and accounts (13+ gate, play before
  confirming, email confirmation via Mailpit, saved history, delete with wrong then right password).
- Accessibility checks (axe, WCAG 2.1 AA) on the battle, results and account screens.

### Changed

### Changed

- CI `e2e-web` job now runs inside the official Playwright container (no more ~6 min
  `playwright install --with-deps` apt step) and uses every runner core instead of 1 worker.
  `@playwright/test` is pinned to 1.65.1 to match the container image, and the checkout is
  marked as a safe git directory so `pnpm install` works as root in the container.
- Mobile secondary buttons are now at least 48 pt tall (was 44 pt), matching the battle
  screens' touch-target size.
- `.gitignore`: ignore the local `credentials-for-claude.md` handover file, the generated Supabase
  `game-core` bundle and `supabase/.env.local`.
- Constitution v2.1.0: allows a direct-to-`staging` workflow (local test + typecheck before push,
  CI on `staging` pushes); `main` still changes only via pull request.
- Constitution v2.0.0: Principle III now allows optional email/password accounts (email used only
  for sign-in, never shown to others) while guests stay nickname-only; audience is kids and adults.
- Web redesign (Hallmark · playful / Hum): cream paper, pear / sky-blue / mint / coral accents
  with one job each, self-hosted Plus Jakarta Sans, chunky press-down buttons, a waving CSS
  mascot flag, split Start screen with a tilted flag stack, flag "stage" with an overlapping
  timer and round progress dots, and a Summary score that counts up to the real score.
  Locked in `design.md` for web and mobile. Dark mode removed (light-only system).
- Mobile redesign to the same `design.md` system: bundled Plus Jakarta Sans, Hum colours (hex
  mirror of the web OKLCH tokens), chunky press-down buttons, the waving mascot flag (react-native
  Animated + SVG, still under Reduce Motion), flag stack on Start, flag stage with progress dots on
  Play, and a counting-up score on Summary.

- Web quiz is now a single page whose screen follows the round state (was `/`, `/play`,
  `/play/summary`), so a round keeps working offline.
- SC-008 now promises a higher score for answers at least 0.2 s sooner (was 0.1 s), matching the
  1-point-per-0.2-s bonus.

### Fixed

- Security (web): every page now sends a Content-Security-Policy (only this site and the Supabase
  project, no framing), plus `X-Frame-Options: DENY`, `nosniff`, a strict Referrer-Policy and a
  Permissions-Policy that turns off camera, microphone and location. `X-Powered-By` is gone. The
  account page can no longer be framed by another site (#7).
- Web and mobile: a screen that throws while rendering now shows a friendly "Uh-oh! This screen
  got mixed up." card with Try again and Go home, instead of a blank or red screen. A battle crash
  on web stays inside `/battle`, so solo play keeps working. Errors are only logged on the device
  (#6).
- Security (mobile): deep-link parsing in expo-router no longer ships the vulnerable
  `decode-uri-component@0.2.2`. A pnpm override moves it to 0.5.1, and a small `query-string`
  patch loads its ESM export, so a crafted invite link can no longer freeze the app on iPhone or
  Android (#5).
- Battle: a failed answer request (offline, server error, busy) no longer locks the player out
  of the question; their pick is cleared so they can tap again (#4).
- Battle: a failed Realtime broadcast no longer turns a saved room change into a 500 or drops
  battle history, stats or answer records; the broadcast is now best-effort (#3).
- Password reset: the reset email now opens `/account/reset` (web, iPhone and Android), where
  the player picks a new password. Before, the link only signed them in and there was no way to
  set a new password (#1).
- Supabase deploy now runs only after CI's `checks` and `supabase` (RLS and Edge Function
  tests) jobs pass on `staging`, and deploys the exact commit CI tested. Before, it ran on every
  `staging` push, so failing migrations or functions still reached the hosted project (#2).
- Supabase deploy workflow: Supabase CLI 3 needs `--remote` (and `--yes` for hosted changes)
  on `db push` and `functions deploy`, otherwise it targets the local database.
- Branch-name hook now accepts `staging` as a trunk branch, so commits and pushes to it are no
  longer blocked.
- E2E banned-word checks now match whole words (country names like "Barbados" tripped them).

- iOS native build: `react-native-svg` updated to 15.15.4 and React pinned to 19.2.3 across the
  workspace (the versions Expo SDK 56 expects), avoiding two copies of React.
- "Play again" on the summary screen sent players back to Start instead of a new round.
- CI: the mobile EAS cloud build target is now `eas-build` (was `build`), so `nx affected -t
  build` no longer runs `eas build` on CI runners without the EAS CLI.
- Mobile play screen: the flag now shrinks to fit the space left over, so the question, all four
  answers and the Next button fit on one screen on iPhone and Android without scrolling.
- Railway web deploy returned 404 on every page: the repo root had no `build`/`start` scripts, so
  Railway served it as a static site. Added root `build`/`start` scripts and `railway.json` so the
  Next.js server runs instead.
- Mobile: answer buttons in the same row no longer look mismatched when one name wraps to two
  lines (e.g. "São Tomé and Príncipe"). The shorter button's face now fills its stretched height
  instead of leaving a thick dark edge underneath, on iPhone and Android.
