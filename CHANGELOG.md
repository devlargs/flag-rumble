# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Project constitution v1.0.0 and Spec Kit setup.
- Solo flag quiz spec, plan, research, data model, contracts and tasks (`specs/001-solo-flag-quiz`).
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
