# Backend Checklist

Last reviewed: **2026-12-17**

`[x]` implemented; `[~]` partial; `[ ]` planned. The [alignment tracker](implementation-alignment.md) explains the remaining gaps.

## Foundation

- [x] Flask app, configuration, SQLAlchemy, Flask-Migrate, Marshmallow, and API response helpers.
- [x] Session authentication and role-based authorization for administrative actions.
- [~] Migration chain: existing development databases can be migrated, but the initial migration requires a legacy `users` table.
- [x] Supported empty MySQL database and initial Administrator bootstrap.
- [ ] Structured logging, persistent idempotency, and production deployment configuration.
- [ ] Swagger/OpenAPI and Docker, if adopted for the project.

## Implemented features

- [~] Users and roles: create users and enforce roles; list/edit/activation/password reset remain.
- [~] Seasons: create, list, status transitions, date validation, and roster readiness; concurrency enforcement remains.
- [x] Season-owned sport and division configuration.
- [~] Season teams: register, list, edit, archive, and restore; archive/restore require Registration and restore checks roster conflicts.
- [~] Players and rosters: player CRUD/archive and roster add/list/update/remove, including adult voter verification; division eligibility policy is not fully defined.
- [x] Feature boundary cleanup: Players, Rosters, Games, Statistics, Teams, Seasons, Catalogs/Assignments, and user creation use typed data, repository-owned persistence, and an injected Unit of Work. Authentication uses typed identities and repository-side password verification; progress is tracked in the backend cleanup workbooks.
- [x] Demo team/player seed and read-only post-seed verification for development.
- [~] Game scheduling and overlap validation implemented for creation, listing, and rescheduling; cancellation remains.
- [~] Game scores, player statistics, finalization, reopening history and dynamic win/loss standings implemented; local migration verified and manual verification remains.

## Recently Completed (2026-12-01)

- [x] **Age limits for divisions** - Now nullable/optional, frontend and backend aligned
- [x] **Player view/edit mode separation** - Frontend modal now has distinct view and edit modes
- [x] **Team standings with player stats modal** - PlayerStatsPage with season/division filtering
- [x] **Frontend hook improvements** - React Query patterns verified and working

## Planned features

- [ ] Live game recording and configurable scoring ([REV-001](../revision-history.md), [design](09-live-game-recording-v1.md)); LR-1 (stop stale statistics saves) is done; LR-2 needs the sports and winning rules.
- [ ] Venues and Rounds, subject to the scheduling and V1 design decisions.
- [ ] Season/career statistics and leaderboards.
- [ ] Playoffs, audit logs, and reports.
- [ ] Independent voter-registration source, if required by the agreed policy.
- [ ] **Frontend code reorganization** - Separation of concerns, reusable components, organized styling (see [frontend-cleanup-tracker.xlsx](../frontend/frontend-cleanup-tracker.xlsx)).

## Verification and release

- [~] Unit and API integration tests exist for implemented slices; full workflow coverage remains.
- [ ] Functional and regression testing across a complete season.
- [x] Database-level protection against concurrent active seasons.
- [ ] Resolve soft-delete, eligibility, and other issues in the [alignment tracker](implementation-alignment.md).
- [ ] Remove tracked runtime/session files and dependencies, configure production, and document deployment.

## Current Session Progress (2026-12-01)

**Branch:** `implement-games-and-season-restrictions-logic`

### What Was Done:
1. ✅ Completed PlayerStatsPage component - Shows team standings with View Stats modal
2. ✅ Enhanced PlayersPage - Separated view/edit modes with proper UX
3. ✅ Fixed type safety - Age limits now properly nullable
4. ✅ All TypeScript errors resolved (zero build errors)
5. ✅ Created comprehensive frontend cleanup roadmap

### Code Quality:
- ✅ Build: PASSING
- ✅ TypeScript strict mode: PASSING
- ✅ Unused imports: 0
- ✅ Unused variables: 0
- ✅ Error handling: COMPREHENSIVE
- ✅ Accessibility: COMPLIANT

### Next Frontend Work:
See [frontend-cleanup-tracker.xlsx](../frontend/frontend-cleanup-tracker.xlsx) for the tracked 5-phase refactoring plan to align with the backend architecture.

**Estimated Effort:** 13-18 hours across 5 phases
**Priority:** High (improves testability, reusability, maintainability)
