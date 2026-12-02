# Feature Specification: Solo Flag Quiz Mode

**Feature Branch**: `feature/001-solo-flag-quiz`

**Created**: 2026-12-02

**Status**: Draft

**Input**: User description: "Solo flag quiz mode. A player sees a country's flag and picks the correct country from 4 choices. A round is 10 questions. Each question has a countdown timer; faster correct answers earn more points. After each answer, show whether it was right and reveal the correct country. At the end of the round, show the score, how many were correct, and the flags they missed so they can learn them. Players can choose a region (World, Asia, Europe, Africa, Americas, Oceania) and a difficulty (Easy = well-known flags, Hard = all flags). Questions in a round never repeat. The player enters only a nickname, no account needed for solo play. It must feel fun and encouraging for a young child: celebrate streaks, never shame wrong answers."

## Clarifications

### Session 2026-12-02

- Q: After feedback, should the next question wait for a Next tap or advance by itself? → A: Auto-advance after 3 seconds; tapping Next skips the wait.
- Q: How should Easy rounds be filled when a region has fewer than 10 well-known flags? → A: Every country has a familiarity rank; short Easy pools are topped up with the next-ranked countries from the same region.
- Q: How is a country's region decided for border/transcontinental countries? → A: UN geoscheme; each country in exactly one region (e.g. Russia → Europe, Turkey/Cyprus → Asia, Egypt → Africa, Middle East → Asia).
- Q: On a shared device, remember one nickname or several players? → A: One nickname, prefilled on the start screen and editable any time.
- Q: On Easy, should wrong answer choices also be well-known countries? → A: Yes — wrong choices come from the same region and the same difficulty pool as the question.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play a 10-question flag round (Priority: P1)

A child opens the game, types a nickname, and starts a round. For each of 10 questions they
see one flag and four country names, and tap the one they think is right before the timer
runs out. Right after each answer they see, in a friendly way, whether they were right, and
the correct country is always shown. After the 10th question they see their final score.

**Why this priority**: This is the core game loop. Without it there is no product; with only
this story (using the default World / Easy settings) the game is already playable and fun.

**Independent Test**: Enter a nickname, start a round with default settings, answer all 10
questions (some right, some wrong, one left to time out) and confirm feedback after each
question and a final score at the end.

**Acceptance Scenarios**:

1. **Given** a first-time player on the start screen, **When** they enter a nickname and tap
   Play, **Then** a round of 10 questions begins without asking for an account, email or any
   other personal detail.
2. **Given** a question is showing, **When** the player looks at the screen, **Then** they see
   one flag, exactly four different country names (one of them correct), and a visible
   countdown timer.
3. **Given** a question is showing, **When** the player taps the correct country, **Then** the
   game shows a cheerful "correct" message, awards points, and highlights the correct country.
4. **Given** a question is showing, **When** the player taps a wrong country, **Then** the game
   shows a gentle, encouraging message (e.g. "Nice try! This is Peru."), awards no points, and
   clearly reveals the correct country.
5. **Given** a question is showing, **When** the timer reaches zero with no answer, **Then** the
   question counts as not correct, no points are awarded, and the correct country is revealed
   with the same gentle tone.
6. **Given** the player has just seen feedback, **When** they tap Next or 3 seconds pass,
   **Then** the next question appears, until all 10 are done.
7. **Given** a round in progress, **When** questions are shown, **Then** no flag appears more
   than once in that round.

---

### User Story 2 - Faster answers score more, streaks get celebrated (Priority: P2)

The player earns more points for answering correctly quickly, and the game celebrates when
they get several right in a row, making the round exciting and rewarding.

**Why this priority**: Speed scoring and streak celebrations are what turn a plain quiz into a
"game" and keep a young child motivated, but the quiz is still usable without them.

**Independent Test**: Play two rounds answering every question correctly — one quickly, one
slowly — and confirm the faster round scores higher; confirm a celebration appears at the
streak milestones and never appears or is mocked after a wrong answer.

**Acceptance Scenarios**:

1. **Given** two correct answers to a question, **When** one is given sooner than the other,
   **Then** the sooner answer earns more points (and never fewer than the minimum for a correct
   answer).
