# Manager log

Owner: manager. Nobody else edits this file.

## Schedule

Estimates are the manager's own, with 20-30% buffer.

| PR | Goal | Estimate (with buffer) | Actual | Verdict |
|----|------|------------------------|--------|---------|
| PR1 | Foundation: layers, lint boundaries, tests, `npm run verify`, `verify-almanac` skill | 2.5 h | ~15 min lead (commit times) + review | VERIFIED, merged |
| PR2 | The week: shell, three views, 7 dated columns, Today, look checks | 2.5 h | ~26 min lead (commit times) + review | VERIFIED, merged; after-merge boxes passed 2026-12-22 |
| PR3 | Sofia forecast in header and columns, `verify:live` | 2.5 h | ~16 min lead (loop log) + review | VERIFIED, merged; after-merge boxes passed 2026-12-22 |
| PR4 | Holiday labels | 1.5 h | ~25 min lead (loop log, one resume) + review | VERIFIED, merged; after-merge boxes passed 2026-12-22 |
| PR5 | Saved data and tasks | 4 h | ~14 min lead (loop log, commit times) + review | VERIFIED, merged; after-merge boxes passed 2026-12-22 |
| PR6 | Habits | 2 h | ~18 min lead (loop log) + review | VERIFIED, merged; after-merge boxes passed 2026-12-22 |
| PR7 | Focus timer | 3.5 h | ~4 min resumed lead (loop log), first session not timed + review | VERIFIED, merged; after-merge boxes passed 2026-12-22 |
| PR8 | Quote of the day (after PR7 merges) | 2 h | ~14 min lead (loop log) + review | VERIFIED, merged; after-merge boxes passed 2026-12-22 |
| Total | | 20.5 h agent time, no deadline | | |

## Conditions

Blocking findings solved by hand-out order or command text instead of a replan. Apply each when handing out its PR.

