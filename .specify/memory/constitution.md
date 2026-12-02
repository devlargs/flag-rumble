<!--
Sync Impact Report
==================
Version change: 2.0.0 → 2.1.0
Bump rationale: MINOR. The Development Workflow section is expanded to allow a second, owner-chosen
workflow: direct commits to the `staging` trunk, guarded by local gates before push and CI on
`staging`. The existing branch + pull request workflow still holds, so nothing that was compliant
becomes non-compliant (no MAJOR).

Modified principles: none (I–VIII unchanged).
Modified sections:
  - Development Workflow & Quality Gates: added "Direct-to-staging workflow" rules (local
    `npm run test` + `npm run typecheck` before push, Conventional Commits + CHANGELOG still
    required, CI MUST run on pushes to `staging`, `main` still only via pull request from
    `staging`); compliance review applies to every commit pushed to `staging`.
  - Governance: amendments may land as a direct commit to `staging` (under that workflow) or a
    pull request; compliance is reviewed on every PR and every push to `staging`.
Added sections: none
Removed sections: none

Templates requiring updates (read constitution at runtime; not modified by this command):
  ✅ .specify/templates/plan-template.md — no change needed
  ✅ .specify/templates/tasks-template.md — no change needed
  ✅ .specify/templates/spec-template.md — no change needed
  ⚠ .github/workflows/ci.yml — currently runs on pull requests and pushes to `main` only; it
    MUST also run on pushes to `staging` (deferred, non-constitution change).

Deferred TODOs: none
-->

# Flag Rumble Constitution

Flag Rumble is a flag quiz game that ships as both a website and a mobile app. It is played by
kids and adults, and every part of it MUST stay safe for a child to use. This constitution defines the non-negotiable rules every feature, plan and
change MUST follow.

## Core Principles

### I. Nx Monorepo, Strict TypeScript

- The project MUST live in a single Nx workspace containing:
  - a Next.js web app,
  - an Expo (React Native) mobile app,
  - shared TypeScript libraries consumed by both apps.
- TypeScript `strict` mode MUST be enabled in every project and library. Disabling strict
  checks (e.g. `// @ts-ignore`, `any` escapes, per-file `strict: false`) requires a written
  justification in the PR and MUST NOT appear in shared game-logic libraries.
- Library boundaries MUST be enforced with Nx module-boundary rules (tags + lint), so apps
  depend on libraries and never the reverse.

**Rationale**: One workspace keeps web and mobile in lockstep; strict typing catches rule
mistakes before a child ever sees them.

### II. Shared, Platform-Agnostic Game Core

- All game logic — question generation, answer checking, scoring, game modes, timers and
  flag/country data — MUST live in a shared library with no dependency on React DOM, React
  Native, Next.js, Expo, Supabase clients, or any browser/device API.
- Web and mobile apps MUST be thin UI layers: they render state and forward player input to
  the shared core. Game rules MUST NOT be implemented or duplicated in an app.
- Platform concerns (time source, randomness, storage, network) MUST be injected into the
  core through interfaces, so the core stays deterministic and testable.

**Rationale**: A single source of truth for rules guarantees both platforms play the same game
and that a fix lands everywhere at once.

### III. Kid-Safe Privacy for Guests and Accounts (NON-NEGOTIABLE)

- The product MUST contain no advertising and no third-party ad or tracking SDKs.
- There MUST be no open or free-text chat with strangers. Any in-game communication, if ever
  added, MUST be limited to predefined, safe phrases or emotes.
- **Guests**: a player MUST be able to play every mode without an account. The only personal
  data collected from a guest MUST be a nickname.
- **Accounts (optional)**: an account MAY collect an email address and a password (or a future
  sign-in method of the same kind). That email MUST be used only to sign in and to manage the
  account, MUST NOT be shown to any other player, and MUST NOT be used for marketing. Game data
  linked to an account (e.g. nickname, stats, battle history) MUST be visible only to its owner
  and MUST be deleted when the account is deleted.
- Nicknames MUST be filtered for inappropriate content and MUST NOT be required to be a real
  name. No location, photos, contacts, or precise age may be collected from any player.
- Multiplayer with other people MUST happen only through an invite link or room code. There
  MUST be no public matchmaking, public lobbies, or discoverable player profiles.
- Analytics, if any, MUST be anonymous and aggregate, and MUST NOT identify a player.

**Rationale**: Children and adults both play. Guests (often children) stay fully anonymous, while
optional accounts give returning players saved progress with the least data needed to sign in.
Safety and privacy outweigh growth or engagement features (and align with children's privacy
expectations such as COPPA/GDPR-K).

### IV. Supabase Backend & Realtime Multiplayer

- Supabase MUST be the backend for authentication, persisted data, and realtime multiplayer.
- Supported multiplayer modes are 1v1, 2v2, and Royal Rumble (multi-player free-for-all).
  All modes MUST use the shared core's rules; the backend MUST be authoritative for scoring
  and round timing in multiplayer so clients cannot cheat.
- Row Level Security MUST be enabled on every table; a player MUST only be able to read or
  write data for themselves and the rooms they have joined.
- Database schema changes MUST be made through versioned Supabase migrations in the repo.

**Rationale**: One managed backend keeps the stack small; server authority and RLS keep games
fair and data protected.

### V. Offline-Capable Solo Play

- Solo game modes MUST be fully playable without a network connection.
- Flag images and flag/country data MUST be bundled with the app or cached locally. Flag
  images MUST NOT be hotlinked from third-party servers at runtime.