2. **Given** the player answers 3 questions correctly in a row, **When** the third correct
   answer is shown, **Then** a streak celebration appears (e.g. "3 in a row! 🔥").
3. **Given** a streak is active, **When** the player reaches 5 and then 10 correct in a row,
   **Then** a bigger celebration appears at each of those milestones.
4. **Given** a streak is active, **When** the player answers wrong or times out, **Then** the
   streak quietly resets with no negative message, sound or animation about losing it.

---

### User Story 3 - Choose region and difficulty (Priority: P2)

Before starting, the player can pick a region (World, Asia, Europe, Africa, Americas,
Oceania) and a difficulty (Easy = well-known flags, Hard = all flags in that region).

**Why this priority**: Lets kids practice the part of the world they are learning about and
grow from easy to hard, adding replay value. The default (World / Easy) works without it.

**Independent Test**: Start rounds with several region/difficulty combinations and confirm
every flag and every answer choice belongs to the chosen region and difficulty pool.

**Acceptance Scenarios**:

1. **Given** the start screen, **When** the player has not changed anything, **Then** World and
   Easy are preselected.
2. **Given** the player selects Europe and Hard, **When** a round is played, **Then** every
   question flag is a European country, drawn from all European flags.
3. **Given** the player selects Asia and Easy, **When** a round is played, **Then** every
   question flag is a well-known Asian flag.
4. **Given** any region and difficulty are selected, **When** answer choices are shown, **Then**
   the three wrong choices are countries from the same region and difficulty pool (on Easy, all
   four choices are well-known countries).
5. **Given** the player finishes a round, **When** they choose Play Again, **Then** their last
   region, difficulty and Relaxed setting are kept selected.
6. **Given** the player turns on Relaxed, **When** a round is played, **Then** no timer is shown,
   no question times out, and each correct answer earns the base points only.

---

### User Story 4 - End-of-round summary to learn missed flags (Priority: P3)

At the end of a round the player sees their total score, how many they got right out of 10,
and the flags they missed with each country's name so they can learn them.

**Why this priority**: Turns mistakes into learning, which supports the "never shame" goal, but
a basic final score from Story 1 is enough for a first release.

**Independent Test**: Finish a round with a known number of wrong/timed-out answers and confirm
the summary shows the correct score, the correct "X out of 10", and exactly those missed flags
with their names.

**Acceptance Scenarios**:

1. **Given** a finished round, **When** the summary appears, **Then** it shows the nickname,
   total score and "correct out of 10".
2. **Given** the player missed 3 flags (wrong or timed out), **When** the summary appears,
   **Then** it lists exactly those 3 flags, each with the correct country name.
3. **Given** the player got all 10 right, **When** the summary appears, **Then** there is no
   missed-flags list and a special "perfect round" celebration is shown.
4. **Given** the player got 0 right, **When** the summary appears, **Then** the message is still
   encouraging (e.g. "Every flag you see helps you learn! Let's try again!").
5. **Given** the summary is showing, **When** the player taps Play Again or Change Settings,
   **Then** a new round starts or they return to the start screen.

---

### Edge Cases

- **Small region pools**: A region/difficulty pool with fewer than 10 flags (e.g. Oceania
  Easy) — the round MUST still have 10 non-repeating questions; the Easy pool is topped up with
  the next countries in that region's familiarity ranking (FR-025a) until it has 10. If the
  whole region has fewer than 10 countries, the round is shortened to the region's size (no
  current region is that small; Oceania has 14).
- **Look-alike flags**: Very similar flags (e.g. Chad/Romania, Indonesia/Monaco) — accepted as
  valid questions on Hard; on Easy, look-alikes MUST NOT appear as distractors for each other.
- **Duplicate names in choices**: The four choices MUST always be four different countries.
- **Tapping twice / after time-out**: Only the first answer counts; taps after an answer or after
  the timer ends are ignored.
- **Answer at the last instant**: An answer registered before the timer hits zero counts as
  answered (minimum points if correct).
- **App backgrounded or tab hidden**: The timer pauses and resumes when the player returns.
- **Leaving mid-round**: Quitting returns to the start screen; the unfinished round is discarded
  with no penalty message.
