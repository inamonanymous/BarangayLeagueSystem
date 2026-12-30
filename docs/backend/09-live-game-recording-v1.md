# Live Game Recording and Configurable Scoring

> **Status: In progress. LR-1 is implemented; everything else is planned.**
> Changes to this design are logged in [revision-history.md](../revision-history.md).

## 1. Goal

Let encoders record a game while it is played, so officials do not have to write
on paper first. Recording after the game, including from a paper sheet, stays
supported.

## 2. Current behaviour and its limits

- `PUT /api/v1/games/{id}/statistics` replaces all statistics of a game with the
  submitted sheet. Since LR-1, a save from an outdated copy is rejected instead
  of erasing another encoder's work, but the second encoder must re-enter it.
- A sport has configurable statistics, with at most one scoring statistic.
- Scores are two whole numbers. There is no support for sets or for points
  given to the opponent by a player's action.

## 3. Design

### 3.1 Entry log

Every recording is a new entry such as "Juan, +2 points". Entries are never
overwritten. Removing one marks it as voided and keeps who did it and why.

| Situation | Entry source |
| --- | --- |
| Tapped during the game | `LIVE` |
| Missing action added or fixed after the game | `CORRECTION` |
| Total copied from a paper sheet | `SHEET` |

The existing `player_game_statistics`, `game_team_points` and game score columns
hold the totals of the non-voided entries. They are updated in the same
transaction as the entry, so standings, player statistics and finalization keep
reading the same tables.

A finalized game accepts no entries or voids until an Administrator reopens it.

### 3.2 No duplicates, no overlaps

- Each entry carries a `client_event_id` (UUID) created by the device. Sending
  it again returns the stored entry and adds nothing.
- During a live game, each team is assigned to an encoder, and the server rejects
  entries for a team the user is not assigned to. An Administrator may record
  for either team.
- Sheet saves, manual score saves and finalization carry the `stats_version`
  they were loaded with. An outdated version is rejected with HTTP 409. Saves
  increase the version. The screen keeps the typed values until the encoder
  chooses to load the latest data; there is no forced overwrite. Entry log
  writes (LR-4) must increase the version too.

### 3.3 Scoring is configuration

The Administrator configures each season sport. Code must never branch on a
sport name.

**Actions** are the buttons encoders tap:

| Label | Statistic | Statistic value | Score value | Score goes to |
| --- | --- | --- | --- | --- |
| 3-pointer | Points | 3 | 3 | Own team |
| Rebound | Rebounds | 1 | 0 | Nobody |
| Ace | Aces | 1 | 1 | Own team |
| Service error | Errors | 1 | 1 | Opponent |

An entry copies these values when it is created, so later edits to an action do
not change past games.

**Scoring method** decides the winner:

| Method | Settings | Game score | Examples |
| --- | --- | --- | --- |
| `TOTAL` | number of periods | sum of points | Basketball, football |
| `SETS` | sets to win, points per set, deciding set points, win by, optional point cap | sets won | Volleyball, badminton |
| `DECLARED` | none | 1 for the winner, 0 for the loser | Chess |

For `SETS`, the server derives each set score from entries with the same
`period_number`. A paper sheet records each set score as team entries.

Settings and actions lock when a sport's first entry is recorded.

### 3.4 Live game flow

1. The Administrator starts live recording and assigns an encoder to each team.
2. Encoders tap a player, then an action.
3. Screens poll for new entries every few seconds.
4. Encoders or the Administrator advance the period or set.
5. The Administrator ends the live game, marks unused players as DNP, reviews
   and finalizes it as today.

Recording an action marks the player as Played. A required statistic with no
entries counts as zero for a player who played.

## 4. Data changes

| Table | Change |
| --- | --- |
| `sport_statistic_configurations` | Add `scoring_method` and its settings. |
| `sport_actions` (new) | `season_sport_id`, `label`, `statistic_type_id` (nullable), `statistic_value`, `score_value`, `score_side` (`OWN`, `OPPONENT`, `NONE`). |
| `game_events` (new) | `game_id`, unique `client_event_id`, `team_id`, `player_id` (nullable), `action_id` (nullable), copied statistic and score values, `period_number`, `source`, `recorded_by`, `created_at`, `voided_by`, `voided_at`, `void_reason`. |
| `game_encoders` (new) | `game_id`, `team_id`, `user_id`. |
| `games` | Add `stats_version`, `live_state`, `current_period`. |

