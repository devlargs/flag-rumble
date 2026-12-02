# 🚩 Flag Rumble

A flag quiz game for kids, on the web and on phones. See a flag, pick the country from four
choices, and learn the ones you miss. Made for young players: no ads, no chat with strangers, and
only a nickname is stored, on the device itself.

The rules for how the project is built live in
[`.specify/memory/constitution.md`](.specify/memory/constitution.md).

## What's in the repo

| Project | What it is |
|---------|------------|
| `libs/game-core` | All game rules: pools, questions, round reducer, timer, scoring, streaks, nickname checks. Pure TypeScript, no UI or platform code. |
| `libs/flag-data` | The 195 countries (UN members + Vatican City + Palestine), regions, Easy pools and familiarity ranks, plus bundled flag SVGs. |
| `libs/kid-copy` | Every player-facing sentence, with tests that ban shaming words. |
| `apps/web` | Next.js web app. Installable and works offline after the first visit. |
| `apps/web-e2e` | Playwright end-to-end tests (full rounds, offline, accessibility, pause). |
| `apps/mobile` | Expo (React Native) app for iOS and Android. |
| `libs/battle-client` | Shared 1v1 battle client: API calls, sign-in, clock sync, realtime channel and the battle store. |
| `supabase/` | Database migrations, the `battle` Edge Function and their tests. |

The apps only draw screens and pass taps and timer ticks to `game-core`; they hold no game rules.

## Setup

Requires Node 24 and pnpm (version pinned in `package.json`).

```bash
pnpm install          # also installs git hooks (lefthook)
```

## Run

```bash
pnpm app              # pick a platform from a menu
pnpm web              # web dev server, http://localhost:3000 (no offline support in dev)
pnpm web:prod         # production web build + server, works offline
pnpm ios              # build and launch on the iOS Simulator (needs Xcode)
pnpm android          # build and launch on an Android emulator/device (needs Android SDK)
pnpm app mobile       # Expo dev server only, for an already-installed dev build
```

Extra arguments are passed through, e.g. `pnpm ios --device "iPhone 17 Pro"`.

## Test

```bash
pnpm exec nx run-many -t lint typecheck test   # all projects
pnpm exec nx e2e web-e2e                       # Playwright (builds and starts the web app)
pnpm exec nx run kid-copy:print                # every player-facing string, for tone review
maestro test apps/mobile/.maestro/solo-round.yaml   # mobile end-to-end (needs Maestro + a running build)
```

`game-core` must keep at least 90% line/branch coverage (`npx vitest run --coverage` in
`libs/game-core`).

## 1v1 battles (Supabase)

Battles run on Supabase. Locally everything runs in Docker; **`supabase login` is never needed**
(and should not be used: the CLI account on a dev machine may not own the project).

```bash
pnpm exec supabase start                          # local stack (needs Docker)
pnpm exec supabase db reset                       # apply migrations
pnpm exec nx run supabase:serve                   # bundle game-core and serve the battle function
```

Copy each `.env.example` to `.env.local` next to it and fill it in. The files list names only;
never commit values.

| File | Variables |
|------|-----------|
| `supabase/.env.local` | `SWEEP_SECRET`, `NONCE_SECRET` (any long random strings), `WEB_ORIGIN` |
| `apps/web/.env.local` | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_WEB_ORIGIN`, `APPLE_TEAM_ID`, `ANDROID_SHA256_FINGERPRINTS` |
| `apps/mobile/.env.local` | `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_WEB_ORIGIN` (use your LAN IP on a device) |

Local values for the Supabase URL and publishable key come from `supabase status`. Local emails
(sign-up confirmation, password reset) land in Mailpit at http://localhost:54324.

Values the project owner supplies for the hosted setup:

- **Supabase**: project URL, publishable (anon) key, project ref, an access token and the DB
  password. CI deploys use them as GitHub secrets `SUPABASE_ACCESS_TOKEN`,
  `SUPABASE_PROJECT_REF` and `SUPABASE_DB_PASSWORD`; the function needs `SWEEP_SECRET`,
  `NONCE_SECRET` and `WEB_ORIGIN` as function secrets, and Vault needs `battle_sweep_url` and
  `battle_sweep_secret` for the minute sweep job.
- **Web domain** (`WEB_ORIGIN`): share links and email links point here. iPhone/Android links only
  turn on when this is an `https://` site.
- **Apple Team ID** (`APPLE_TEAM_ID`): for iPhone universal links.
- **Android SHA-256 fingerprints** (`ANDROID_SHA256_FINGERPRINTS`, comma-separated): for Android
  app links.

Battle tests that need the local stack:

```bash
pnpm exec nx run supabase:db-test                 # pgTAP: RLS, realtime, accounts
pnpm exec nx run supabase:test                    # Edge Function tests
BATTLE_E2E=1 pnpm exec nx e2e web-e2e             # two-player web battles (stack + function running)
maestro test -e ROOM_CODE=ABC234 apps/mobile/.maestro/battle-join.yaml
```

## Working on it

- Branches follow [conventionalbranch.org](https://conventionalbranch.org): `feature/…`, `bugfix/…`, `hotfix/…`, `release/…`, `chore/…`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org).
- Every commit adds a line under `## [Unreleased]` in [`CHANGELOG.md`](CHANGELOG.md).
  The git hooks check all three.
- Features are specified with Spec Kit under [`specs/`](specs/).

## Regenerating assets

```bash
pnpm exec nx run flag-data:gen-mobile-assets   # after changing the country list
python3 tools/gen-sounds.py                    # sound effects (original sine-tone chimes)
```

Flag images come from [flag-icons](https://github.com/lipis/flag-icons) (MIT); see
`libs/flag-data/assets/flags/LICENSES.md`.
