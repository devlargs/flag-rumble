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

The apps only draw screens and pass taps and timer ticks to `game-core`; they hold no game rules.

## Setup

Requires Node 24 and pnpm (version pinned in `package.json`).

```bash
pnpm install          # also installs git hooks (lefthook)
```

## Run

```bash
pnpm exec nx dev web                  # http://localhost:3000 (no offline support in dev)
pnpm exec nx build web && pnpm exec nx start web   # production build with offline support
pnpm exec nx start mobile             # Expo dev server
cd apps/mobile && npx expo run:ios    # or run:android — native dev build on a simulator
```

## Test

```bash
pnpm exec nx run-many -t lint typecheck test   # all projects
pnpm exec nx e2e web-e2e                       # Playwright (builds and starts the web app)
pnpm exec nx run kid-copy:print                # every player-facing string, for tone review
maestro test apps/mobile/.maestro/solo-round.yaml   # mobile end-to-end (needs Maestro + a running build)
```

`game-core` must keep at least 90% line/branch coverage (`npx vitest run --coverage` in
`libs/game-core`).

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
