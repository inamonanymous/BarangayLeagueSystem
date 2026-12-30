import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ExcelJS from 'exceljs'
import { XMLParser } from 'fast-xml-parser'

const here = path.dirname(fileURLToPath(import.meta.url))
const output = path.join(here, '..', 'docs', 'testing', 'Automated_Test_Results.xlsx')
const playwright = JSON.parse(await fs.readFile(path.join(here, 'results', 'playwright.json'), 'utf8'))
const xml = await fs.readFile(path.join(here, 'results', 'backend.xml'), 'utf8')
const parsed = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  isArray: (name) => name === 'testsuite' || name === 'testcase',
}).parse(xml)

// Each browser case describes the action and its asserted outcome, not assumed coverage.
const cases = {
  'AUTH-01': ['Positive', 'Sign in as the disposable administrator; log out and revisit dashboard.', 'Administrator session appears; logout returns to login and dashboard shows no session.'],
  'AUTH-02': ['Negative', 'Submit an incorrect administrator password; revisit dashboard.', 'Login error appears and no session exists.'],
  'AUTH-03': ['Negative', 'Sign in as Viewer; inspect navigation and visit user and player management directly.', 'Management link is hidden and both pages deny access.'],
  'AUTH-04': ['Negative', 'Without a session, POST a user creation request.', 'API returns HTTP 401.'],
  'ERR-01': ['Negative', 'Simulate season validation, response and network errors.', 'Field errors, server messages and network fallback remain visible in priority order.'],
  'ERR-02': ['Negative', 'Open a season with an older configuration response.', 'The migration guidance error is visible.'],
  'ERR-03': ['Negative', 'Simulate a user-creation response containing both message and field errors.', 'The server message remains visible.'],
  'NAV-01': ['Positive', 'At mobile viewport width, open the navigation menu and select Seasons.', 'Menu expands, navigates to Seasons, then closes.'],
  'FLOW-01': ['Positive + negative', 'Create and configure a season; register teams and voter-verified players; attempt activation without rosters; change a voter ID and reverify; switch between loaded team rosters; reschedule a future game and reject an overlap; enter statistics for a past game, finalize, reopen and finalize again; view standings and player statistics.', 'Empty rosters block activation; voter verification updates; a newly picked team sends one request and a revisited team none; overlapping games are rejected; result reopens and finalizes; standings and player totals reflect the game.'],
  'PLAYER-01': ['Positive', 'Create fictional player, change address, archive and restore.', 'Changes persist, archive hides the player, and restore makes the profile active.'],
  'PLAYER-02': ['Boundary', 'Submit an empty player form.', 'First name is reported missing and submission is blocked.'],
  'PLAYER-03': ['Negative', 'Create a player with a future birthdate.', 'An error appears and the player is not added.'],
  'PLAYER-04': ['Positive', 'Save a voter ID while a profile edit remains unsaved; reopen the player and filter the list.', 'The voter ID persists independently, the profile edit is not applied, and clearing a no-match filter restores the row.'],
  'SEASON-01': ['Positive', 'Create a planning season and navigate through all six workspace sections.', 'Season is listed as Planning and each requested section becomes active.'],
  'SEASON-02': ['Negative', 'Enter a registration end date before its start date.', 'An error appears and no season is created.'],
  'SEASON-03': ['Boundary', 'Enter season year zero and submit.', 'Browser marks the year below its minimum.'],
  'SEASON-04': ['Positive', 'Create a planning season, enable its voter rule and archive it.', 'The rule persists and the season is archived.'],
  'USER-01': ['Positive + negative', 'Create a Viewer, then submit the same username again.', 'The first request succeeds; duplicate creation displays an error.'],
  'USER-02': ['Boundary', 'Submit a two-character username and seven-character password.', 'Both fields fail minimum-length validation and no success is reported.'],
  'USER-03': ['Boundary', 'Create a Viewer with a three-character username and eight-character password.', 'The user is created successfully at the declared minimum lengths.'],
}

