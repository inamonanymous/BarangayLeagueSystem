# Workflows and Use Cases

> **Version 1 target workflows:** Some steps below are planned rather than
> implemented, particularly aggregate statistics and playoffs. For actual
> behavior and code entry points, use the [current feature flowcharts](../diagrams/system-feature-flowcharts.md)
> and [implementation tracker](implementation-alignment.md).

## Overview

This document defines the primary business workflows and use cases of the Barangay League Management System.

The workflows describe how users interact with the system to accomplish league-related tasks.

Version 1 focuses on supporting manual league administration while maintaining flexibility for future enhancements.

---

# 1. Create Season

## Actor

Administrator

## Description

Allows an administrator to create a new league season.

## Preconditions

* Administrator is authenticated.
* Administrator supplies valid season details.

## Main Flow

1. Administrator navigates to the Season Management module.
2. Administrator selects "Create Season".
3. Administrator enters season information.
4. System validates the input and creates the season with an initial status of `PLANNING`.
5. Administrator can then create sports for the season and divisions for each sport.

## Postconditions

* New season is successfully created.

---

# 2. Register Team to Season

## Actor

Administrator

## Description

Allows an administrator to register a team for a specific season and division.

## Preconditions

* Season exists.
* The sport and division are assigned to the season.
* Season is in Registration and its inclusive registration window, if set, is open.

## Main Flow

1. Administrator selects a season.
2. Administrator selects the sport and division.
3. Administrator enters the team and barangay details.
4. System validates the registration window and team details.
5. System creates the season team.

## Postconditions

* Team becomes an official participant of the season.

---

# 3. Register Player

## Actor

Administrator

## Description

Allows an administrator to create player records.

## Preconditions

* Administrator is authenticated.

## Main Flow

1. Administrator navigates to Player Management.
2. Administrator enters player information.
3. System validates duplicate records.
4. System saves the player record.

## Postconditions

* Player is available for future roster assignments.

---

# 4. Assign Player to Team Roster

## Actor

Administrator

## Description

Allows an administrator to assign players to a team's seasonal roster.

## Preconditions

* Team is registered in a season.
* Player exists.
* Season roster is open.

## Main Flow

1. Administrator selects a participating team.
2. Administrator selects players.
3. Administrator assigns jersey numbers.
4. System validates roster rules.
5. System saves roster assignments.

## Postconditions

* The roster links are saved. Adult additions require administrator-entered
  voter verification; division gender eligibility is not yet enforced.

---

# 5. Create Game Schedule

## Actor

Administrator

## Description

Allows an administrator to manually create game schedules.

Current implementation: schedules are created only while the season is Ongoing.
Each game uses a free-text venue and local start/end times (whole seconds or less
precision; no timezone offsets); Rounds and managed venues are deferred.
Administrators may also reschedule a game before its
original start while the season is Ongoing; the new start must be in the future.
The original teams remain unchanged and the same overlap checks apply. The
before-start check uses the server's local clock.

## Preconditions

* Season is Ongoing.
* Two different, non-archived teams are registered in the same division.

## Main Flow

1. Administrator selects season, sport, and division.
2. Administrator selects two participating teams.
3. Administrator enters start/end date and time and a venue name.
4. System rejects overlapping games for either team or the normalized venue name.
5. System creates the schedule.

## Postconditions

* Scheduled game becomes visible to users.

---

# 6. Record Game Results

Current implementation accepts draft scores and player statistics from an
Administrator or Encoder from the scheduled start while the season is Ongoing,
including tied scores.
Player statistics are editable from the scheduled start, even without scores.
An Administrator configures statistics per season sport before the first game
statistics are saved. If a scoring statistic is configured, saving statistics
updates the scores from player and team points; otherwise scores are entered
manually.

## Actor

Encoder

## Description

Allows an encoder to record game scores and player statistics.

## Preconditions

* Game schedule exists.
* Game status is not finalized.

## Main Flow

