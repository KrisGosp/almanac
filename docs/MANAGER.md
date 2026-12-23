# Manager log, batch 2

Owner: manager. Nobody else edits this file.

The MVP (PR1-PR8) is done and live. Its plan, log and reports are in `docs/mvp/`. A "plan approved" line there is about the MVP, not about this batch. In this batch "MVP" in the kstack skills means batch 2: section 2, items 1 to 22 of PROJECT.md.

## Directive for planning

Add this to the **Handoff to planning** command. It replaces the sentences about PR1 as the foundation and about the first runnable PR.

- The app, the lint boundaries, `npm run verify` and the `verify-almanac` skill exist. Do not rebuild them. Every PR adds or extends a drive in `verify-almanac` and uses it for its Live box.
- PR numbers start at PR9. Write a new `docs/PLAN.md`. Do not edit `docs/mvp/`.
- Order: fixes first, then the new data format, then features. City before the background and the month view.
- The PR that adds the data format (`almanac.v2`) defines every field batch 2 needs, so no later PR changes the format.
- Every merge to `main` deploys to https://almanac-tan.vercel.app, where the user has real data. No PR may leave `main` with a half-built feature showing or with saved data at risk.
- Every row of the table in section 3 of PROJECT.md is a box in exactly one PR.
- Each PR with a visible change has an after-merge box: Vercel status `success` for the merge commit, then `npm run verify:live -- https://almanac-tan.vercel.app`, then that PR's drives with `--url`.
- Tick nothing in the MVP plan. Its after-merge boxes passed on 2026-12-22 (see `docs/mvp/MANAGER.md`).

## Schedule

Estimates are the manager's own, with 20-30% buffer. MVP leads took about 4 to 26 minutes each, against estimates of 1.5 to 4 hours, so estimate lower this time.

| PR | Goal | Estimate (with buffer) | Actual | Verdict |
|----|------|------------------------|--------|---------|
| PR9 | Test and tool gaps | 25 min | 14 min (12, plus 2 for fix round 1) | VERIFIED at 10d7aab, merged a7beb62, live checks passed |
| PR10 | Retry, midnight, unknown weather code | 35 min | 31 min | VERIFIED at eff52d1, merged 0443e41, live checks passed |
| PR11 | Task, timer and keyboard fixes, rain colour | 35 min | 15 min (11, plus 4 to finish) | VERIFIED (light) at bfb5144, merged acba3bf, live page opened |
| PR11 redesign | New Habits and Focus views (items 21 and 22, `docs/fixes/PR11-try.md`) | 40 min | 8 min | VERIFIED (light) at 232933c, merged be6b92e, live page opened |
| PR11 Plan view | Controls and columns of the Plan view (`docs/fixes/PR11-try-2.md`) | 15 min | 3 min | VERIFIED (light) at dd648ce, merged 5e35e92, live page opened |
| PR12 | The `almanac.v2` format | 40 min | 32 min (28, plus 4 for fix round 1) | VERIFIED (thorough) at f6bb773, merged ab309a6, live checks passed |
| PR13 | City | 45 min | | |
| PR14 | Month view | 45 min | | |
| PR15 | Task times and quick add | 35 min | | |
| PR16 | Repeating tasks | 50 min | | |
| PR17 | Session-end signal | 45 min | | |
| PR18 | Export and import | 40 min | | |
| PR19 | Background, closing checks | 45 min | | |
| Total | Lead time only, reviews not included | 495 min | | |

## Conditions

Blocking findings solved by hand-out order or command text instead of a replan. Apply each when handing out its PR.

**Check level since 2026-12-23** (section 3 of PROJECT.md): light, thorough only for PR12 and PR18. For a light PR:

- The behaviour that a condition describes still holds. The extra boxes and test cases it asks for do not apply, because a condition never adds a test.
- Of the "Every PR" rows, only the first two (open a PR and do not merge, list files outside the file list), the `rmSync` row and the row about new controls apply. The rows about evidence, perf, `look.spec.ts` and after-merge checks are for PR12 and PR18.
- After the merge, the manager opens the live page once. No drives and no `verify:live`.