- **No network**: The whole solo mode works fully offline, including flag images.
- **Inappropriate nickname**: Rejected with a simple, friendly prompt to choose another name.
- **Empty or too-long nickname**: Play stays disabled until a valid nickname (1–12 characters)
  is entered.

## Requirements *(mandatory)*

### Functional Requirements

**Player & setup**

- **FR-001**: The player MUST be able to start solo play by entering only a nickname; no account,
  sign-in, email, age or other personal data may be requested.
- **FR-002**: Nicknames MUST be 1–12 characters and MUST be checked against an inappropriate-words
  filter. The device MUST remember exactly one nickname (the last one used), prefill it on the
  start screen, and let the player edit it at any time; editing replaces the stored nickname.
- **FR-003**: The player MUST be able to choose one region: World, Asia, Europe, Africa,
  Americas, or Oceania (default World).
- **FR-004**: The player MUST be able to choose a difficulty: Easy (well-known flags only) or Hard
  (all flags in the region) (default Easy).

**Round & questions**

- **FR-005**: A round MUST consist of 10 questions (subject to the small-pool rule in Edge Cases).
- **FR-006**: Each question MUST show one flag and exactly 4 different country names, one of
  which is correct; the correct answer's position MUST be randomized.
- **FR-007**: The question flag and the 3 wrong choices MUST all come from the same pool: the
  selected region and difficulty (Easy = that region's Easy pool, topped up per FR-025a; Hard =
  every country in the region; World = the World pool for that difficulty).
- **FR-008**: A country MUST NOT appear as the question flag more than once within a round.
- **FR-009**: Each question MUST have a visible countdown timer of 20 seconds. The timer MUST be
  shown with a shape/number, not by color alone.
- **FR-009a**: The player MUST be able to turn on a "Relaxed" setting (off by default) that removes
  the timer. In Relaxed rounds there is no countdown, questions never time out, and correct
  answers earn only the base points (no speed bonus).
- **FR-010**: When the timer reaches zero with no answer, the question MUST be treated as missed.
- **FR-011**: Only the first answer per question MUST be accepted.

**Scoring & streaks**

- **FR-012**: A correct answer MUST earn points made up of a fixed base amount plus a speed bonus
  that decreases as time passes (default: 100 base + up to 100 bonus, scaled by remaining time).
  Wrong or timed-out answers earn 0 points. Scores MUST never go down.
- **FR-013**: The game MUST track the current streak of consecutive correct answers and celebrate
  at 3, 5 and 10 in a row.
- **FR-014**: When a streak ends, it MUST reset silently — no negative message, sound or animation.

**Feedback & tone**

- **FR-015**: After every answer or time-out, the game MUST show whether the answer was right and
  MUST reveal the correct country name next to the flag.
- **FR-016**: Right/wrong feedback MUST be conveyed with an icon and words in addition to color.
- **FR-017**: All messages after wrong answers MUST be encouraging and MUST NOT use shaming
  language (e.g. "wrong", "fail", "bad"), sad/negative sounds, or negative animations.
- **FR-018**: All on-screen text MUST use short, simple words suitable for early readers.
- **FR-019**: After feedback, the game MUST automatically advance to the next question after 3
  seconds; the player MAY tap Next to advance sooner. The next question's timer MUST NOT start
  until that question is shown. The 3-second feedback pause MUST pause while the app is in the
  background. When a screen reader is active, the 3-second pause MUST start only after the
  feedback has finished being announced.

**End of round**

- **FR-020**: At the end of a round the game MUST show the nickname, total score, and number of
  correct answers out of the round length.
- **FR-021**: The summary MUST list every missed flag (wrong or timed out) with its correct
  country name; a perfect round MUST show a special celebration instead.
- **FR-022**: From the summary the player MUST be able to Play Again (same settings) or go back to
  change settings.

**Availability & safety**

- **FR-023**: Solo mode MUST be fully playable offline; all flag images MUST be available on the
  device and MUST NOT be loaded from third-party servers.
- **FR-024**: The set of countries included MUST be the 193 UN member states plus the 2 UN
  observer states (Vatican City and Palestine) — 195 in total. Other territories and partially
  recognized states are not included in this feature.
