# Feature Specification: 1v1 Flag Battle

**Feature Branch**: `feature/002-1v1-flag-battle`

**Created**: 2026-12-02

**Status**: Draft

**Input**: User description: "I want to have a battle between two people. Use supabase, I'll provide all the access later. Do not use the terminals supabase login account"

## Clarifications

### Session 2026-12-02

- Q: Who can battle whom, and who is the audience? → A: Three matchups are supported: Guest vs Guest, Logged-in vs Logged-in, and Guest vs Logged-in. Players are kids **and** adults, not only children.
- Q: How should a player log in? → A: Email and password for now; other sign-in methods may be added later.
- Q: What does a logged-in player get that a guest doesn't? → A: A saved nickname, lifetime totals (battles played, wins, losses, ties), and a list of past battles (opponent nickname, scores, date).
- Q: When a friend taps the share link on a phone, where should it open? → A: Open the mobile app with the code pre-filled if installed (iPhone and Android); otherwise open the website's Join page with the code pre-filled.
- Q: How should the speed bonus handle internet delay between the two players? → A: The device reports its own see-to-tap time; the server accepts it only if it is not shorter than the server-measured time minus the round-trip delay, with at most 1 second of delay allowance.
- Q: How should a player delete their account? → A: A "Delete my account" button on the Account screen; the player re-enters their password to confirm; the account, nickname, stats and history are deleted right away.
- Q: Who should be allowed to make an account? → A: Players 13 and older only, confirmed with a required "I'm 13 or older" checkbox at sign-up (no birthdate asked); younger players use guest mode.
- Q: Must a new account confirm its email address before it can be used? → A: No. The player can log in and play immediately; a banner asks them to confirm, and battle history and stats only start saving once the email is confirmed. Password reset also requires a confirmed email.
- Q: What should happen when the guest leaves the waiting room before the battle starts? → A: The room stays open with the same code; the host sees "<friend> left. Share the code again!" and the 10-minute wait timer restarts. Anyone with the code may join the free seat.
- Q: What should happen if both players lose connection and neither returns within 30 seconds? → A: The battle is cancelled: no winner, not saved to anyone's history or totals; a player who comes back later sees "This battle ended. Start a new one?"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start a battle and invite a friend with a room code (Priority: P1)

A child taps "Battle a Friend", enters (or keeps) their nickname, and gets a short room code
and a share link. They tell the code to a friend or family member, who opens the game, taps
"Join a Battle", types the code and their nickname, and both players see each other's
nicknames in a waiting room. When both are in, the host taps Start.

**Why this priority**: Two people cannot battle until they can find each other safely. This is
the entry point for every battle and the place where the kid-safety rules (no public lobbies,
invite-only) are enforced.

**Independent Test**: On two devices, create a room on one, join it on the other with the code,
and confirm both see each other's nickname and the Start button becomes available to the host.

**Acceptance Scenarios**:

1. **Given** a player on the home screen, **When** they tap "Battle a Friend" and confirm their
   nickname, **Then** a battle room is created and a 6-character room code plus a share link are
   shown.
2. **Given** a room code that is open and has one player, **When** a second player enters that
   code and a nickname, **Then** they join the room and both players see both nicknames.
3. **Given** a room that already has two players, **When** a third person enters the code,
   **Then** they see a friendly "This battle is full" message and are not added.
4. **Given** a code that does not exist or has expired, **When** a player enters it, **Then**
   they see a friendly "We can't find that battle. Check the code!" message.
5. **Given** a waiting room with only the host, **When** the host looks at the screen, **Then**
   the Start button is not available and a "Waiting for your friend…" message is shown.
6. **Given** a player opens a share link, **When** the game loads, **Then** the room code is
   pre-filled and they only need to confirm their nickname to join.

---

### User Story 2 - Play a 10-question battle at the same time (Priority: P1)

