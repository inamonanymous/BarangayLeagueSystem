# Design Revision History

Add one row for every change to scope or design. Do not rewrite earlier rows.
Status is `Planned`, `In progress`, `Implemented` or `Replaced`.

| Rev | Date | Change | Reason | Documents affected | Status |
| --- | --- | --- | --- | --- | --- |
| REV-001 | 2026-12-30 | Added live game recording through an append-only entry log, and configurable scoring methods and actions. Real-time score updates moved from out of scope into Version 1. | Encoders can record during the game instead of copying from paper; two encoders must not overwrite each other; sports must not be hardcoded. | [09-live-game-recording](backend/09-live-game-recording-v1.md), project overview, system features, workflows, database design, business rules, implementation tracker, roadmap | In progress (LR-1 done) |
| REV-002 | 2026-12-30 | Manual score saves and finalization also require `stats_version`. Rejected screens keep typed values until the user loads the latest data; no forced overwrite. | Scores and finalization could also act on outdated data. | [09-live-game-recording](backend/09-live-game-recording-v1.md), frontend routes, | Implemented |
| REV-003 | 2026-12-30 | Public roster responses no longer include birthdate, address or gender. Login issues a new session ID. Production mode is selected with `APP_ENV` and requires `SECRET_KEY`. Login form no longer pre-fills credentials. | Personal data was readable without login, and production settings could not be used. | README, API specification, next steps | Implemented |