Existing sports default to `TOTAL`. Existing games keep their stored totals. The
first time such a game is edited through the entry log, its totals are first
saved as `SHEET` entries.

## 5. API changes

| Method and path | Purpose | Role |
| --- | --- | --- |
| `PUT /games/{id}/statistics` (change) | Require `stats_version` (done, LR-1); write differences as entries (LR-4). | Administrator, Encoder |
| `PUT /games/{id}/result` (change) | Require `stats_version` (done, LR-1). | Administrator, Encoder |
| `POST /games/{id}/finalize` (change) | Require `stats_version` (done, LR-1). | Administrator |
| `PUT /season-sports/{id}/scoring-configuration` | Save method, settings and actions. | Administrator |
| `POST /games/{id}/live` / `DELETE /games/{id}/live` | Start or end live recording, assign encoders. | Administrator |
| `POST /games/{id}/events` | Add one entry. Repeating a `client_event_id` is safe. | Assigned Encoder, Administrator |
| `GET /games/{id}/events?after={event_id}` | Poll new entries, voids and current score. | Administrator, Encoder |
| `POST /games/{id}/events/{event_id}/void` | Undo an entry. | Recorder, Administrator |

Polling must also report voids, so it needs a change sequence or must return
voided event IDs; a plain "newer than ID" query would miss them.

## 6. Code changes

### Backend (`backend/app`)

| Area | Change |
| --- | --- |
| `domain/models` | New models; new columns on games and statistic configuration. |
| `migrations/versions` | One migration per milestone, with defaults for existing rows. |
| `application/statistics` | Action and method validation; version check. |
| `application/game_events` (new) | Service, policy and types, following the roster and game pattern. |
| `application/scoring` (new) | One small calculator per scoring method, used by saving and finalization. |
| `application/games` | Live state; finalization uses the scoring calculator instead of fixed rules. |
| `infrastructure/database` | New event repository; replace delete-and-reinsert with total updates. |
| `api/v1`, `schemas` | Endpoints and validation above. |
| `scripts` / seed data | Optional editable presets as data, not as code branches. |

Writes use the injected Unit of Work. Live entries should lock only their game
row, not the global schedule lock, so games on different courts do not wait for
each other. Verify lock ordering and concurrency on disposable MySQL.

### Frontend (`frontend/src`)

| Area | Change |
| --- | --- |
| `shared/api/statistics.ts`, new `gameEvents.ts` | New payloads and calls. |
| `StatisticConfigurationEditor.tsx` | Add method settings and action buttons editor. |
| `GameStatisticsPanel.tsx` | Send `stats_version`; show a reload message on conflict; read-only while live. |
| New live recording page and hooks | Phone-friendly buttons, recent entries, undo, polling. |
| `GameDetailsPage.tsx`, `GameResultControls.tsx` | Start/end live; show set scores. |

## 7. Milestones

Do them in order. Each ends with tests, updated documents and its own commit.

| ID | Milestone | Done when |
| --- | --- | --- |
| LR-1 | Stop silent overwrites with `stats_version` (**done**) | A stale save returns 409 and nothing is lost. |
| LR-2 | Scoring methods and set scores | Total, sets and declared games finalize correctly. |
| LR-3 | Configurable actions | An Administrator builds buttons for a sport without code changes. |
| LR-4 | Entry log, totals, undo and corrections | Totals always equal non-voided entries; retries add nothing. |
| LR-5 | Live mode and encoder screen | Two encoders record one game at once without losing or doubling entries. |
| LR-6 | Offline queue (optional) | Entries made without signal are sent once after reconnecting. |

Playoffs follow LR-5.

## 8. Open decisions

| ID | Question | Proposed default |
| --- | --- | --- |
| D-1 | Which sports and set rules does the barangay use? | Confirm before LR-2. |
| D-2 | Are draws allowed? Standings currently track only wins and losses. | No draws. |
| D-3 | How are forfeits and defaults recorded? | Not covered yet. |
| D-4 | Is a game clock needed? | No, only period or set number. |
| D-5 | How reliable is the internet at the courts? | Decides whether LR-6 is required. |
| D-6 | May a `DECLARED` game be recorded per player, such as individual chess? | No; games remain team against team. |