Once the host taps Start, both players see a short 3-2-1 countdown, then the same flag and the
same four country choices at the same moment. Each player answers on their own device. Faster
correct answers earn more points (the same scoring as solo). After both answer, or the timer
runs out, both see the correct country, whether each of them was right, and the updated
scores. After 10 questions the battle ends.

**Why this priority**: This is the battle itself — the reason the feature exists. Together with
Story 1 it is a complete, playable MVP.

**Independent Test**: With two joined players, start a battle, answer questions on both devices
(some right, some wrong, one timed out), and confirm both devices always show the same question,
the same reveal, and the same scores.

**Acceptance Scenarios**:

1. **Given** two players in a room, **When** the host taps Start, **Then** both devices show a
   3-2-1 countdown and then the first question at the same time (within 1 second of each other).
2. **Given** a question is showing, **When** both players look, **Then** they see the same flag,
   the same four choices in the same order, and the same countdown timer.
3. **Given** a question is showing, **When** one player answers, **Then** their choice is locked,
   they see "Waiting for <friend>…", and the other player sees that their friend has answered
   (but not what they picked).
4. **Given** both players have answered or the timer reaches zero, **When** the question ends,
   **Then** both devices reveal the correct country, show a right/wrong icon and words for each
   player, and show both updated scores.
5. **Given** a player answers correctly, **When** points are awarded, **Then** the points follow
   the same base + speed-bonus rule as solo mode, measured from when the question appeared.
6. **Given** the reveal is showing, **When** 3 seconds pass, **Then** both devices move to the
   next question together, until 10 questions are done.
7. **Given** a battle in progress, **When** questions are chosen, **Then** no flag repeats within
   the battle.

---

### User Story 3 - See who won and play again (Priority: P2)

After the last question, both players see a results screen with both nicknames, scores and
number correct, and a big, friendly winner celebration. If the scores are equal it is a tie and
both are celebrated. The losing player gets an encouraging message. Either player can ask for a
rematch; if both agree, a new battle starts in the same room with new flags.

**Why this priority**: A clear ending and a quick rematch make the battle feel complete and fun,
but a battle is already playable without the rematch.

**Independent Test**: Finish a battle and confirm both devices show the same winner (or tie),
then tap Rematch on both and confirm a new battle starts with the same two players.

**Acceptance Scenarios**:

1. **Given** the 10th question has been revealed, **When** the battle ends, **Then** both devices
   show the same final scores, number correct for each player, and the same result (winner or tie).
2. **Given** the scores are tied, **When** results are shown, **Then** the higher number of correct
   answers wins; if that is also tied, the result is a tie and both players are celebrated.
3. **Given** a player did not win, **When** they see the results, **Then** the message is
   encouraging (e.g. "Great battle! Want a rematch?") and never shaming.
4. **Given** the results screen, **When** both players tap Rematch, **Then** a new battle with the
   same settings and new flags starts in the same room.
5. **Given** the results screen, **When** one player taps Rematch and the other leaves, **Then**
   the remaining player is told their friend left and can go home or create a new room.
6. **Given** the results screen, **When** a player looks, **Then** they can see the flags they
   missed with the correct country names, like the solo summary.

---

### User Story 4 - Host picks region and difficulty for the battle (Priority: P3)

Before starting, the host can choose the region (World, Asia, Europe, Africa, Americas, Oceania)
and difficulty (Easy or Hard), using the same options as solo mode. The guest sees the chosen
settings in the waiting room.

**Why this priority**: Adds variety and lets a parent pick an easier setting for a younger child,
but default World / Easy settings already make a good battle.

**Independent Test**: As host, change the region and difficulty, start the battle and confirm
every flag and choice comes from the chosen pool and the guest saw the settings before starting.

**Acceptance Scenarios**:

1. **Given** the host is in the waiting room, **When** they change region or difficulty, **Then**
   the guest's waiting room updates to show the new settings.
2. **Given** a battle started with Europe / Hard, **When** questions are shown, **Then** every
   flag and every answer choice is a European country.
