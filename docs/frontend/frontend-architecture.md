# Frontend Architecture

## Current implementation

The frontend is a React and TypeScript single-page application built with Vite.
[main.tsx](../../frontend/src/main.tsx) provides React Router and a TanStack
Query client; [App.tsx](../../frontend/src/App.tsx) defines browser routes.
See [Frontend Routes and URLs](frontend-routes.md) for pages and API endpoints.

Feature-specific pages and components live in `frontend/src/features/`.
Shared API functions, layout, and components are under `frontend/src/shared/`.
The season workspace separates setup, teams and rosters, schedule, results, and
standings. A dedicated game page contains scores and player statistics. The
main layout uses a desktop sidebar and a collapsible mobile menu.

## Data flow and state

Feature-specific modules under `shared/api/` define typed API calls for
authentication, seasons, teams, rosters, players, games, and statistics. They
use a common Axios client and shared API error parsing. Screens retain their
existing error-message priorities and fallbacks.

Feature hooks coordinate API calls using Axios and session cookies. TanStack
Query manages server data and mutations; local React state manages selections,
forms, and feedback. Feature components render the forms, lists, and summaries.
The backend independently enforces permissions and business rules, even where
the UI hides or disables actions.

Shared query keys are defined in `shared/queryKeys.ts`, and reusable season
workspace query definitions are in `features/seasons/queryOptions.ts`. Existing
key values and invalidation prefixes remain unchanged; player-statistics
configuration queries still use their separate existing keys. Feature hooks
hold the player, season workspace, authentication, and user-creation state and
requests. Some larger catalog and statistics views remain candidates for further
component decomposition.

Each workspace section has its own sport and division selection. The selected
division loads the data needed by the current section; the selected team loads
its roster and, when permitted, available players. Setup and team tabs keep
their hidden panels mounted, but navigating to another section or game page
discards unsaved form drafts. Teams, rosters and available players on the Teams
& rosters section stay cached until a related change invalidates them, **Refresh
data** is used, the page reloads, or the user logs in or out. Other season data
has a one-minute freshness period; stale data is not polled or pushed
automatically. Administrators receive voter status inside the roster response,
and editable teams in a division share one available-players list.

## Styling and validation

The application uses its shared stylesheet, React component state, and
client-side form checks. API errors are displayed to the user; authoritative
validation remains on the backend. The frontend build runs TypeScript checks
and Vite. Planned improvements and limitations are tracked in the
[project roadmap](../checklist.md) and [implementation tracker](../backend/implementation-alignment.md).
Frontend refactoring work, priorities, file inventory, and verification status are
tracked in [frontend-cleanup-tracker.xlsx](frontend-cleanup-tracker.xlsx).
