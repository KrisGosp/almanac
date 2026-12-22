# PR9 report: test and tool gaps

**Goal.** The tests and the verify skill catch what they missed in the MVP, and the page itself does not change.

Branch `pr9-test-gaps`, worktree `../almanac-pr9`, PR https://github.com/KrisGosp/almanac/pull/9. The bar passes at head e49de8b, checked against `main` at b9ce69f. Later commits change only `docs/`. Every PR9 box in `docs/PLAN.md` is ticked except **After merge**, which the manager runs. The PR is not merged.

## What changed for the user

Nothing on the page. `git diff --name-only main...HEAD -- src fixtures` prints nothing. For whoever runs the checks:

- A wrong quote font fails a test.
- The failing-holidays test and drive cover both years of `new-year-week`.
- The timing tests keep working after 2026-12-27.
- A killed `npm test` leaves no probe folder behind after the next run.
- A console error in a drive transcript or in `verify:live` ends with its URL.

## Evidence

I ran everything below on macOS at e49de8b, unless the row says otherwise. Evidence paths are in the git-ignored `../almanac-pr9/artifacts/`.

| Box | Command | Result | Evidence |
|---|---|---|---|
| Row 9 (a), broken | `font-family: serif` on `.habits-quote`, then `npx playwright test tests/e2e/quote.spec.ts` | Exit 1. Only the new test fails, in all four profiles, with `Received string: "serif"`. 24 other tests pass. | `pr9-row9a-serif.log` |
| Row 9 (a), put back | The same command | Exit 0, 28 passed. `git status --short src` prints nothing. | `pr9-row9a-restored.log` |
| Row 9 (b) | `npx playwright test tests/e2e/holidays.spec.ts tests/e2e/perf.spec.ts` | Exit 0, 30 passed, 18 skipped (Desktop Chrome only). The failing test sees one request for 2026 and one for 2027, both answered 500. The count test calls `stubApis(page, "new-year-week")` and checks two loads. | `pr9-perf.log` |
| Row 9 (c) | `mkdir src/domain/__probe_1`, `npm test`, `ls src/domain`, then `npx vitest run tests/architecture.test.ts --reporter=verbose` | Exit 0, 113 passed. `__probe_1` is gone. The list shows `reads-document.ts`, `reads-navigator.ts` and `reads-session-storage.ts`, each reporting `no-restricted-globals`. | `pr9-row9c.log` |
| Row 9 (d), search | `grep -n rmSync .claude/skills/verify-almanac/scripts/drives/tasks.mjs` | No match, exit 1. | `pr9-row9d-grep.log` |
| Row 9 (d), runs | `drive.mjs --pr pr9 --feature tasks`, twice in a row | `RESULT PASS` twice, 50 PASS and 0 FAIL each. 8 profile folders remain, 4 per run. | `pr9-drive-tasks-run1.log`, `pr9-drive-tasks-run2.log` |
| Row 9 (e), drive | Host `api.open-meteo.invalid`, `launch.mjs --port 3419`, `drive.mjs --pr pr9-row9e --feature page --url http://127.0.0.1:3419`, Cleanup | `RESULT FAIL (4 checks)`, exit 1. In all four profiles the one console error ends with `https://api.open-meteo.invalid/v1/forecast?...`. The other checks pass. `git status --short src` prints nothing after the file is put back. | `pr9-row9e.log`, `verify/pr9-row9e/transcript-page.md` |
| Row 9 (e), search | `grep -n networkidle .claude/skills/verify-almanac/scripts/drives/page.mjs` | No match, exit 1. | `pr9-row9e-grep.log` |
| Extra: timing tests | The Row 9 (b) command, on the real clock | Pass. See [Timing tests](#timing-tests). | `pr9-perf.log` |
| Verify | `PERF_MAIN_BYTES=142898 npm run verify` | Exit 0. Vitest 113 passed. Playwright 214 passed, 22 skipped (tests limited to some profiles). `look.spec.ts` passed 13 tests in each of the four profiles. | `pr9-verify.log` |
| Size | `PERF_MAIN_BYTES=142898 npx playwright test tests/e2e/perf.spec.ts --project="Desktop Chrome" -g "byte budget"` | Exit 0. 142,898 bytes. M is 142,898, measured in this worktree at b9ce69f before any edit. The difference is 0. | `pr9-size.log`, `pr9-size-main.log` |
| Live | Launch, Doctor, `drive.mjs --pr pr9 --feature <name>` for `page`, `tasks` and `holidays`, Cleanup | `RESULT PASS` for each, no console errors. `page` 20 PASS, `tasks` 50, `holidays` 32. | `pr9-drive-*.log`, `verify/pr9/` |

`verify/pr9/` holds a transcript for each feature, and `<feature>-<profile>.png` and `.aria.txt` for each of the four profiles. I looked at two screenshots: `verify/pr9/page-desktop-safari.png` and `verify/pr9-row9e/page-iphone-14.png`.

### Timing tests

| Part of the box | Result |
|---|---|
| The timing tests pass | Yes, on the real clock. |
| `perf.spec.ts` does not serve `2026-12-21.json` as it is | It keeps the fixture's values and replaces `daily.time` with the 7 days that start today in Sofia. All 7 columns must show a forecast line. |
| The first day served equals today in Sofia | The test reads `daily.time[0]` from the network response in each of 5 loads. It printed `forecast starts on 2026-12-22` for each. `TZ=Europe/Sofia date +%F` printed `2026-12-22` before and after the run. |
| They still pass when the fixture does not contain today | I moved the fixture's days to 2026-11-21 to 2026-11-27 for one run on each side. On `main` both 7-column tests time out waiting for a forecast line (`pr9-perf-stale-main.log`). On this branch both pass (`pr9-perf-stale-branch.log`). The fixture is put back. |

### Perf

| Metric | Result | Limit |
|---|---|---|
| 7 columns visible, quote route answered | median 85 ms, 5 loads: 99, 89, 71, 85, 81 | 1,000 ms |
| 7 columns visible, quote route held | median 84 ms, 5 loads: 96, 84, 86, 82, 81 | 1,000 ms |
| 20 task adds with 200 tasks | at most 7.3 ms | 100 ms |
| 20 habit clicks with 10 habits | at most 2.6 ms | 100 ms |
| Timer gap over 60 samples | at most 0.008 s | 1 s |

These come from `pr9-perf.log`, with a load average of 7.67 at the start. They show that the limits hold. I did not compare times with `main`.

### Real APIs

`npm run verify:live` changed, so I ran it twice before the merge. Neither run counts for the after-merge box.

- `npm run verify:live -- http://127.0.0.1:3418`, against the local build with the real APIs, ended with `RESULT PASS` and exit 0 (`pr9-live-rehearsal.log`).
- The same command went through a throwaway proxy that changed the forecast host to `api.open-meteo.invalid`. It ended with `RESULT FAIL`, and each of the four console errors ends with the URL (`pr9-live-badhost.log`). This run came last, so the screenshots in `verify-live/` show the failed forecast.
- The new `page` drive with `--url https://almanac-tan.vercel.app` ended with `RESULT PASS` against today's deploy, which is still `main` (`pr9-prelive-page.log`).

## Conditions from MANAGER.md

| Condition | Result |
|---|---|
| Push and open a PR, do not merge | PR 9 is open. |
| Perf and `verify:live` output saved | `artifacts/pr9-perf.log`, `pr9-live-rehearsal.log` and `pr9-live-badhost.log`. |
| No `rmSync` on a persistent profile | The `tasks` drive uses `mkdtempSync(join(ctx.outDir, "tasks-profile-"))` and deletes nothing. |
| `look.spec.ts` in four profiles | 13 passed in each, inside `npm run verify`. |
| The `page` drive waits for the banner, then the header or the failure line | Yes, up to 20 s, because a hanging request fails only after 8 s. If neither shows, the drive fails. |
| Size within 50 bytes of M | The difference is 0. |

## Files outside PR9's file list

Every file in `git diff --name-only main...HEAD` that is not in PR9's list:

- `docs/PLAN.md`: ticks PR9's boxes.
- `docs/reports/PR9.md`: this report.

`tests/support/stub-apis.d.mts` is in the list but did not change, because no type changed.

## Choices

- **One error collector.** `verify-live.mjs` now uses `consoleErrors` from `tests/support/stub-apis.mjs`, as the drives do. The URL rule lives in one place.
- **One probe cleanup.** The same function removes `__probe_*` folders before and after the architecture test.
- **The count test stays in `perf.spec.ts`**, because row 9 (b) names that file. It checks a first load and a reload.

## Found, not fixed

- **MINOR.** The `page` drive reads console errors once the forecast settles, as the condition says. The holidays and the quote may still be loading. In `verify/pr9-row9e/page-iphone-14.png` neither shows yet. A late console error from those two APIs could be missed by this drive. The `holidays` and `quote` drives and `verify:live` wait for them.
- **MINOR.** Each `tasks` drive run leaves four profile folders in `artifacts/verify/<pr>/`. They add up until someone deletes them.
- **MINOR.** Two `npm test` runs at the same time in one checkout can delete each other's probes. Row 9 (c) requires removing every `__probe_*` folder.

## Principles that changed a choice

- **Laziness Protocol.** `verify:live` reuses `consoleErrors` instead of a second copy of the URL rule.
- **Make Operations Idempotent.** The architecture test finds leftover probes by folder name, not by its own process id, so a run after a killed run starts clean.
- **Test Behavior, Not Implementation.** The timing test reads the served day from the network response and compares it with a date that does not come from the helper the stub uses.
- **Prove It Works.** I ran the timing tests with an out-of-date fixture on both sides, and `verify:live` against a broken host.

## Process notes

- A subagent wrote the code. I reviewed the diff and ran every check above myself.
- Skipped `architect`: the plan already fixed the shape, and `ctx.outDir` is the only new field.
- Skipped in Claude Code: `/deslop` and `control-ui`. The `cursor-team-kit` plugin is not installed. The `verify-almanac` drives cover the browser checks.
- Skipped: the no-comments pass. The diff adds no code comments.
- No dev server or proxy is still running.

## Fix round 1

**Goal.** The same as above. This round adds only the evidence that the review found missing (`docs/fixes/PR9-1.md` on `main`). It changes this report and the PR body. No code, test, drive or plan file changes.

### What was wrong

The PR body gave no `artifacts/` path for any box and quoted no result for several of them. It also said that this report had an evidence path for every box, but the two searches had none.

### What I did

- The PR body now has one line for each ticked box, with its quoted result and its `artifacts/` path. The sentence about this report is gone.
- The rows for the two searches above now cite their logs.
- I looked for each box's result in its saved log. Three results were in no log, so I ran those parts again and saved the output.

| New log | What it shows |
|---|---|
| `pr9-row9d-grep.log` | The `rmSync` search prints nothing, exit 1. |
| `pr9-row9e-grep.log` | The `networkidle` search prints nothing, exit 1. |
| `pr9-row9b-requests.log` | `pr9-perf.log` shows that the tests pass, but not which requests they saw. I ran the failing-holidays test and the count test again with `--trace on` and read the requests from the traces. In all four profiles the failing test gets 500 for 2026 and 500 for 2027. The count test runs with the clock at `2026-12-26T09:00:00+02:00`. 8 passed, exit 0. |
| `pr9-src-clean.log` | `git status --short src` prints nothing, and `src/` and `fixtures/` do not differ from `main`. I ran it in this round, not straight after the Row 9 (a) and (e) edits. |
| `pr9-fix1-live-box.log` | The whole Live box again, because no log had the Cleanup output. Launch, Doctor, `page` (20 PASS), `tasks` (50 PASS) and `holidays` (32 PASS) end with exit 0. Cleanup stopped the server and port 3418 is free. Screenshots are in `verify/pr9-fix1/`. |

These runs are at 6720f3c, which differs from e49de8b only in `docs/`. The other boxes keep their first logs. I did not run them again.

A script checked that every quoted result in the PR body is in a log cited on the same line (`pr9-fix1-quotes.log`). No existing file in `artifacts/` was deleted or overwritten. The text of the new body is in `pr9-fix1-body.md`.

### Files outside PR9's file list

I ran `git diff --name-only main...HEAD` again. The answer is the same as before:

- `docs/PLAN.md`: ticks PR9's boxes, as each PR must.
- `docs/reports/PR9.md`: this report, which the manager asks for.

### Principles that changed a choice

- **Prove It Works.** I read each log before I quoted it. That is how I found the two gaps that the review did not name, the request statuses and the Cleanup output.
- **Laziness Protocol.** I ran again only what had no saved result.

### Process notes

- I started no subagent. The round has no code to write.
- Skipped from the Bug fix playbook: the search for a cause and the failing test first. The review had already named the cause, and the fix is text.
- PR 9 is open and not merged. **After merge** is still open. No dev server is running.

## Needs the user

Nothing blocks merge.