3. **Given** the guest is in the waiting room, **When** they look at the settings, **Then** they can
   see them but cannot change them.

---

### Edge Cases

- **A player disconnects mid-battle**: the other player sees "<friend> lost connection…" and the
  battle keeps running. If the player comes back within 30 seconds they rejoin at the current
  question with their score intact; questions missed while away count as not answered. If they do
  not return within 30 seconds, the battle ends and the remaining player is shown as the winner
  with a gentle "Your friend had to leave" message.
- **Both players disconnect**: if neither player is back within 30 seconds, the battle is
  cancelled. There's no winner and nothing is saved to history or totals. A player who comes
  back later sees "This battle ended. Start a new one?" and the room closes.
- **A player leaves on purpose** (taps Leave or closes the game): treated the same as a disconnect
  that does not come back.
- **Guest leaves the waiting room before Start**: the room stays open with the same code and
  the guest seat is freed. The host sees "<friend> left. Share the code again!", and the
  10-minute wait timer restarts. Anyone with the code (the same friend or someone new) can join.
- **Host leaves the waiting room before Start**: the room closes and the guest is told "The battle
  was closed" and taken back to Join.
- **Nobody joins**: an open room with only the host expires after 10 minutes of waiting.
- **Both players answer at almost the same time**: each player's speed is measured independently
  from when the question was shown; ties in speed simply give equal bonus.
- **Device clocks differ or a player tampers with the game**: scoring is decided by the game
  server. A device's reported answer time is only trusted within the server's limits (FR-018a), so
  wrong clocks or edited apps cannot claim impossibly fast answers or change scores.
- **One player has a slow connection**: their speed bonus is based on their own see-to-tap time
  (within FR-018a limits), so internet delay of up to 1 second does not cost them points.
- **Same nickname for both players**: allowed; the screen labels them "You" and "<nickname>" so each
  player can always tell who is who.
- **Account deleted during a room or battle**: the player leaves the room first (treated as
  leaving on purpose), then the account is deleted.
- **Under-13 player opens sign-up**: they cannot continue without the checkbox; the screen
  points them to "Play as a guest", and no data is sent until the box is ticked.
- **Wrong password when deleting**: nothing is deleted, and a friendly "That password didn't
  match" message is shown.
- **Inappropriate nickname**: rejected with the same filter and friendly message as solo mode.
- **No internet**: "Battle a Friend" and "Join a Battle" show a friendly "You need internet to
  battle. You can still play solo!" message; solo play is never blocked.
- **App goes to background on mobile**: treated as a disconnect; returning within 30 seconds
  rejoins the battle.
- **Region pool too small for 10 questions**: same top-up rule as solo mode.
- **Room code guessing**: repeated wrong code attempts from one device are slowed down so codes
  cannot be guessed by trying many in a row.

## Requirements *(mandatory)*

### Functional Requirements

**Rooms & joining**

- **FR-001**: A guest player MUST be able to create or join a battle room using only a nickname;
  no email, password, real name, or other personal detail may be requested from a guest. A
  logged-in player MUST be able to create or join using their account, with their account
  nickname pre-filled.
- **FR-001a**: Battles MUST support all three matchups: Guest vs Guest, Logged-in vs Logged-in,
  and Guest vs Logged-in. Both players MUST follow the same rules, timing and scoring whatever
  their sign-in status.
- **FR-001b**: A player MUST be able to create an account and log in with an email address and
  password, and log out. Guest play MUST remain available without an account.
- **FR-001c**: Account sign-up MUST state "Accounts are for players 13 and older" and MUST require
  ticking an "I'm 13 or older" checkbox before the account is created. No birthdate or age
  number may be asked or stored. The sign-up screen MUST tell younger players they can keep
  playing as a guest. The checkbox confirmation MUST NOT be stored beyond the fact that sign-up
  succeeded.