1. Encoder selects a scheduled game.
2. Encoder enters or updates scores.
3. Encoder records player statistics.
4. System validates encoded data.
5. System saves the game record.

## Postconditions

* Game data is stored.
* Game remains editable until finalized.

## Live Recording (REV-001, planned)

1. Administrator starts live recording and assigns an encoder to each team.
2. Encoders tap a player and an action; mistakes are undone, not overwritten.
3. Administrator ends the live game, then reviews and finalizes it.

See [live game recording](09-live-game-recording-v1.md).

---

# 7. Finalize Game

## Actor

Administrator

## Description

Allows an administrator to officially finalize a game.

## Preconditions

* Game results have been encoded.
* The scheduled end has passed and the scores identify a winner.
* Game is not yet finalized.
* Every rostered player is marked Played or DNP, each team has a Played player,
  and required statistics are entered for players who played.
* Where score matching is configured, player scoring values and any enabled
  team points equal each team's official score.

## Main Flow

1. Administrator reviews game information.
2. Administrator selects "Finalize Game".
3. System validates game completeness.
4. System marks the game as `FINALIZED`.
5. System calculates standings from finalized results.

## Postconditions

* Game becomes official.
* Standings are recalculated.
* Encoders can no longer edit the game.

---

# 8. Reopen Finalized Game

Current implementation records each reopening reason, actor, previous scores,
finalizer and timestamps in dedicated history; general audit logging is planned.

## Actor

Administrator

## Description

Allows an administrator to reopen finalized games for corrections.

## Preconditions

* Game status is `FINALIZED`.

## Main Flow

1. Administrator selects a finalized game.
2. Administrator selects "Reopen Game".
3. Administrator provides a reason.
4. System changes the game status to `FOR_ENCODING`.

## Postconditions

* Game becomes editable again.
* System records the action in the audit log.

---

# 9. View Standings

## Actors

Administrator, Encoder, Viewer

## Description

Allows users to view current team standings.

## Preconditions

* Finalized games exist.

## Main Flow

1. User selects season, sport, and division.
2. System retrieves standings.
3. System displays rankings.

## Postconditions

* User can view updated standings.

---

# 10. Create Playoff Bracket

## Actor

Administrator

## Description

Allows an administrator to manually create playoff brackets.

## Preconditions

* Regular season has concluded.

## Main Flow

1. Administrator selects the season and division.
2. Administrator manually selects qualified teams.
3. Administrator manually assigns seeds.
4. System generates playoff matchups.

## Postconditions

* Playoff bracket is created.

---

# 11. Record Playoff Results

## Actor

Encoder

## Description

Allows an encoder to record playoff game results.

## Preconditions

* Playoff bracket exists.
* Playoff game has been scheduled.

## Main Flow

1. Encoder selects playoff game.
2. Encoder records scores and player statistics.
3. Administrator finalizes the game.
4. System advances the winning team.

## Postconditions

* Bracket progression is updated.

---

# 12. Archive Season

## Actor

Administrator

## Description

Allows an administrator to archive completed seasons.

## Preconditions

* Season status is `COMPLETED`.

## Main Flow

1. Administrator selects a completed season.
2. Administrator confirms archival.
3. System archives the season.

## Postconditions

* Season becomes read-only.
* Historical records remain accessible.

---

# Season Lifecycle

A season progresses through the following statuses:

```text
PLANNING
    ↓
REGISTRATION
    ↓
ONGOING
    ↓
COMPLETED
    ↓
ARCHIVED
```

---

# Game Lifecycle

A game progresses through the following statuses:

```text
SCHEDULED
    ↓
FOR_ENCODING
    ↓
FINALIZED
```

Additional statuses:

```text
CANCELLED
POSTPONED
```

Only `FINALIZED` games affect standings and statistics.

---

# Design Outcome

The workflow design ensures:

✔ Clear separation of responsibilities
✔ Controlled game finalization process
✔ Historical record preservation
✔ Consistent standings computation
✔ Extensibility for future tournament formats

---