const book = new ExcelJS.Workbook()
book.creator = 'Barangay League automated tests'
const summary = book.addWorksheet('Summary')
summary.columns = [{ header: 'Metric', key: 'name', width: 35 }, { header: 'Value', key: 'value', width: 105 }]
const browser = book.addWorksheet('Browser cases')
browser.columns = [
  { header: 'ID', key: 'id', width: 15 }, { header: 'Scenario', key: 'title', width: 55 },
  { header: 'Type', key: 'type', width: 20 }, { header: 'Steps', key: 'steps', width: 75 },
  { header: 'Expected', key: 'expected', width: 75 }, { header: 'Result', key: 'result', width: 16 },
  { header: 'Duration ms', key: 'duration', width: 16 }, { header: 'Source', key: 'source', width: 40 },
  { header: 'Failure details', key: 'details', width: 80 },
]
const backend = book.addWorksheet('Backend cases')
backend.columns = [
  { header: 'Test case', key: 'name', width: 90 }, { header: 'Source module', key: 'source', width: 42 },
  { header: 'Result', key: 'result', width: 16 }, { header: 'Duration seconds', key: 'duration', width: 20 },
  { header: 'Failure or skip reason', key: 'details', width: 85 },
]
const risks = book.addWorksheet('Findings and risks')
risks.columns = [
  { header: 'ID', key: 'id', width: 14 }, { header: 'Priority', key: 'priority', width: 15 },
  { header: 'Type', key: 'type', width: 20 }, { header: 'Finding and impact', key: 'finding', width: 100 },
  { header: 'Evidence / next action', key: 'evidence', width: 100 },
]
const gaps = book.addWorksheet('Coverage gaps')
gaps.columns = [{ header: 'Area', key: 'area', width: 35 }, { header: 'Not verified / next test', key: 'gap', width: 130 }]

const seen = new Set()
function collect(suite) {
  for (const spec of suite.specs ?? []) {
    const id = spec.title.split(' ')[0]
    if (!cases[id] || seen.has(id)) throw new Error(`Missing or duplicate browser case metadata: ${id}`)
    seen.add(id)
    for (const test of spec.tests) {
      const last = test.results.at(-1)
      const [type, steps, expected] = cases[id]
      browser.addRow({
        id, title: spec.title, type, steps, expected,
        result: test.status === 'expected' && last?.status === 'passed' ? 'PASS' : test.status.toUpperCase(),
        duration: last?.duration, source: `e2e/tests/${spec.file}:${spec.line}`,
        details: (last?.errors ?? []).map((error) => error.message).join('\n'),
      })
    }
  }
  for (const child of suite.suites ?? []) collect(child)
}
for (const suite of playwright.suites) collect(suite)
if (seen.size !== Object.keys(cases).length) throw new Error('Playwright report is incomplete; run the full suite before exporting.')