- **FR-001d**: After sign-up, the player MUST be able to log in and battle immediately without
  confirming their email. Until the email is confirmed, the app MUST show a friendly banner
  ("Check your email to save your battles") with a "Send again" option, battles MUST NOT be added
  to that player's history or totals (FR-037), and password reset MUST NOT be offered for that
  email. Battles played before confirming are not saved later.
- **FR-002**: Creating a room MUST produce a 6-character room code using only easy-to-read
  characters (no look-alikes such as 0/O or 1/I/L) and a share link containing that code.
- **FR-002a**: The share link MUST be a normal web address. On iPhone and Android, if the mobile app
  is installed, tapping it MUST open the app on the Join screen with the code pre-filled
  (iPhone and Android app links). If the app is not installed, or on a computer, it MUST open the
  website's Join page with the code pre-filled.
- **FR-003**: Room codes MUST be unique among open rooms and MUST stop working once the room is
  closed or expired.
- **FR-004**: A player MUST be able to join a room only by entering its code or opening its share
  link. There MUST be no public list of rooms, no matchmaking with strangers, and no searchable
  player profiles.
- **FR-005**: A room MUST hold exactly two players: the host (creator) and one guest. Further join
  attempts MUST be refused with a friendly "full" message.
- **FR-006**: An open room with no guest MUST expire after 10 minutes; a finished room with no
  activity MUST close after 10 minutes.
- **FR-007**: The system MUST limit repeated failed join attempts from the same device (e.g. no
  more than 10 wrong codes per minute) to prevent code guessing.
- **FR-008**: Nicknames MUST follow the same rules and filter as solo mode (1–12 characters,
  inappropriate words rejected). The nickname saved on the device MUST be pre-filled.

**Battle setup**

- **FR-009**: The host MUST be able to choose region and difficulty using the same options and
  pools as solo mode; the default is World / Easy.
- **FR-010**: The guest MUST see the current settings in the waiting room and MUST NOT be able to
  change them.
- **FR-011**: Only the host MUST be able to start the battle, and only when both players are in
  the room.

**Playing**

- **FR-012**: A battle MUST consist of 10 questions with no repeated question flag, chosen from the
  selected region and difficulty using the same question rules as solo mode (one correct country
  and three different wrong choices from the same pool).
- **FR-013**: Both players MUST receive the identical question, choices and choice order.
- **FR-014**: Each question MUST start for both players at the same moment (within 1 second) after
  a 3-2-1 countdown before the first question.
- **FR-015**: Each question MUST have a 20-second timer. The battle MUST NOT offer the solo
  "Relaxed" (no timer) setting.
- **FR-016**: Each player's first answer per question MUST be final; later taps are ignored.
- **FR-017**: A question MUST end when both players have answered or the timer reaches zero,
  whichever comes first. Unanswered questions count as not correct and earn 0 points.
- **FR-018**: Correct answers MUST be scored with the same base + speed-bonus rule as solo mode,
  with response time measured from when the question was shown on the player's device.
- **FR-018a**: To keep the speed bonus fair across slow and fast connections, each device MUST
  report its own time from showing the flag to the tap. The server MUST accept the reported time
  only if it is no shorter than the server-measured time (question sent → answer received) minus
  that player's measured round-trip delay, and MUST never allow more than 1 second of delay. If
  the reported time fails this check, the server MUST use the shortest time it would allow. An
  answer that reaches the server after the 20-second timer (plus the same 1-second allowance)
  MUST count as not answered.
- **FR-019**: The game server MUST be the single source of truth for question order, timing,
  answer checking and scores. A player's device MUST NOT be able to set its own score, change
  the correct answer, or see the correct answer before the question ends.
- **FR-020**: While waiting, a player MUST see whether their friend has answered, but MUST NOT see
  which choice the friend picked until the reveal.
- **FR-021**: After each question both players MUST see the correct country, a right/wrong icon and
  words for each player, and both scores. Feedback MUST NOT rely on color alone.