| PR | Condition |
|----|-----------|
| PR2 | Today's column keeps its weekday and date and adds the `Today` label (for example `Today` above `Mon 21`), since PROJECT.md item 1 says every column shows the weekday. The christmas-week box passes when the first column shows `Today`, `Mon` and `21`, and the others read `Tue 22` to `Sun 27`. (Plan review r2 minor 1.) |
| PR2 | The 390 px phone check in `look.spec.ts` sets the viewport width to 390 in every profile (Pixel 7 is 412 by default). (Plan review r2 minor 6.) |
| PR2 | `stub-apis.mjs` and the verify drive ignore console errors that come only from an API request the scenario deliberately fails or hangs; every other console error still fails the box. (Plan review r2 minor 2.) |
| PR5 | `look.spec.ts` (phone width, keyboard, focus ring, reduced motion) must also pass in all four profiles with a saved-data preset holding long task titles (60+ characters) and a carried-over task. Add the preset-driven run in this PR. (Plan review B1, section 2 item 9.) |
| PR6 | `look.spec.ts` must also pass in all four profiles with a preset of 10 habits with long names (30+ characters) and ticked cells, in both the Habits view and the Plan Habits panel. (Plan review B1.) |
| PR7 | `look.spec.ts` must also pass in all four profiles with a running timer and a recorded session, in both the Focus view and the Plan Focus panel. (Plan review B1.) |
| PR7 | After the 25-minute completion and after `Finish task`, reload: the summary and the stored `sessions` must be unchanged. Also run the persistent-profile browser restart (as in PR5) once with a recorded session present: the summary must survive. (Plan review B3, section 2 item 7.) |
| PR7 | PR7 may edit `src/ui/useNow.ts` (to tick every second while the timer runs) and `src/ui/App.tsx` or `src/ui/plan/PlanView.tsx` (so `Choose a task` opens the Focus view), even though the plan's file list omits them. (Plan review minor 1.) |
| PR7 | The Live boxes run as one continuous drive in the order written, in one context per profile. The display rounds remaining time up to the second, so `18:42` holds under clock jitter. The unit test that serializes a running state starts it at 15 minutes elapsed. (Plan review r2 minors 3, 4.) |
| PR8 | Hand out PR8 only after PR7 is merged, not beside it. Its boxes need the timer (all APIs fail/hang: timer works) and the Focus view (drive every feature). Its branch starts from a `main` that has PR6 and PR7. (Plan review B2.) |
| PR8 | The all-APIs `hang` box also checks that no holiday label and no quote line show. (Plan review r2 minor 7.) |
| PR7 | Repeated issue (PR5, PR6): the lead did not push its branch. Push the branch and open a PR to main when the bar passes; do not merge. |
| PR7 | Lesson from PR6: a persistent browser profile must not be cleaned up with `rmSync` (Windows `EPERM`). Put it in `testInfo.outputPath(...)` or the drive's artifacts folder. |
| PR7 | File-list rule (as PR4-PR6): list every file from `git diff --name-only main...HEAD` outside PR7's file list, with a one-line reason each. |
| PR8 | Section 6 names the timer font, the accent and white cards, but no test checks them on the focus timer. Add one (in `focus.spec.ts` or the token test, with the `focus-running` preset) for both the Focus view and the Plan panel: the `role="timer"` element's first font family is Bricolage Grotesque, `.focus-bar-fill` is `rgb(244, 185, 66)`, the card is `rgb(255, 255, 255)`. (PR7 review 1.) |
| PR8 | In `tests/focus.test.ts` add a session ending `2026-12-21T00:30:00+02:00` that counts for the 21st, so a UTC date would fail. (PR7 review 2.) |
| PR8 | The quote drive saves a screenshot of the Focus view as well as the Plan and Habits views, in desktop and phone profiles. (PR7 review 5; the plan's last after-merge box needs all three views.) |
| PR8 | Push the branch and open a PR to main; do not merge. No `rmSync` on persistent profiles. File-list rule as PR4-PR7. |
| PR4 | Repeated issue (PR2, PR3): files changed outside the PR's file list without a reason. The report must list every file from `git diff --name-only main...HEAD` that is not in PR4's file list, with a one-line reason each. |
| PR2-PR8 | After-merge boxes: if the live URL arrives after several PRs merged, run each open after-merge box against the latest `main` deploy. If `gh api .../commits/<sha>/status` shows no Vercel status, use the latest successful production deployment of `main` instead (`gh api repos/KrisGosp/almanac/deployments`). (Plan review minor 4.) |

## For the plan review

MINOR findings from reviewing PROJECT.md that the plan should settle. The plan reviewer checks each one.

| Found in | Note |
|----------|------|
| | |

## Issue list

Found but not fixed. Revisit after the MVP.

| Found in | Issue | Severity | Decision |
|----------|-------|----------|----------|
| Plan review r1 | PLAN.md table and graph still say PR8 can run beside PR7; the PR8 condition overrides it. | MINOR | Order fixed by condition; no replan. |
| Plan review r1 | Design match checks tokens only; snow dots, rain white text and panel layout are not checked. | MINOR | Screenshots + "Look at when done". |
| Plan review r1 | `launchPersistentContext` localStorage persistence in WebKit is unprobed. If WebKit cannot persist, the restart step may run in Chromium only; the lead must say so in the report. | MINOR | Accept per report. |
| Plan review r1 | PR7 perf limit (1 s drift sampled each second) is near jitter. | MINOR | Watch in PR7 report. |
| Plan review r1 | An unmapped current weather code may fail the whole forecast; `nowCondition` should be optional. | MINOR | Log. |
| Plan review r1 | A carried-over task ticked done while the timer runs keeps the timer running. | MINOR | Log. |
| Plan review r2 | Forecast is fetched once per load; a tab open past Sofia midnight shows a 7th column without forecast until reload. | MINOR | Log. |
| Plan review r2 | Perf limits can fail a PR on noise. Perf boxes stay in the bar; a marginal miss gets one rerun before it counts. | MINOR | Judge in report review. |
| Plan review r2 | Date-derived UI risks a hydration mismatch; will surface in PR2 via the console-error rule. | MINOR | Lead handles. |
| Plan review r2 | Screenshots are git-ignored; report must give their local path. | MINOR | Check in report review. |
| Plan review r1 | PR5 is the largest PR (data layer, store, all task behaviour). | MINOR | Watch time box. |
| PR1 review | `src/app/icon.svg` is not in PR1's file list and the report doesn't mention it (it prevents a `/favicon.ico` 404 console error, explained in `features/page.md`). | MINOR | Accepted. |
| PR1 review | `tests/architecture.test.ts` creates `src/**/__probe_<pid>` folders and removes them only in `afterAll`. If Vitest is killed partway through, the folders stay behind and break lint, tsc and the build. | MINOR | Log. Fix: sweep stale probe folders in `beforeAll` or ignore them in lint. |
| PR1 review | `document`, `navigator` and `sessionStorage` are banned in `domain` but have no probe in the architecture test. | MINOR | Log. |
| PR2 review | Files outside PR2's list changed without a reason in the report: `README.md` and `tests/e2e/smoke.spec.ts` (others are explained). | MINOR | Accepted. |
| PR2 review | PLAN.md's christmas-week box says `Today 21`; the shipped heading is `Today Mon 21`, as the PR2 condition requires. | MINOR | Accepted; condition governs. |
| PR2 review | WebKit keyboard walk uses `Alt+Tab` on macOS and `Tab` elsewhere (`tests/support/keyboard.mjs`). Passes on both Windows and macOS. | MINOR | Log. |
| PR3 review | `src/ui/global.css` and `README.md` changed outside PR3's file list without a reason in the report (second time; see PR2). | MINOR | Accepted. Became a PR4 condition. |
| PR3 review | `useForecast` caches one promise per page life, so a failed or timed-out forecast never retries until reload. Fits 'once per load'. | MINOR | Log. |
| PR3 review | Unmapped current weather code rejects the whole forecast (already logged in plan review r1); confirmed in code. | MINOR | Log. |
| PR4 review | Drive recipe and e2e `fail`/`hang` cases use `christmas-week` (one year), so 'both years fail' is not exercised; reviewer's own new-year-week run passed. | MINOR | Log. |
| PR4 review | Author's transcript was recorded at main's head, not the PR head; reviewer's rerun at be5f3d7 passed. | MINOR | Accepted. |
| PR4 review | `perf.spec.ts` holiday-request metric uses the real clock and may undercount in a two-year week; report calls it 'mocked week'. | MINOR | Log. |
| PR4 review | `DayColumn.tsx` uses `key={name}` for holiday labels; duplicates on one day would collide. | MINOR | Log. |
| PR5 review | `change()` in `src/ui/useAlmanac.ts` backs up unreadable saved text and replaces it with `emptyData` even when the action changes nothing (for example an empty-title add). Nothing is lost (backup first). | MINOR | Log. Fix: after the backup, skip the write when `apply(current) === current`. |
| PR5 review | Report's `main` byte figure is PR4's, not remeasured; the byte test still passes against its limit. | MINOR | Accepted. |
| PR5 review | Drag is tested only in Desktop Chrome and Desktop Safari (as the plan asks); no touch drag on phones, the `Move to day` select covers it. | MINOR | Log. |
| PR6 review | `.claude/skills/verify-almanac/scripts/drives/tasks.mjs` still cleans its persistent profile with `rmSync`, which failed with `EPERM` on Windows in `saved.spec.ts` (fixed there in PR6). | MINOR | Log; PR7 condition avoids the pattern. Fix later the same way. |
| PR6 review | Lead's live drive ran at 83b7000, not head 351bf57 (docs only between them); reviewer's rerun at 351bf57 passed. | MINOR | Accepted. |
| PR7 review | No test covers the section 6 design tokens on the timer, progress bar and focus cards. The reviewer changed the font and accent and all 64 look and focus tests still passed. The shipped rendering is correct. | MINOR (reviewer said BLOCKING) | PR8 condition. |
| PR7 review | The 23:50 unit case is the same date in UTC, so it does not pin the Sofia date. Code is correct. | MINOR | PR8 condition. |
| PR7 review | A task chosen but not started, then ticked in Plan, stays in the Focus picker with `Start` enabled until another task is chosen (`focusOf` in `src/domain/focus.ts`, `FocusView.tsx`). Rule 1 says the picker lists unfinished tasks. | MINOR | Log. Fix: read an idle timer on a done task as idle with no task. |
| PR7 review | Keyboard focus drops to `body` after `Reset` (seen in Chromium); `Finish task` and `Choose a task` do not move focus either. | MINOR | Log. |
| PR7 review | The focus drive's only screenshot shows the Plan view, not the Focus view. | MINOR | PR8 condition. |
| PR8 review | No test checks that the quote's font is Instrument Sans (`.habits-quote`, `src/ui/habits/habits.css`). The rendering is correct; the line inherits it. | MINOR | Log. Fix: assert the first font family in `quote.spec.ts`. |
| PR8 review | The report's perf, `verify:live` and token-failure results have no saved log, only the drive has a transcript. The reviewer reproduced them. | MINOR | Accepted. |
| Live check | Open-Meteo answered 503 once (iPhone 14). The page showed `Forecast unavailable` and everything else worked, but the forecast stays missing until a reload (same cause as the PR3 `useForecast` issue). | MINOR | First candidate for the next batch: retry a failed forecast. |
| Live check | The `page` drive waits for `networkidle` within 5 s and counts any API error as a console error, so a slow or failing public API can fail it against the live URL. One of three parallel reruns timed out this way in one profile; the cause of that slow load was not captured. | MINOR | Log. Fix: in live mode wait for the banner, and print the URL of each console error. |

## Look at when done

Things a person should judge (how it looks and feels), with what the manager already checked. Never a reason to stop.

| PR | Look at | Already checked |
|----|---------|-----------------|
| PR2 | Today's `Today` tag pushes `Mon 21` about 33 px below the other dates. Phone: two columns per row, tall empty columns, full-width Sunday (follows the design). The h1 wraps to two lines at 390 px. | look.spec.ts passes in four profiles: no overflow at 390 px, focus rings, reduced motion, tokens. |
| PR3 | On a rain column, today's ink outline is faint against the slate fill. Rain fill `#6A7B93` with white text is about 4.3:1 (follows the design, just under AA for small text). | Reviewer looked at the forecast screenshot: matches design A; computed fills and white rain text checked in four profiles. |
| PR5 | Tasks drag from the task text with no drag handle. The add field's label reads `Add a task, Tuesday 22 December`. Delete is a plain `Delete` button. | Reviewer ran the tasks drive in four profiles (51 checks); look.spec.ts passes with the long-titles preset (60+ and 90+ char titles, carried-over task). |
| PR6 | Habit cells show no visible date (position, today ring and the label orient you). Habit rows follow the design tokens; the design canvas was not readable from the lead's session. | Reviewer ran the habits drive in four profiles (28 checks); look.spec.ts passes with 10 long-named habits (up to 65 chars, one unbroken) in Plan and Habits views. |
| PR7 | How the Focus view and the Plan Focus panel look: big timer, accent progress bar, pill buttons. | Reviewer viewed the Plan view and Focus view on desktop and iPhone 14: nothing cut off. look.spec.ts passes with a running timer in four profiles. |
| PR8 | How the quote line looks in the Plan habits panel. The text shows as DummyJSON sends it, including capitals such as `You'Re`. | Reviewer viewed the quote drive's 12 screenshots (Plan, Habits, Focus in four profiles): nothing cut off. The longest real quote (285 characters) wraps without overflow from 320 to 1280 px. |

## Cut or deferred

- None yet.

## Log

One line per event: plan approved, verdict for a PR, fix round opened, cut.

- 2026-12-16: PROJECT.md in place (commit 0f1fc2d). MANAGER.md created. Handed off to planning.
- 2026-12-16: Plan review round 1 (sonnet): 3 BLOCKING (look checks with data, PR8 needs PR7, sessions persistence), all solved as Conditions. Round 2 (fresh sonnet): PASS, minors added as Conditions or issues. Plan approved at commit 3ad7422. Estimates in schedule.
- 2026-12-16: PR1 handed out (auto run). Vercel URL not yet needed; required before PR2's after-merge box.
- 2026-12-16: PR1 report review (fresh sonnet, reran every box on a973595 including a fresh clone): VERIFIED, no BLOCKING findings, 3 minors added to the issue list. Head a973595, checked against main fb17ec3. Lead took ~15 min against a 2.5 h estimate.
- 2026-12-16: PR1 merged (#1, merge commit 1a0d9b4). It has no after-merge boxes. No Vercel deployment on main yet, so the URL is still needed before PR2's after-merge box can run (the PR2-PR8 condition covers a late URL).
- 2026-12-16: PR2 handed out (auto run), with its 3 conditions.
- 2026-12-21: PR2 report review (fresh sonnet, reran every box on Windows at 13886df): VERIFIED, no BLOCKING findings, 3 minors added. Head 13886df, checked against main 616b5f9. Lead took ~26 min against a 2.5 h estimate.
- 2026-12-21: PR2 merged (#2, merge commit 89934f3); main unchanged since the verdict. Its after-merge box stays open: still no Vercel deployment, so no live URL (the PR2-PR8 condition covers a late URL; the MVP is not done until it runs).
- 2026-12-21: PR3 handed out (auto run). No PR3 conditions besides the PR2-PR8 after-merge rule.
- 2026-12-21: PR3 report review (fresh sonnet, reran every pre-merge box in a fresh worktree at 1613490, plus verify:live against the local build): VERIFIED, no BLOCKING findings, 3 minors added. Head 1613490, checked against main 9efeb25. Lead took ~16 min against a 2.5 h estimate.
- 2026-12-21: PR3 merged (#3, merge commit 157da80); main unchanged since the verdict. Its two after-merge boxes stay open: still no Vercel deployment (commit status pending, 0 deployments), so no live URL.
- 2026-12-21: PR4 handed out (auto run), with a new condition: report every file outside its file list with a reason (repeated issue from PR2, PR3).
- 2026-12-21: PR4 report review (fresh opus, reran every pre-merge box at be5f3d7, plus verify:live and rollover): VERIFIED, no BLOCKING findings, 4 minors added. Head be5f3d7, checked against main 6cbde80. The lead was killed once (out of memory) and resumed in its worktree; ~25 min against a 1.5 h estimate.
- 2026-12-21: PR4 merged (#4, merge commit fa0d38d); main unchanged since the verdict. Its two after-merge boxes stay open: still no Vercel deployment, no live URL.
- 2026-12-21: PR5 handed out (auto run), with its PR5 condition (look.spec with long-title and carried-over preset). No user inputs needed.
- 2026-12-21: The 11:32 manager run failed (exit 1, usage limit) before reviewing PR5; this run picks it up.
- 2026-12-21: PR5 report review (fresh sonnet, own worktree at dfbb1e8, reran `npm run verify` and the tasks drive in four profiles, perf alone): VERIFIED, no BLOCKING findings, 3 minors added. Head dfbb1e8, checked against main 242f64c. The lead took ~14 min against a 4 h estimate.
- 2026-12-21: The lead had not pushed. Manager pushed `pr5-tasks`, opened #5 and merged it (merge commit 7ad7377); main unchanged since the verdict. Its two after-merge boxes stay open: still 0 deployments, no live URL.
- 2026-12-21: PR6 handed out (auto run), with its look condition (10 long habits preset) and the file-list reporting rule.
- 2026-12-21: PR6 report review (fresh sonnet, own worktree at 351bf57, reran `npm run verify`, the habits drive in four profiles, perf, look condition and file list): VERIFIED, no BLOCKING findings, 2 minors added. Head 351bf57, checked against main f2ba87b. The lead took ~18 min against a 2 h estimate.
- 2026-12-21: The lead had not pushed again (second time). Manager pushed `pr6-habits`, opened #6 and merged it (merge commit 3f449b0); main unchanged since the verdict. Its after-merge box stays open: still 0 deployments, no live URL.
- 2026-12-21: PR7 handed out (auto run), with its four PR7 conditions plus three new ones: push and open a PR (repeated issue), no `rmSync` on persistent profiles, and the file-list rule.
- 2026-12-22: The PR7 lead stopped before finishing: `pr7-focus` is on origin at 5c6d99d (last commit marked UNFINISHED WORK), with no report and no PR. Not a fix round and not a stop: the user's 2026-12-21 session checked the branch on macOS (lint, typecheck, unit, e2e and focus drive passed) and wrote a resume prompt. PR7 handed out again (auto run) to resume that branch with that prompt; what is left is the stability run, `npm run verify` with main's bytes, the ticked boxes, the report and the PR. Those results are not yet reviewed by the manager.
- 2026-12-22: PR7 report review (fresh sonnet, own worktree at 8ed87ed, reran `npm run verify`, the focus drive in four profiles, perf, main's bytes and every condition; all passed): VERIFIED, 5 minors added. Head 8ed87ed, checked against main c756ffa. The reviewer marked one finding BLOCKING (no test for the design tokens on the timer). The manager downgraded it: no box fails, nothing on the must-fix list ships, the rendering matches PROJECT.md, and the auto rules send an untested decision to the next PR as a condition.
- 2026-12-22: PR7 merged (#7, merge commit d1c1249); main unchanged since the verdict. The remote branch is deleted; the local branch and worktree `../almanac-pr7` stay (they hold the lead's evidence). Its after-merge box stays open: still 0 deployments, no live URL.
- 2026-12-22: PR8 handed out (auto run), the last MVP PR, with its PR8 conditions. After it merges, the open after-merge boxes of PR2-PR8 need the user to connect Vercel and give the live URL; the MVP is not done before they pass.
- 2026-12-22: PR8 report review (fresh sonnet, own worktree at 1a3631b, reran `npm run verify`, the quote drive in four profiles, perf, main's bytes, `verify:live` against the local build and every condition; also all eight feature drives): VERIFIED, no BLOCKING findings, 2 minors added. Head 1a3631b, checked against main f1068c6. The lead took ~14 min against a 2 h estimate.
- 2026-12-22: PR8 merged (#8, merge commit 8267ac1); main unchanged since the verdict. The remote branch is deleted; the local branch and worktree `../almanac-pr8` stay (they hold the lead's evidence).
- 2026-12-22: Stopped (product-call). All eight MVP PRs are merged, but the after-merge boxes of PR2-PR8 cannot run: still 0 deployments, no live URL. The user must connect Vercel and give the production URL. The MVP is not done until those boxes pass against the latest `main` deploy.
- 2026-12-22: Live URL received: https://almanac-tan.vercel.app. Vercel status is `success` for 8753ac7 (`main`, contains PR1-PR8; the older merge commits have no status, so the PR2-PR8 condition applies). Run by the manager, no separate reviewer: `npm run verify:live` RESULT PASS (Chromium and WebKit, desktop and phone; all three Christmas holidays labelled; no console errors). Drives `week`, `forecast`, `holidays`, `tasks`, `habits`, `focus` and `quote` passed on the first run in four profiles. `page` failed once on an Open-Meteo 503, then passed in 2 of 3 parallel reruns (the third had one 5 s load timeout). A 45 s probe then made 30 loads with every request answering 200. Judged an API outage with the correct failure state (log-only in section 7), not a failed box.
- 2026-12-22: All after-merge boxes of PR2-PR8 pass. MVP done. The boxes in PLAN.md are still unticked, because the manager does not edit PLAN.md; the next plan run ticks them. Evidence: `artifacts/verify-live/`, `artifacts/verify/live/`, `artifacts/live-*.log` (local, git-ignored).
- 2026-12-22: Batch 2 scoped at the user's request ("we should build it now"): the known issues worth fixing plus the whole later list. PROJECT.md rewritten, with the user's answers from intake. Review round 1 (fresh sonnet): 7 BLOCKING, fixed. Round 2 (fresh sonnet): 2 BLOCKING, fixed. Round 3 (fresh sonnet): PASS, 13 minors settled in PROJECT.md. Waiting for the user's approval; then planning, with PR numbers from PR9.
