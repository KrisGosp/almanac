# PR6 report: habits

**Goal.** You can add and delete a habit, tick or untick any of the last 28 days, and see its current streak, in both the Habits view and the Plan Habits panel, saved with the rest of the data.

Branch `pr6-habits`, worktree `C:/Projects/todo-planner-pr6`, 6 commits off `main` (f2ba87b). Not pushed and no PR opened, because that is outward-facing and was not requested. Every PR6 box in `docs/PLAN.md` is ticked except the after-merge Live box, which waits for a live URL.

## What changed for the user

- The Habits view has an `Add a habit` field with an `Add` button (Enter works too). Each habit row shows its name, `N day streak`, a `Delete` button (accessible name `Delete <name>`) and 28 toggle cells, oldest left, today right with an accent ring. Each cell is a button with `aria-pressed` and a label such as `Run, Mon 21 December`.
- The Plan view shows a white `Habits, last four weeks` panel under the week, with the same rows and no Delete. Ticking there updates the Habits view. With no habits, the panel reads `No habits yet. Add one in the Habits view.`
- Cells sit 28 per row when the row is wide, 14 below 640 px and 7 below 400 px (a container query on each row). At 390 px that gives 4 rows of about 40 px cells.
- Habits are stored in the `almanac` key's existing `habits` array. Days older than 28 days stay stored and are not shown.

## Evidence

All runs are mine, at the branch head unless noted, one heavy command at a time.

| Box | Result |
|---|---|
| Unit `tests/habits.test.ts` | Pass. With today `2026-12-21`: done days 19, 20, 21 give 3. Done days 19, 20 give 2. Done days 18, 19 give 0. None gives 0. 2026-12-30 to 2027-01-02 gives 4. Toggling a day twice leaves `doneDays` as it was. Also: gap, sorted insert, old days kept, add trims, blank adds nothing, remove, 28-day window. |
| `npm run verify` | exit 0 with `PERF_MAIN_BYTES=141104`. Vitest 80 passed. Playwright 152 passed, 16 skipped (profile-limited perf and drag tests, as before). |
| Live, four profiles (`drive.mjs --pr pr6 --feature habits`, build at 83b7000) | `RESULT PASS`, 7 checks per profile, 28 PASS, 0 FAIL, no console errors. Transcript `artifacts/verify/pr6/transcript-habits.md`, screenshots `artifacts/verify/pr6/habits-<profile>.png` (git-ignored). Server stopped with Cleanup, port 3418 free. |
| Add `Run`, tick 19, 20, 21 | observed `{"streaks":["3 day streak"],"pressed":[25,26,27],"stored":[{"name":"Run","doneDays":["2026-12-19","2026-12-20","2026-12-21"]}]}` |
| Untick 21, reload | observed `{"streaks":["2 day streak"],"pressed":[25,26],...}` before and after the reload |
| Plan view | heading `Habits, last four weeks`, same `2 day streak` and cells 25, 26, no Delete button. Ticking 18 December in the panel gives `3 day streak` and cells 24, 25, 26 in the Habits view. |
| Delete `Run` | gone from both views. Stored `habits` is `[]`. |
| Look condition | `look.spec.ts` runs phone width (390 px), keyboard walk with focus ring, and reduced motion with a third preset, `long-habits`: 10 habits, names of 40 to 65 characters, one 65-character unbroken name, 26 ticked cells in the window and one day outside it. In both the Plan and the Habits view the spec asserts 10 habit rows, exactly 26 pressed cells, and the long name visible. Passes in all four profiles inside `npm run verify`. |
| Perf: bytes | 141,717 gzipped over 6 scripts. `main` measured today at f2ba87b in a throwaway worktree: 141,104. +613 bytes. Limit 166,104. |
| Perf: cell click | 10 habits, Plan view, 20 clicks, Desktop Chrome, click to `aria-pressed` change: 5.9, 4.8, 5.3, 4.7, 4.9, 4.6, 5.5, 4.6, 4.9, 4.5, 4.4, 4.7, 4.6, 5, 4.5, 4.6, 4.5, 4.7, 4.5, 4.7 ms. Max 5.9 ms, limit 100. First number recorded, since `main` has no grid. |
| Stability | `habits.spec.ts` and `saved.spec.ts` with `--repeat-each=3`, four profiles: 84 passed. |

The after-merge Live box stays open. There is no live URL.

## Two failures found on rerun, and their fixes

The worker's `npm run verify` passed. My first two reruns did not.