- **FR-022**: After a reveal, both players MUST advance to the next question together after 3
  seconds.

**Ending & rematch**

- **FR-023**: After the 10th question both players MUST see the same results: both nicknames, both
  scores, number correct for each, and the winner.
- **FR-024**: The winner MUST be the player with the higher score; if scores tie, the player with
  more correct answers wins; if that also ties, the result MUST be a tie.
- **FR-025**: Results MUST celebrate the winner (or both, on a tie) and MUST show an encouraging,
  non-shaming message to the other player.
- **FR-026**: The results screen MUST list the flags each player missed with the correct country.
- **FR-027**: Both players MUST be able to request a rematch; a new battle starts in the same room
  with the same settings and new flags only when both agree.

**Accounts & history**

- **FR-036**: A logged-in player's nickname MUST be saved to their account and pre-filled on any
  device they log in on.
- **FR-037**: For each logged-in player with a confirmed email (FR-001d), the system MUST keep lifetime totals (battles played,
  wins, losses, ties) and a list of their past battles showing the opponent's nickname, both
  scores, the result and the date. Guests get no saved history or totals.
- **FR-038**: Battle history MUST store only the opponent's nickname as shown in that battle; it
  MUST NOT store or reveal the opponent's email or account details. A logged-in player MUST only be
  able to read their own history and totals.
- **FR-039**: A battle that ends early because a player left or disconnected MUST still count in
  history and totals (win for the remaining player, loss for the player who left). A battle cancelled because both players
  disconnected MUST NOT count (FR-028).
- **FR-040**: A logged-in player MUST be able to delete their account from the Account screen on
  web, iPhone and Android. Deletion MUST require re-entering the password, MUST happen
  immediately (no waiting period), and MUST permanently remove the account, its email, nickname,
  lifetime totals and battle history. Afterwards the player is logged out and can keep playing as
  a guest. Past battle history entries in **other** players' accounts keep only the nickname
  snapshot and are not affected.

**Connection & safety**

- **FR-028**: If a player loses connection, the other player MUST be told, and the absent player
  MUST be able to rejoin within 30 seconds with their score kept. After 30 seconds without
  return, the battle MUST end with the remaining player as winner. If **both** players are away
  for more than 30 seconds, the battle MUST be cancelled with no winner, MUST NOT count in any
  history or totals, and the room MUST close.
- **FR-029**: If the host leaves before the battle starts, the room MUST close and the guest MUST be
  told kindly and returned to the Join screen.
- **FR-029a**: If the guest leaves before the battle starts, the room MUST stay open with the same
  code, the guest seat MUST be freed for anyone with the code, the host MUST be told kindly, and
  the 10-minute waiting expiry (FR-006) MUST restart.
- **FR-030**: Battle mode MUST NOT include chat, free-text messages, voice, photos, or links between
  players. The only player-entered text visible to the other player is the nickname.
- **FR-031**: Battle mode MUST NOT collect or store any personal data beyond the nickname, the
  data needed to run the room and score the battle, and (for logged-in players only) the account
  email and password held by the sign-in service. A player's email MUST never be shown to the other
  player. Finished battle records MUST be deleted within 24 hours, except the per-player battle
  history and totals kept for logged-in players (FR-036/FR-037).
- **FR-032**: Each player MUST only be able to read data for the room they are in and MUST only be
  able to submit answers for themselves.
- **FR-033**: When there is no network, battle entry points MUST show a friendly message and MUST
  NOT block or slow down solo play.
- **FR-034**: Battle mode MUST be available on both web and mobile, and a web player MUST be able
  to battle a mobile player.
- **FR-035**: All battle screens MUST meet the same accessibility rules as solo mode: large tap
  targets, simple words, screen-reader labels, readable contrast, and mutable sound.

### Key Entities

- **Battle Room**: A private space for two players. Has a room code, status (waiting, playing,
  finished, closed), host, optional guest, chosen region and difficulty, and expiry time.