- **FR-025**: Each country MUST be assigned to exactly one of the five regions using the UN
  geoscheme (UN M49 continental regions; Americas covers North, Central, South America and the
  Caribbean; the Middle East is in Asia; Russia is in Europe; Turkey and Cyprus are in Asia;
  Egypt is in Africa), and the Easy pool for each region MUST be a curated list of well-known flags.
- **FR-025a**: Every country MUST have a familiarity rank within its region (1 = best known, no
  ties). When a region's Easy pool has fewer than 10 countries, it MUST be topped up with the
  highest-ranked countries in that region not already in the pool, until it has 10. The World
  Easy pool is the union of all regional Easy pools.
- **FR-026**: Solo mode MUST NOT show ads, external links, or any way to contact other players.
- **FR-027**: All interactive controls (answer buttons, Next, Play) MUST be large, well-spaced tap
  targets and MUST be usable with screen readers (flags announced as "Flag, question 3 of 10";
  country names read aloud as choices).

### Key Entities

- **Country**: A quiz answer. Has a display name (simple, kid-friendly form), a flag image, one
  region, whether it is in the Easy (well-known) pool, and a unique familiarity rank within its
  region.
- **Region**: World, Asia, Europe, Africa, Americas, or Oceania. World includes all countries.
- **Difficulty**: Easy (curated well-known countries) or Hard (all countries in the region).
- **Round**: One solo game: nickname, region, difficulty, Relaxed on/off, ordered list of questions, total score,
  correct count, current and best streak, and status (in progress / finished / abandoned).
- **Question**: One flag (the correct country), four choices, time allowed, the player's answer
  (or none if timed out), time taken, whether it was correct, and points earned.
- **Player profile (local)**: A single nickname plus last-used settings (region, difficulty,
  Relaxed), kept only on the device; one profile per device.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time player can go from opening the game to seeing their first flag in under
  30 seconds.
- **SC-002**: A full 10-question round takes about 2–4 minutes for a typical child.
- **SC-003**: 100% of rounds contain no repeated question flags and every choice belongs to the
  selected region.
- **SC-004**: In playtests with children aged 6–10, at least 90% can complete a round without adult
  help.
- **SC-005**: In playtests, at least 80% of children choose to play a second round.
- **SC-006**: Zero wrong-answer messages or effects are judged "mean" or "sad" in a parent/child
  review of all feedback copy and sounds.
- **SC-007**: Solo mode works identically with no network connection (verified on web and mobile
  in offline mode).
- **SC-008**: In timed rounds, a correct answer given at least 0.1 seconds sooner than another
  correct answer to the same question always scores more points; in Relaxed rounds every correct
  answer scores the same.

## Assumptions

- The primary player is a child aged roughly 6–10 who can read simple words; a parent may help
  with setup.
- Default scoring is 100 base points plus a speed bonus of up to 100, scaled linearly by time
  remaining (rounded to whole numbers); exact numbers may be tuned during playtesting.
- The timer is 20 seconds on both Easy and Hard; Relaxed (no timer) is an opt-in setting for very
  young or slower readers. Streaks are still celebrated in Relaxed rounds.
- Kosovo, Taiwan and dependent territories (e.g. Greenland, Puerto Rico) may be added in a later
  feature; the country list is data, so this needs no change to game rules.
- Streak milestones are 3, 5 and 10 in a row; a perfect round (10/10) gets its own celebration.
- Wrong answer choices are drawn from the same region and difficulty pool as the question, so Easy
  choices are all familiar names; when the region is World, they come from the World pool.
- Country names are shown in English for this feature; other languages are out of scope.
- The Easy pool for each region and the familiarity ranking are curated and maintained with the
  flag data; "well-known" is an editorial decision, not computed from usage.
- The nickname and last-used settings are stored only on the device for solo play; nothing is sent
  to the server for this feature.
- Out of scope: accounts, high-score saving/leaderboards, multiplayer, reading country names aloud
  automatically, and other quiz types (capitals, shapes). These may come in later features.
- Sound effects can be muted, and animations respect the device's reduced-motion setting.
