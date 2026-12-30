# Isolated browser and backend tests

These JavaScript Playwright tests use component-oriented helpers for reusable
UI interactions and feature-oriented specs for workflows. Longer workflows
belong in feature specs, not in React component tests. This complements, rather
than replaces, the existing backend tests and manual test packs.

The test server forces an in-memory SQLite database, seeds fictional accounts,
and stores sessions in a temporary directory. It does not use the development
database or existing session files. Ports 55031 and 55173 must be free; the
runner refuses to reuse an existing server. Tests run sequentially because the
browser scenarios share the disposable server database.

## Run on Windows

Prerequisites: the project's existing Python virtual environment and frontend
dependencies, Google Chrome, and the Node version required by the root README.

```powershell
Set-Location e2e
npm ci
..\.venv\Scripts\python.exe -B run-backend.py
npm test
npm run report:xlsx
```

Run both test commands before exporting: the Excel file combines their latest
results, and either report can otherwise be stale. The backend wrapper
deliberately disables the optional MySQL test. To run that test separately,
follow its disposable database requirements in the test source; never point
it at a live database. For frontend type-checking without writing build output:

```powershell
Set-Location frontend
node .\node_modules\typescript\bin\tsc --noEmit -p tsconfig.app.json
```

The Excel workbook under `docs\testing` lists browser steps and expectations,
individual backend cases, findings and explicit gaps. Generated raw results
and traces are ignored in `e2e\results` and `e2e\test-results`; failure traces
can include test data and should be handled accordingly. All example data is
fictional and local to the disposable test environment.

The workbook records the 2026-12-28 findings as a snapshot; rerunning the
exporter does not automatically reassess those findings. Passing these tests
does not imply complete coverage. In particular, the skipped MySQL test and
browser paths listed on the workbook's Coverage gaps sheet remain unverified.