- **Player Seat**: One of the two places in a room. Holds a nickname, role (host or guest),
  connection status, whether they asked for a rematch, and whether the player is a guest or
  logged in. A guest seat is not linked to any real identity; a logged-in seat is linked to the
  player's account.
- **Battle**: One 10-question match inside a room (a room can hold several via rematch). Has the
  ordered list of questions, current question number, start time, and final result.
- **Battle Question**: One flag question inside a battle: the correct country, four choices in a
  fixed order, and the time it was shown and closed.
- **Answer**: A player's answer to one question: the chosen country (or none), the response time,
  whether it was correct, and points earned.
- **Battle Result**: Final scores, correct counts, and the winner or tie for one battle.
- **Player Account**: A logged-in player's account (email + password) with a
  saved nickname. Guests have no account. Deleting it removes its stats and history (FR-040).
- **Player Stats**: Lifetime totals for one account: battles played, wins, losses, ties.
- **Battle History Entry**: One past battle for one account: opponent nickname, own score,
  opponent score, result (win/loss/tie) and date. Kept after the room's 24-hour cleanup.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Two players on separate devices can go from the home screen to the first question of
  a battle in under 60 seconds, including sharing the code.
- **SC-002**: Both players see each new question and each reveal within 1 second of each other in
  at least 95% of questions on a normal home internet connection.
- **SC-003**: 100% of battles end with both devices showing identical final scores and result.
- **SC-004**: 0 battles can be joined without the room code or link, and 0 rooms accept a third
  player.
- **SC-005**: Attempts to submit a score, change an answer after locking, or read the correct
  answer early are rejected 100% of the time in testing.
- **SC-006**: A player who drops off for up to 30 seconds can rejoin and finish the battle in at
  least 95% of tests.
- **SC-007**: In playtests with children aged 6–10, at least 85% can join a friend's battle using a
  spoken room code without adult help.
- **SC-008**: In playtests, at least 70% of finished battles lead to a rematch request.
- **SC-009**: Zero results or loss messages are judged "mean" or "sad" in a parent/child review.

## Assumptions

- **Scope is 1v1 only.** 2v2 and Royal Rumble (allowed by the constitution) are future features
  and are not part of this spec.
- **Audience is kids and adults.** Flag Rumble is played by children and by adults; the battle
  must stay safe and simple for kids while being fine for adults too. Accounts are for players
  13 and older (self-confirmed, FR-001c); children under 13 play as guests.
- **Guest or logged in.** A guest gets an anonymous, account-free session in the backend so rooms
  and answers can be protected. A player may instead be logged in with an account. Either kind of
  player can battle either kind (see FR-001a). Logged-in players sign in with email and password
  (Supabase Auth); other sign-in methods (e.g. Google/Apple) are out of scope for now and may be
  added later.
- **Backend is Supabase** (per the constitution). The project owner will create the Supabase project
  and provide its URL, public (anon) key and any server-side keys later as environment
  configuration. Until then, the feature is built and tested against local/mocked configuration.
- **No Supabase CLI login.** Setup, migrations and deployment MUST NOT rely on the Supabase CLI
  account login (`supabase login`) on a developer's machine. Credentials come only from
  environment variables / CI secrets supplied by the owner; secret keys are never committed and
  only the public key ships in the apps.
- Battle reuses the solo game's rules for question generation, region/difficulty pools, nickname
  filtering and speed scoring, so both modes stay consistent.
- Players are expected to have a stable internet connection during a battle; short drops (up to
  30 seconds) are handled, longer ones end the battle.
- Battles are casual: no public leaderboards or rankings. Guests keep no history; logged-in
  players keep their own private battle history and lifetime totals (FR-036–FR-039).
- Typical play is two kids or a child and a parent who know each other and share the code in
  person, by voice, or through a family messaging app outside the game.
- Text is English only, like solo mode.