const totals = { PASS: 0, FAIL: 0, SKIPPED: 0 }
for (const suite of parsed.testsuites.testsuite) {
  for (const test of suite.testcase ?? []) {
    const result = test.skipped ? 'SKIPPED' : test.failure || test.error ? 'FAIL' : 'PASS'
    totals[result]++
    backend.addRow({
      name: test.name, source: test.classname, result, duration: Number(test.time),
      details: test.skipped?.message ?? test.failure?.message ?? test.error?.message ?? '',
    })
  }
}
summary.addRows([
  { name: 'Report generated (UTC)', value: new Date().toISOString() },
  { name: 'Playwright run started (UTC)', value: playwright.stats.startTime },
  { name: 'Browser results', value: `${playwright.stats.expected} expected, ${playwright.stats.unexpected} unexpected, ${playwright.stats.skipped} skipped, ${playwright.stats.flaky} flaky` },
  { name: 'Backend results', value: `${totals.PASS} passed, ${totals.FAIL} failed, ${totals.SKIPPED} skipped` },
  { name: 'Environment', value: 'Local Windows; Chrome; disposable in-memory SQLite and temporary sessions. Not a production or MySQL test.' },
  { name: 'TypeScript', value: 'Frontend type check was run separately; see e2e/README.md. It is not parsed into this workbook.' },
  { name: 'Interpretation', value: 'Results apply only to listed scenarios. Backend rows are existing pytest cases; inspect source for exact steps and assertions.' },
  { name: 'Findings date', value: 'Findings were recorded on 2026-12-28, updated by hand on 2026-12-30, and are not automatically re-evaluated by this exporter.' },
])
risks.addRows([
  { id: 'R-01', priority: 'High', type: 'Configuration risk', finding: 'FIXED 2026-12-30: production accepted a known fallback secret, and production mode could not be selected.', evidence: 'APP_ENV selects the mode in backend/wsgi.py; startup fails without SECRET_KEY. Covered by tests/test_auth.py.' },
  { id: 'R-02', priority: 'Medium', type: 'UX / credential risk', finding: 'FIXED 2026-12-30: login pre-filled a fixed administrator username and password.', evidence: 'frontend/src/features/auth/useLogin.ts and LoginPage.tsx.' },
  { id: 'R-05', priority: 'High', type: 'Privacy', finding: 'FIXED 2026-12-30: the public roster endpoint returned birthdates, addresses and gender without login.', evidence: 'RosterService.list_for_team. Covered by tests/test_auth.py.' },
  { id: 'R-06', priority: 'Medium', type: 'Security risk', finding: 'OPEN: login has no rate limit, so passwords can be guessed repeatedly.', evidence: 'backend/app/api/v1/auth/routes.py. Add a limit before public deployment.' },
  { id: 'R-03', priority: 'Medium', type: 'Verification risk', finding: 'MySQL concurrent season activation was skipped; the isolated SQLite run cannot establish production database concurrency behavior.', evidence: 'tests/test_mysql_season_concurrency.py. Run separately against an explicitly provisioned disposable migrated MySQL database.' },
  { id: 'R-04', priority: 'Medium', type: 'Maintenance risk', finding: 'The backend suite reports Flask-Session filesystem configuration deprecation warnings.', evidence: 'Backend pytest output: 420 warnings during the 2026-12-28 run. Plan a supported session-backend migration and verify cleanup behavior.' },
])
gaps.addRows([
  { area: 'MySQL / deployment', gap: 'No migrated disposable MySQL, production server, real deployment, restore test, or concurrent season activation was tested.' },
  { area: 'Browser feature scenarios', gap: 'Season completion, roster limits, multiple roles for every action and most failure paths are not browser-tested; archiving, voter verification and rescheduling have only selected scenarios. Some gaps have backend coverage.' },
  { area: 'Boundary completeness', gap: 'Only selected input boundaries were tested in the browser. Not every field, maximum length, date, integer limit or combination was exercised.' },
  { area: 'Compatibility and accessibility', gap: 'Chrome desktop plus one mobile-sized viewport only. Other browsers, real devices, assistive technologies, visual regression and performance were not tested.' },
  { area: 'Existing manual packs', gap: 'Existing manual Excel cases were not all executed. Planned features are not included as implemented functionality.' },
  { area: 'Environment', gap: 'Frontend type-check passed locally, but the installed Node 20.8.1 is below the version range documented in the project README.' },
])
for (const sheet of book.worksheets) {
  sheet.views = [{ state: 'frozen', ySplit: 1 }]
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } }
  sheet.autoFilter = { from: 'A1', to: { row: 1, column: sheet.columnCount } }
  sheet.eachRow((row, number) => {
    if (number > 1) row.alignment = { vertical: 'top', wrapText: true }
  })
}
await book.xlsx.writeFile(output)
console.log(`Wrote ${output}`)