| PR | Condition |
|----|-----------|
| Every PR | Push the branch and open a PR to `main` when the bar passes. Do not merge. (Missed in MVP PR5 and PR6.) |
| Every PR | The report lists every file from `git diff --name-only main...HEAD` outside the PR's file list, with a one-line reason each. |
| Every PR | The PR body has one line for every ticked box, with its quoted result and its `artifacts/` path. A search that must find nothing also gets a log, with its exit status. The log named on a line shows everything that line says. (Missed in PR9.) |
| Every PR | Save the output of the perf run and of any `verify:live` run under `artifacts/`, and give the local path in the report. |
| Every PR | Do not delete a persistent browser profile with `rmSync`. Put it in `testInfo.outputPath(...)` or the drive's artifacts folder. |
| Every PR | `look.spec.ts` passes in all four profiles with the new controls on screen and long content in them. |
| Every PR | An after-merge check that fails only because a public API failed, with the page showing the right failure state, is run again before it counts. |
| Every PR | A new dropdown, checkbox or text field uses the styles of the Plan view's controls (`src/ui/global.css`, from `docs/fixes/PR11-try-2.md`): the design's own arrow, the 18 px ink checkbox, solid white fields with a placeholder of at least 4.5:1, and on a phone controls 40 px high with 16 px text. The task picker in the Focus view uses them too. (Asked for by the user on 2026-12-23.) |
| PR9 | Row 9 (c): run `npx vitest run tests/architecture.test.ts --reporter=verbose` to list the probes. Row 9 (e): the `page` drive waits for the banner and then for the header or the failure line to settle, before it reads console errors. Size: a difference of up to 50 bytes from M counts as equal. |
| PR9 | The timing tests in `perf.spec.ts` run on the real clock with a forecast that starts on 2026-12-21, so from 2026-12-28 on they find no forecast for today and fail. Serve them a forecast whose 7 days start today in Sofia, and keep the real clock. Extra box: the timing tests pass, `perf.spec.ts` no longer serves `2026-12-21.json` as it is, and the first day it serves equals today in Sofia. |
| PR10 | Only a request that the page is using now is retried. A failed request for a day (or, from PR13, a city) that is no longer shown is not tried again. When a failed request is used again, for example after a switch to another view and back, it is tried at once. Extra case for each: a failed forecast of a past day is not requested again; holidays fail, switch to Habits and back, and one new request starts. |
| PR12 | Start with the two gaps PR11 left. Before changing any code, run the existing `npx playwright test tests/e2e/saved.spec.ts` on `main` (acba3bf or later): PR11 rewrote `change()` in `useAlmanac.ts`, which backs up unreadable saved data, and that file was not run on it. If it fails, fix that first and say so in the report. Also measure the script size of `main` for the Size box, because PR11 skipped it. |
| PR12 to PR19 | The Habits and Focus views were rebuilt before PR12 (items 21 and 22), after `docs/PLAN.md` was written. Read the new views first. Where a box quotes `1 session today, 10 min` or `3 day streak`, that text is now only in the Plan panels; the Focus view shows totals for today and the last seven days. Files of the new views count as in the file list. |
| PR12 | Run the whole Playwright set and the `habits`, `focus`, `quote` and `tasks` drives. The redesign ran only the spec files it changed, in Desktop Chrome, and did not run the drives. The Plan view round ran neither. |
| PR13 | The map in the Focus view and the days in the Habits view follow the chosen city's time zone: a session's day, its hour and the line for now. |
| PR16 | A session of a repeat shows the repeat's title in the Focus map and in the time per task, not `Deleted task`. |
| PR17 | The switch goes in the Focus view's timer dock. |
| PR12 | The rename also touches `tests/dates`, `holidays`, `tasks`, `habits`, `quote`, `focus` (`.test.ts`) and `tests/e2e/perf.spec.ts`. They count as in the file list, for the rename only. |
| PR12 | Data safety, a must-fix. When `almanac.v2` is absent, every read and every write starts from the migrated MVP data, never from empty data. Today `change()` in `useAlmanac.ts` starts from `emptyData`. Extend the box on a failing first `setItem`: then let writes work and add a task, and `almanac.v2` holds all of `mvp-full` plus that task. |
| PR12 | Checks that prove nothing was saved must read `almanac.v2` and compare its text before and after the action. This covers the `quote` live drive, `habits.spec.ts` and `tasks.spec.ts`, which now read the old key. |
| PR13 | `tests/quote.test.ts` and any other test that imports `sofiaDate` count as in the file list. `empty` (204 or 404) means no data for holidays only. For the forecast and the quote it is a failure, so the retry of item 1 still runs. For the city search it shows `City search unavailable`, with no automatic retry. |
| PR13 | Choosing the city that is already chosen returns the same data object (item 6). Extra boxes: a `toBe(data)` unit case, and 0 `setItem` calls when Tokyo is chosen a second time. Focus still returns to `Change city`. |
| PR14 | Visible content, item 16. In a desktop cell the holiday names, the task titles and, for the next 7 days, the forecast are visible text. The opened day shows its date, every holiday name in full and, for the next 7 days, its forecast (condition, min and max) as visible text at every width. Below 640 px a cell of the next 7 days also shows a visible forecast mark. Extra box in `month.spec.ts`, on visible text and not on accessible names: at 1280 px the cell of 24 December shows its holiday, a task title and its forecast; at 390 px the opened 24 December shows its holiday name and forecast, and its cell shows the forecast mark. |
| PR14 | Pressing `Move` with the date the row is already shown on writes nothing (item 6). Extra box: 0 `setItem` calls. If the Tab loop in `look.spec.ts` stops early on `Move to date`, because one date input takes several Tab presses, change the loop and not the control. |
| PR14 | The line `No holiday data for <country>` shows in the Month view as well as in Plan. Extra box: Mumbai in both views, still one request. |
| PR15 | In the add field of a column or an opened day, text that leaves no title (such as `7am`) becomes the title on that field's own day, not on today. Extra unit case and e2e check. |
| PR16 | Moving a repeat to the day it is already shown on returns the same data object, and so does setting the pattern it already has (item 6). Extra boxes: drop a repeat on its own column, and press `Move` with its own date in Month: 0 `setItem` calls and Repeat is unchanged. `repeats.test.ts` has a `toBe(data)` case for every exported action of `repeats.ts` that can change nothing. |
| PR16 | Extra box, item 4 for repeats: tick today's repeat in Plan while its timer runs (after 10 min), while it is paused, and while it is only chosen. Running and paused: `1 session today, 10 min`, timer idle, picker empty. Chosen: no session, picker empty. |
| PR16 | Keyboard focus is never lost to the page body. After using the `Repeat` select, focus is on the `Repeat` select of the same row. After pressing a weekday button, focus stays on that button. If the row has left the day, and after `Skip this day` and `Delete repeat`, focus is on that day's add field, or on the opened day's heading for a past day, which has no add field. Extra box: check each by keyboard. |
| PR16 | Moving a repeat also takes its day out of `doneDays`; otherwise a ticked repeat would stay on its old day. Extra box: move a ticked repeat, and the old day is empty while the new day has one ticked normal task. |
| PR17 | Which page may signal. A page may signal a session only if it saw that timer running before the timer's end, and the timer as the page reads it (`focusOf`) did not change to anything else between then and the recording of the session. Pause, reset, finish and import are changes, and so is a timer that reads as idle because its task or repeat is gone. After the session is recorded and its signal decided, the page forgets the timer, so the same timer coming back by import gives nothing. A timer first seen at or after its end gives no signal in the tab that first saw it then. Only a full 25-minute session signals: an early `Finish task` or a tick gives none, also not in another open tab. Extra box: two tabs, `Finish task` at 10 min, 0 signals in both. |
| PR17 | Which tab signals. Recording and signalling are separate, because the tab that records may have had no press and so cannot play sound. There is exactly one signal per session across all open tabs, and it comes from a tab whose audio can play, if there is one. Suggested: every tab that may signal asks for the session's lock, with `ifAvailable`, when the session is recorded, by itself or by another tab; a tab with a suspended audio context waits about 500 ms first; the winner keeps the lock until its page closes, which replaces the plan's 10 s. There is no time limit after the end, so a late signal (sleep, a slowed hidden tab) still comes once. Extra boxes: (a) two tabs, only one with running audio, tried with each of them as the recording tab: that one gives the only chime, and there is one notification in total, within 2 s. (b) One tab, hidden before the end, with the clock jumped to 27:00 and then shown: exactly one chime and one notification. The notification counts are for the desktop profiles; the phone profiles expect the chime only, as in Row 13. |
| PR18 | PR13 to PR17 are light, so nobody runs the Playwright set or the drives on them. Before changing any code, run the whole set and every drive on `main`. Fix the specs and drives that those PRs made out of date, in a commit of its own. If one shows a real fault in the page, say so in the report and fix it only if it is on the must-fix list. |
| PR18 | Extra boxes, item 13 (no signal for a session that ended in an imported file), counted across all open tabs, with 0 new chimes and notifications after `Replace`: (a) Start, Export at 5 min, let the session end and signal, then import that file. (b) Start, Export, Reset, wait 30 min, import. (c) The same as (b) with a second tab open. (d) Start, Export at 5 min, delete the task, wait 30 min, import, with one tab and with two. |

