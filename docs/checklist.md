# Project Roadmap

Last reviewed: **2026-12-17**

This roadmap describes the current implementation and proposed next milestones. `[x]` means implemented, `[~]` means partial, and `[ ]` means planned. Design documents may describe features that are not implemented; see the [alignment tracker](backend/implementation-alignment.md) for known differences.

## Current progress

- [x] Flask API, React frontend, SQLAlchemy, migrations, and test setup.
- [x] Session login/logout and current-user lookup.
- [~] Users and roles: role checks and Administrator-created users exist; account management remains.
- [~] Seasons, sports, and divisions: lifecycle and season-owned configuration exist; stronger database enforcement and usability work remain.
- [~] Players and eligibility: player CRUD/archive and adult voter verification exist; an independent voter-registration source and division eligibility rules remain unresolved.
- [~] Teams and rosters: registration, edits, archive/restore, roster management, and the minimum-roster gate before Ongoing exist. Team archive/restore is restricted to Registration, with conflict checks on restore.
- [x] Guided division-to-team-to-roster frontend, roster-readiness indicators, and development demo data.
- [~] Manual game scheduling: create, list, and reschedule games in Ongoing seasons, with start/end overlap checks; cancellation and managed venues remain.
- [~] Results and standings: score entry, configurable per-sport game statistics, finalization, reasoned reopening, and calculated standings are implemented; manual verification remains.
- [~] Dashboard: basic account dashboard exists; league reporting is planned.
- [x] **Player Statistics Page** - Team standings display with modal for detailed player stats (NEW 2026-12-01)
- [x] **Frontend modal enhancements** - Separated view/edit modes with improved UX (NEW 2026-12-01)

## Proposed implementation order

### Season isolation

- [~] Migration implemented and tested; the local development database was
  backed up, restore-tested and migrated. Other targets need their own backup
  and migration.
- [x] Create and edit sports within a season and divisions within a season
  sport, only in Planning or Registration; players remain reusable.
- [x] Update roster readiness, roster and scheduling queries, seed scripts,
  frontend, tests and documentation; keep venue conflicts global.
- [ ] Back up before migration; verify it with actual existing data on a disposable
  database. Remove unassigned legacy catalog records only
  after backup. See the [design and implementation tracker](backend/implementation-alignment.md#season-owned-sports-and-divisions)
  and the **Season Isolation** Excel sheets.

1. **Complete and validate a test season**
   - [ ] Resolve incomplete team rosters before moving the season to Ongoing.
   - [x] Decide post-registration team archive behavior.
   - [ ] Document outstanding eligibility rules.
2. **Manual game scheduling**
   - [x] Schedule only during Ongoing; use local start/end times and free-text venues; defer Rounds.
   - [x] Add migration, backend service, API, conflict checks, and tests.
   - [x] Add a schedule creation and listing interface.
   - [x] Reschedule a game before its start, retaining its teams.
   - [ ] Define cancellation and managed venue workflows.
3. **Results and standings**
   - [x] Record and finalize game scores, and reopen with a recorded reason.
   - [x] Calculate and display standings from finalized games.
   - [x] Back up, restore-test and migrate the local database.
   - [ ] Manually verify results, statistics and standings; back up and migrate other target databases separately.
4. **Live game recording** ([REV-001](revision-history.md), [design](backend/09-live-game-recording-v1.md)); do before playoffs
   - [x] LR-1: stop stale saves from overwriting statistics.
   - [ ] LR-2: scoring methods and set scores.
   - [ ] LR-3: configurable actions.
   - [ ] LR-4: entry log, undo and corrections.
   - [ ] LR-5: live mode and encoder screen.
   - [ ] LR-6: offline queue (optional).
5. **Later competition features**
   - [ ] Season/career statistics, playoffs, dashboard reporting, and venues as needed by the agreed scheduling design.

## Foundation and documentation

- [x] Project overview, features, roles, workflows, business rules, database design, ERD, architecture, tech stack, and API specification documents.
- [x] Frontend overview, architecture, and route reference.
- [x] Use-case and component diagrams.
- [x] Feature-by-feature activity flowcharts, including standalone PlantUML previews.
- [ ] Frontend coding standards and sequence diagrams.
- [ ] Logging, persistent API idempotency, and broader reusable frontend components.
- [ ] Reconcile the planned API and design documents with implemented behavior as features change.
- [~] **Frontend cleanup roadmap** - Separation of concerns, component architecture, styling organization (tracked in [frontend-cleanup-tracker.xlsx](frontend/frontend-cleanup-tracker.xlsx)).

## Testing and release readiness

- [~] Unit and API integration tests cover implemented features; broader end-to-end testing remains.
- [ ] Functional and regression testing of complete league workflows.
- [x] Initialize a fresh MySQL database and bootstrap the first Administrator.
- [x] Enforce the one-active-season rule safely under concurrent requests.
- [ ] Review soft-delete, eligibility, and production configuration decisions.
- [ ] Remove tracked runtime/session files and generated dependencies; add appropriate ignore rules before publishing.
- [ ] Production database, deployment, operational documentation, and V1 release.

## Recent Session Updates (2026-12-01)

**What was completed:**
- PlayerStatsPage component fully implemented with season/division filtering
- PlayersPage enhanced with view/edit mode separation
- Age limits now properly typed as nullable
- Zero TypeScript errors, build passes
- Comprehensive frontend architecture recommendations created

**What to work on next:**
1. Frontend code reorganization (follow [frontend-cleanup-tracker.xlsx](frontend/frontend-cleanup-tracker.xlsx)).
   - Extract query/mutation hooks
   - Separate sub-components
   - Organize styling into CSS modules
   - Create shared component library
2. Detailed player statistics display in modal
3. Continue the backend feature cleanup checklist; Teams, user creation, and Authentication boundary cleanup are complete.

See the [backend checklist](backend/checklist.md) for a backend-focused breakdown.
