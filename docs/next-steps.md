# Next Steps

Written 2026-12-30. Start here when picking up the project.

## Check that everything works

From the repository root in PowerShell:

```powershell
Set-Location backend;  ..\.venv\Scripts\python.exe -m pytest        # 163 passed, 1 skipped
Set-Location ..\frontend; npm run build
Set-Location ..\e2e;   npm test                                     # 20 passed
```

After pulling to another computer or database, back it up, then run
`..\.venv\Scripts\python.exe -m flask --app wsgi db upgrade` from `backend`.

## Work in this order

1. **Test on MySQL.** Run the migrations on a disposable copy, save the same
   game from two browsers, and run `tests/test_mysql_season_concurrency.py`.
   Tests so far use SQLite only.
2. **Try a full season by hand**, including volleyball-style and draw cases, and
   note what does not fit.
3. **Answer the LR-2 questions:** which sports, how each is won (sets, points
   per set, deciding set), and whether draws are allowed. See
   [live game recording](backend/09-live-game-recording-v1.md), section 8.
4. **Build LR-2 to LR-5** from the same document, one commit per milestone.
5. **Finish frontend cleanup** F05 and F07-F13 in the
   [frontend tracker](frontend/frontend-cleanup-tracker.xlsx).
6. **Before deployment:** login rate limit, HTTPS with secure session cookies, a
   production web server, backups, and the session-library deprecation warnings.

## Rules to follow when adding features

- Services hold the flow, policies hold the rules, repositories hold database
  access, and writes go through the Unit of Work. Copy the roster or game code.
- Anything that writes game statistics, scores or finalization must require
  `stats_version`, and increase it when data changes.
- Public (no login) endpoints must not return birthdates, addresses or voter
  data.
- After changing teams, rosters or voter data in the frontend, invalidate their
  query keys; those queries do not refresh on their own.
- Add a row to [revision history](revision-history.md) when the design changes.

## Known limits

- A rejected (outdated) statistics sheet must be typed again.
- If a game is finalized while the manual score form is open, the typed score is
  lost.
- Saving a manual score is not tested in the browser.
- Draws, forfeits and game cancellation are not handled in standings.

## Which tracker to update

| Work | File |
| --- | --- |
| Overall roadmap | [checklist.md](checklist.md) |
| Backend and live recording | [backend tracker](backend/backend-cleanup-tracker.xlsx) |
| Frontend | [frontend tracker](frontend/frontend-cleanup-tracker.xlsx) |
| Design changes | [revision-history.md](revision-history.md) |