## For the plan review

MINOR findings from reviewing PROJECT.md that the plan should settle. The plan reviewer checks each one.

| Found in | Note |
|----------|------|
| PROJECT.md review r3 | Late wording changes after round 3 (item 12 pattern changes, item 13 one tab only, item 16 phone marks, rows 9, 10, 13, 14, 17 and 18) had no fresh review. Check that each can be tested as written. |
| Orient | Check that the plan follows every line of "Directive for planning". |

## To try

The user tried PR11 on 2026-12-23 and all of it works. New since then, to try together with PR13. PR12 moved the saved data and shows nothing new; item 1 covers it. Open https://almanac-tan.vercel.app in the browser that has your data.

1. All your own tasks and habits are still there. Press Focus: the sessions you already recorded show as blocks at the right day and hour, and the two totals look right.
2. Start a session of at least 1 minute and press Finish task. Both totals go up and the new block stands out for a minute.
3. Press Habits. Tick today, then a day in one of the three paler weeks. The line under the name fits what you ticked.
4. In Plan, add a task, move it to another day with its dropdown, tick it and delete it with the icon. The controls look right to you, also on your phone.

## Issue list

Found but not fixed.

| Found in | Issue | Severity | Decision |
|----------|-------|----------|----------|
| MVP PR3 | Today's ink outline is faint on a rain column. The new rain fill is slightly darker, so it may get fainter. | MINOR | Log. |
| MVP PR5 | No touch drag on phones. The `Move to day` select covers it. | MINOR | Log. |
| MVP PR6 | Habit cells show no visible date. | MINOR | Log. |
| Plan review r2 | A tab left open on a deploy from PR12 to PR15 can overwrite a running timer on a repeat, because it reads that timer as idle. No task or finished session is lost. | MINOR | Log. |
| Plan review r3 | If the device clock runs ahead at midnight, the forecast may still start on yesterday, and the seventh column stays without a forecast until a reload. The PR10 review reproduced it: that answer counts as a success, so it is not retried and no line shows. | MINOR | Log. |
| Plan review, last check | A background tab that was frozen can give a second chime if the tab that signalled was closed before it wakes. | MINOR | Log. |
| Plan review, last check | On Windows and Linux, arrow keys on the closed `Repeat` select apply each option on the way, so the row can leave the day before `Weekly` is reached. Opening the list first works. | MINOR | Log. |
| PR9 review | The `page` drive reads console errors once the forecast settles, so it can miss a late error from the holidays or the quote. Their own drives and `verify:live` do wait for them. | MINOR | Log. |
| PR9 review | A leftover `__probe_*` folder makes `npm run lint` fail, so `npm run verify` stops before `npm test` can remove it. `npm test` alone cleans up. | MINOR | Log. |
| PR9 report | Each `tasks` drive run leaves four profile folders in `artifacts/`, and two `npm test` runs at once in one checkout can delete each other's probes. | MINOR | Log. |
| PR9 review 2 | The PR9 body and report cite a log that does not show the whole claim in a few rows. The right logs exist in `artifacts/`. | MINOR | Log. Now part of the evidence condition. |
| PR10 review | The PR10 report says that a test failed for each guard removed, without a saved log. The review removed eight guards or triggers itself and a test failed each time (`artifacts/review-pr10/`). | MINOR | Log. |
| PR10 report | `verify:live` and the live `forecast` drive need `and <condition>` in the header, so they fail if Open-Meteo sends an unknown current code at that moment. | MINOR | Log. Run the check again if it happens. |
| PR10 report | `focus.spec.ts` and `drives/focus.mjs` have their own copies of `setTabVisible`, and `SKILL.md` does not say that `overrides` takes lists and numeric statuses. | MINOR | Log. |
| PR11 report | In Playwright's Chromium a drag is lost if the page scrolls during it, so a new drag test must scroll first. The lead traced it to the test browser, not the page. | MINOR | Log. |
| Redesign report | A saved session holds only its end and its length, so a session with a pause in it is drawn in the Focus map as one block that starts too late. A fix needs a new saved field, and PR12 fixes the format for batch 2. | MINOR | Log. |
| Redesign report | Two tasks with the same title share one line in `Where the time went`, as in the prototype. | MINOR | Log. |
| Plan view report | In a narrow column a long word in a task title can break in the middle, for example `neighbourho-od` at 1280 px. | MINOR | Log. |
| Plan view report | On a phone the checkbox stays 18 px. The task's whole title is a tap target too. | MINOR | Log. |
| PR12 review | If a finished session cannot be saved because storage is full, it is recorded only at the next reload or timer button, not at the next write as the comment on `changeQuietly` in `useAlmanac.ts` says. The timer stays saved, so nothing is lost. | MINOR | Log. |
| PR12 report | If the MVP data fills about half of the browser's storage (estimate: 20,000 tasks), its copy does not fit. All of it still shows, but new changes are not saved and no message says so. | MINOR | Log. |
| PR12 report | With the laptop's lid closed or the display off, Playwright's WebKit clicks can miss, on `main` too. Runs need the lid open or the display kept awake. | MINOR | Log. Tell each lead and reviewer that runs WebKit. |
| Batch 2 scope | A task's title or time cannot be edited after adding it. The manager suggested adding this; the user approved the spec without it. | MINOR | First candidate for the later list. |