1. `tests/e2e/habits.spec.ts` in Desktop Safari clicked `Habits` right after `page.goto`, before React hydrated, so the click was lost under parallel load. The spec and the drive now wait for the Plan `h1`, which renders only in the browser. `look.spec.ts` already did this.
2. `tests/e2e/saved.spec.ts` (PR5's browser-restart test) failed in Desktop Chrome and then in Pixel 7 with `EPERM` from `rmSync` on its temporary profile. Every assertion had passed, but Windows still held files from the closed browser. `rmSync` with `maxRetries: 10` still failed. The profile now lives in `testInfo.outputPath("profile")`, which Playwright clears at the next run, so the test has no cleanup to fail. `.claude/skills/verify-almanac/scripts/drives/tasks.mjs` has the same `rmSync` pattern. I left it, because PR6 does not run it.

## Files outside PR6's file list

Every file in `git diff --name-only main...HEAD` not in PR6's list:

- `src/ui/habits/habitActions.ts`: the add, remove and toggle actions that the view and the panel share.
- `src/ui/habits/habits.css`: habit styles in their own file, so PR7 never shares `global.css` edits with this PR.
- `src/ui/useAlmanac.ts`: exports `change` and makes `newId` generic, so habit actions reuse the one read-apply-write path. Two lines.
- `fixtures/scenarios.json`: adds the `long-habits` saved-data preset that the look condition requires.
- `tests/e2e/look.spec.ts`: runs the look checks with the `long-habits` preset and asserts it rendered (condition 1). It also raises the Tab-walk cap from 200 to 500 presses and measures the 390 px controls in one in-page pass, because 280 cells timed out in WebKit with one round trip per control.
- `tests/e2e/perf.spec.ts`: the PR6 cell-click latency metric.
- `tests/e2e/saved.spec.ts`: the restart test's profile moved to the test output folder (fix 2 above).
- `docs/PLAN.md`: ticks PR6's boxes.
- `docs/reports/PR6.md`: this report.

## Decisions (reversible)

| Choice | Why |
|---|---|
| `HabitsView` and `HabitsPanel` call `useNow()` themselves | `App.tsx` and `PlanView.tsx` stay untouched, so PR6 and PR7 edit disjoint files, as the plan intends. |
| Habit styles in `src/ui/habits/habits.css`, not `global.css` | Same reason. PR7 will append to `global.css`. Two appends at its end would conflict. |
| `change` exported instead of new entries in `actions` | One shared write path, and a smaller edit in a file PR7 is likely to touch. |
| Pure `src/domain/habits.ts` over `AlmanacData`, with `doneDays` kept sorted | Same shape as `tasks.ts`. Sorted insert makes "toggle twice" an exact round trip. |
| Cells show no visible date. Position and the today ring orient you, and the label names the day | Fits "visual polish beyond the design" being out of scope. Worth a look by eye. |
| Delete's accessible name is `Delete <name>`, visible text `Delete` | Ten `Delete` buttons on one page need distinct names for a screen reader. |

The design canvas (claude.ai artifact) refused access from this session, so the habit rows follow the design tokens (ink, page, card, accent, Bricolage heading) and the existing card shapes, not the canvas itself.

## Throughput checkpoint

| Item | Value |
|---|---|
| Blocking first steps | Worktree, `npm ci`, the fixed data shape and the shared-file rule before any code |
| Independent workstreams | n/a: one coupled feature of about 10 files |
| Shared mutable state | The `almanac` key keeps its single read-apply-write path (`change`). Files shared with PR7 avoided by design |
| Smallest safe decomposition | One `sonnet medium` worker (the `feature` line) with a fixed design, then my own review, reruns, two test fixes, the drive and the main-bytes measurement |

## Principles that changed a choice

- **Separate Before Serializing Shared State.** Habit styles went in their own CSS file, and each habits component gets today itself, so PR6 shares no file with PR7 except a two-line export.
- **Laziness Protocol.** `change` is exported rather than adding a second write path. For the `EPERM` failure I deleted the cleanup instead of tuning retries.
- **Model the Domain.** Habit rules are pure functions over `AlmanacData` in `domain`, so the streak and toggle rules are unit-tested without a browser.
- **Prove It Works.** I did not accept the worker's green run. Rerunning found two failures, and I measured `main`'s bytes instead of reusing an old figure.

## Needs the user

Nothing blocks merge. Judge by eye later: cells carry no visible date, and the habit rows are styled from the design tokens because the canvas was not readable here.
