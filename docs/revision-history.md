# Design Revision History

Add one row for every change to scope or design. Do not rewrite earlier rows.
Status is `Planned`, `In progress`, `Implemented` or `Replaced`.

| Rev | Date | Change | Reason | Documents affected | Status |
| --- | --- | --- | --- | --- | --- |
| REV-001 | 2026-12-30 | Added live game recording through an append-only entry log, and configurable scoring methods and actions. Real-time score updates moved from out of scope into Version 1. | Encoders can record during the game instead of copying from paper; two encoders must not overwrite each other; sports must not be hardcoded. | [09-live-game-recording](backend/09-live-game-recording-v1.md), project overview, system features, workflows, database design, business rules, implementation tracker, roadmap | Planned |