## Look at when done

Things a person should judge (how it looks and feels), with what the manager already checked. Never a reason to stop.

| PR | Look at | Already checked |
|----|---------|-----------------|
| PR10 | A page first opened in a background tab loads the forecast, holidays and quote only when you look at it. Before, it loaded at once. | The review saw 0 requests in 60 s while hidden, then 1 per API once shown. The plan says that nothing is tried while the tab is hidden. |
| PR10 | After a failed forecast the header shows only `Sofia`, also after midnight when six old forecasts stay in the columns. | Tests and a phone screenshot: nothing is cut off, and one `Forecast unavailable` line shows. |

## Cut or deferred

- None yet.

## Log

One line per event: plan approved, verdict for a PR, fix round opened, cut.

- 2026-12-22: Batch 2 PROJECT.md approved by the user, as written (no task editing). Three review rounds, the last one PASS (details in `docs/mvp/MANAGER.md`). MVP documents moved to `docs/mvp/`. Next: planning. There is no plan for this batch yet.
- 2026-12-22: Auto run. No `docs/PLAN.md` for batch 2, so handed off to a planning session (Multi-phase plan, PR9 onwards, with the directive above). No user input needed.
- 2026-12-22: The planning session ran and wrote `docs/PLAN.md` (PR9 to PR19, commit 9de7df3). Plan review, all by fresh sonnet reviewers. Round 1: 3 BLOCKING (visible content in Month, a repeat dropped on its own day, the chime with two tabs). Round 2: 2 BLOCKING (a signal after importing your own export, choosing the same city again). Round 3: 2 BLOCKING, both caused by the manager's own round 2 conditions (a forecast rule that broke the perf test, a time limit that lost a late chime). All solved as Conditions, no replan needed. Last check of those fixes: 1 BLOCKING, in the first PR17 condition (delete the timer's task, then import an export with that timer: a chime that item 13 forbids). The reviewer's own fix is now in the PR17 condition and PR18 box (d), but no reviewer has checked it.
- 2026-12-22: Stopped with `review-limit`: the review loop used all its rounds and its last check found a BLOCKING item. The plan is NOT approved yet. The user decides: accept the PR17 fix as written, or have it reviewed once more. Nothing else is open.
- 2026-12-22: plan approved (batch 2, PR9 to PR19) by the user, who accepts the PR17 fix as written, without another review. PR17 and PR18 each still get their own review before merging. Next: hand out PR9 with its Conditions.
- 2026-12-22: Auto run. PR9 handed out to a lead (branch `pr9-test-gaps`, worktree `../almanac-pr9`) with the every-PR conditions and both PR9 conditions. No user input needed.
- 2026-12-22: PR9 INCONCLUSIVE (head 6720f3c, checked against main b9ce69f). A fresh sonnet reviewer ran every box except After merge and all passed. 1 BLOCKING: the PR body lacks the quoted results and `artifacts/` paths the plan requires, and two searches have no log. 2 new MINOR findings in the issue list. If fix round 1 changes only `docs/reports/PR9.md` and the PR body, the next review needs to check only that evidence.
- 2026-12-22: Fix round 1 opened for PR9 (`docs/fixes/PR9-1.md`), for the missing evidence only. No user input needed.
- 2026-12-22: PR9 VERIFIED (head 10d7aab, checked against main cea1817). Fix round 1 changed only `docs/reports/PR9.md` and the PR body. A fresh sonnet reviewer checked every quoted result against its log and ran `npm run verify` again: exit 0. No BLOCKING, 2 MINOR about which log a row cites (one line in the issue list).
- 2026-12-22: PR9 merged (#9, a7beb62). After-merge box passed, run by a fresh sonnet subagent: Vercel `success`, `verify:live` `RESULT PASS`, live drives `page` and `tasks` `RESULT PASS` (`artifacts/pr9-live*.log`). The manager does not tick it in `docs/PLAN.md`; this line is the record.
- 2026-12-22: Auto run. PR10 handed out to a lead (branch `pr10-retry`, worktree `../almanac-pr10`) with the every-PR conditions and the PR10 condition. No user input needed.
- 2026-12-23: The auto run after PR10's lead failed on 2026-12-22 before any verdict (see `.kstack/loop.log`). This run did that review. The lead's worktree folder `../almanac-pr10` and its logs were gone, so the reviewer made all the evidence again.
- 2026-12-23: PR10 VERIFIED (head eff52d1, checked against main 5980c57). A fresh sonnet reviewer ran every box except After merge, and both extra cases of the condition: all passed, with the same numbers as the report. No BLOCKING, 3 MINOR (issue list and "Look at when done"). Logs in `artifacts/review-pr10/`.
- 2026-12-23: PR10 merged (#10, 0443e41). After-merge box passed, run by a fresh sonnet subagent: Vercel `success`, `verify:live` `RESULT PASS`, live drives `retry` and `forecast` `RESULT PASS` (`artifacts/pr10-live*.log`). The manager does not tick it in `docs/PLAN.md`; this line is the record.
- 2026-12-23: Auto run. PR11 handed out to a lead (branch `pr11-task-timer-focus`, worktree `../almanac-pr11`) with the every-PR conditions. PR11 has no condition of its own. No user input needed.
- 2026-12-23: Correction, added at the user's request. The PR11 hand-off above never ran: the user had the loop stop after PR10, before the lead session started. There is no PR11 branch, worktree or report, and that is not an error. PR11 is still next: hand it out again. The user freed disk space (about 11 GB free) by deleting old worktree folders.
- 2026-12-23: Auto run. PR11 handed out again, because the first hand-off never ran (branch `pr11-task-timer-focus`, worktree `../almanac-pr11`, main at e58b22b, Vercel `success`). Same every-PR conditions. No user input needed.
- 2026-12-23: The user set the check level to light, except PR12 and PR18 (61e8093). How that changes the Conditions is written above their table.
- 2026-12-23: Auto run. The second PR11 session did run, and the user stopped it after 11 min to update the kstack plugin. It did not reach the time limit, so it does not count as a time-out. It left 3 pushed commits (head 9c7e856) and a Playwright run at that head with 216 passed, 4 skipped. Missing: the PR, the report and the ticked boxes. Handed out one session that finishes PR11 on the same branch and worktree, check level light. No user input needed.
- 2026-12-23: PR11 VERIFIED, check level light (head bfb5144). From the report and the diff stat only: every box passed or is marked skipped (light), and the diff is in scope. Skipped and still unknown: 8 of the 13 Playwright files, among them `saved.spec.ts`, and the script size. Both are now a PR12 condition.
- 2026-12-23: PR11 merged (#11, acba3bf). Vercel `success`, and the manager opened the live page once: status 200, the forecast, holidays and quote show, no console error. The manager does not tick the After merge box in `docs/PLAN.md`; this line is the record.
- 2026-12-23: Auto run. Stopped with `try`: PR11 changed things the user can see. Next: PR12, thorough, with its conditions.
- 2026-12-23: The user tried PR11: everything works, the list is cleared. They found the Habits and Focus views too weak, chose a prototype for each, and want both built before PR12 (items 21 and 22, added to PROJECT.md in 4128bcb).
- 2026-12-23: Auto run. The redesign handed out as one round after PR11 (`docs/fixes/PR11-try.md`, branch `pr11-redesign`, worktree `../almanac-pr11-redesign`, report `docs/reports/PR11-try.md`), check level light. The plan has no PR for it, so its bar is in that file. It does not count toward PR11's fix limit. The manager settled five small gaps between the prototype and PROJECT.md there. New conditions for PR12, PR13, PR16 and PR17. No user input needed.
- 2026-12-23: The redesign (`docs/reports/PR11-try.md`) VERIFIED, check level light (head 232933c). From the report and the diff stat: all three boxes passed, the diff is in scope, and the Plan panels only lost code that the old views used.
- 2026-12-23: The redesign merged (GitHub #12, be6b92e; the plan's PR12 gets a higher number there). Vercel `success`, and the manager opened the live page once: status 200, Plan, Habits and Focus show, no console error.
- 2026-12-23: Auto run. New user feedback: a design review of the Plan view, with its fixes in 8cadf95, wanted before PR12. Handed out as one light round (`docs/fixes/PR11-try-2.md`, branch `pr11-plan-view`, worktree `../almanac-pr11-plan-view`, report `docs/reports/PR11-try-2.md`). The Focus view's task picker is in it, because the user wants the same styles there. It does not count toward PR11's fix limit. New condition for every later PR: new controls use these styles. No stop for the redesign: it was a fix round, and its items are in "To try" for the next stop. No user input needed.
- 2026-12-23: The Plan view round (`docs/reports/PR11-try-2.md`) VERIFIED, check level light (head dd648ce). From the report and the diff stat: both boxes passed and the diff is in scope. No Playwright spec or drive was run, as agreed: PR12 runs them all. 2 MINOR in the issue list.
- 2026-12-23: The Plan view round merged (GitHub #13, 5e35e92). Vercel `success`, and the manager opened the live page once: status 200, Plan, Habits and Focus show, no console error.
- 2026-12-23: Auto run. PR12 handed out to a lead (branch `pr12-data-v2`, worktree `../almanac-pr12`), check level thorough, with the every-PR conditions and all PR12 conditions. No stop for the Plan view round: it was a fix round, and its item is in "To try" for the next stop. No user input needed.
- 2026-12-23: PR12 NOT VERIFIED, check level thorough (head 9edbc97, GitHub #14, checked against main 0e8f3c1). A fresh sonnet reviewer ran every box except After merge. All passed except Verify: 1 of the new tests in `saved.spec.ts` reads storage before the page has rendered, and failed once in Desktop Safari. The manager read the test and the failure and agrees: the test is at fault, not the page. No fault found in the migration or the storage code. 3 MINOR in the issue list. Logs in the worktree, `artifacts/review-pr12/`.
- 2026-12-23: Auto run. Fix round 1 opened for PR12 (`docs/fixes/PR12-1.md`), for that test only. If it changes only specs, `docs/` and the PR body, the next review needs to check only that diff, the Verify box and its evidence. No user input needed.
- 2026-12-23: PR12 VERIFIED, check level thorough (head f6bb773, checked against main 267aeb3). Fix round 1 changed one line of `saved.spec.ts`, the report and the PR body. A fresh sonnet reviewer checked that diff and the evidence, ran the repaired test 10 times in Desktop Safari (20 passed) and `npm run verify` once (exit 0: 235 unit tests, 396 Playwright tests, 24 skipped). No findings. Logs in the worktree, `artifacts/review-pr12-2/`. The other boxes passed at 9edbc97 and the code they test did not change.
- 2026-12-23: PR12 merged (GitHub #14, ab309a6). After-merge box passed, run by a fresh sonnet subagent: Vercel `success`, `verify:live` `RESULT PASS`, live drives `saved`, `tasks`, `habits` and `focus` `RESULT PASS` (`artifacts/pr12-live*.log` in the worktree). On the live site the MVP data all showed and the old text was unchanged, in all four profiles. The manager does not tick it in `docs/PLAN.md`; this line is the record.
- 2026-12-23: Auto run. PR13 handed out to a lead (branch `pr13-city`, worktree `../almanac-pr13`), check level light, with the every-PR conditions that apply to a light PR and all PR13 conditions. No stop for PR12: it shows nothing new. New condition for PR18: it first repairs the specs and drives that the light PRs made out of date. No user input needed.