- Features that require the network (multiplayer, sync) MUST fail gracefully with a simple,
  kid-friendly message and MUST NOT block solo play.

**Rationale**: Kids play in cars, planes and places with poor connectivity; bundled assets also
avoid leaking requests to third parties.

### VI. Accessible & Readable for Young Kids

- Interactive elements MUST have large tap targets (minimum 48×48 dp/px; answer buttons
  larger) with generous spacing.
- UI copy MUST use short, simple words suitable for early readers; avoid jargon, idioms and
  long sentences.
- Information MUST NOT be conveyed by color alone: correct/incorrect feedback, teams and
  timers MUST also use icons, text, shapes or sound.
- Text MUST meet WCAG 2.1 AA contrast, support system font scaling, and all controls MUST
  have accessible labels for screen readers.
- Motion and sound effects MUST be respectful (no flashing content; sound can be muted).

**Rationale**: Young children have developing reading and motor skills, and some players are
color-blind or use assistive technology.

### VII. Tested Game Logic (NON-NEGOTIABLE)

- Every feature that adds or changes game logic MUST ship with automated tests in the shared
  core covering its rules, scoring, timers and edge cases.
- Shared game-logic tests MUST be deterministic (injected clock and seeded randomness) and
  MUST pass in CI before merge.
- A bug fix in game logic MUST include a regression test that fails without the fix.

**Rationale**: The shared core is the heart of both apps; tests are what make "thin UI layers"
safe to trust.

### VIII. Git Discipline: Conventional Commits, Branches & Changelog

- Every commit message MUST follow Conventional Commits
  (`<type>(<optional scope>): <description>`, e.g. `feat(core): add capital-city mode`).
- Branch names MUST follow conventionalbranch.org (e.g. `feature/royal-rumble-lobby`,
  `bugfix/timer-drift`, `hotfix/...`, `release/...`, `chore/...`), lowercase and hyphenated.
- Every commit MUST update `CHANGELOG.md` with an entry under the `## [Unreleased]` section
  (Keep a Changelog categories: Added, Changed, Deprecated, Removed, Fixed, Security).

**Rationale**: Consistent history and an always-current changelog make releases for two
platforms predictable and reviewable.

## Technology Constraints

- **Workspace**: Nx monorepo; package manager and Node version pinned in the repo.
- **Web**: Next.js (TypeScript, strict).
- **Mobile**: Expo / React Native (TypeScript, strict).
- **Shared libraries**: at minimum a platform-agnostic game core (rules, modes, scoring,
  timers) and a flag/country data library; shared UI primitives or design tokens MAY be added
  as separate libraries.
- **Backend**: Supabase (Auth, Postgres with RLS, Realtime). Secrets MUST NOT be committed;
  only the public anon key may ship in client apps.
- **Assets**: flag images bundled or locally cached; licensing of flag assets MUST be recorded.
- **Prohibited**: ad SDKs, third-party tracking/fingerprinting SDKs, open chat services,
  runtime hotlinking of flag images.

## Development Workflow & Quality Gates

- Work happens in one of two ways; trunk branches (`main`, `staging`) are exempt from the
  branch-name rule:
  - **Branch + pull request**: a conventionalbranch.org-named branch merged via pull request.
  - **Direct-to-staging**: commits made directly on `staging`. Before every push to `staging`,
    `npm run test` and `npm run typecheck` MUST pass locally. Conventional Commits and the
    `CHANGELOG.md` rule (Principle VIII) still apply to every commit.
- `main` MUST only change through a pull request (from `staging` or a feature branch).
- CI MUST run on every pull request and on every push to `staging` and `main`, and MUST pass
  before a pull request merges: type-check (strict), lint (including Nx module boundaries), and
  tests for affected projects (`nx affected`), with shared game-logic tests required. A red CI
  run on `staging` MUST be fixed before further feature work lands there.
- Every PR and every commit pushed to `staging` MUST be checked against this constitution, in
  particular:
  - no game rules added to an app layer (Principle II),
  - no new personal data beyond Principle III's guest/account rules, and no ads, trackers or open
    communication (Principle III),
  - solo play still works offline (Principle V),
  - accessibility requirements met for any new UI (Principle VI),
  - `CHANGELOG.md` updated under Unreleased (Principle VIII).
- Spec Kit plans MUST include a Constitution Check; any deviation MUST be listed with
  justification and a simpler alternative that was rejected.

## Governance

- This constitution supersedes all other project practices and guidance. Where another
  document conflicts with it, the constitution wins.
- Amendments MUST be made by a change that updates this file (a pull request, or a direct commit
  to `staging` under the Direct-to-staging workflow), explains the change and its impact,
  includes a Sync Impact Report, and records a `CHANGELOG.md` entry.
- Versioning follows semantic versioning:
  - MAJOR: removal or backward-incompatible redefinition of a principle or governance rule.
  - MINOR: a new principle or section, or materially expanded guidance.
  - PATCH: clarifications, wording and typo fixes with no change in meaning.
- Principles marked NON-NEGOTIABLE (III and VII) MUST NOT be waived for any feature; other
  principles may only be deviated from with written justification approved in review.
- Compliance is reviewed on every PR, on every push to `staging`, and during `/speckit-plan`
  Constitution Checks.

**Version**: 2.1.0 | **Ratified**: 2026-12-02 | **Last Amended**: 2026-12-03
