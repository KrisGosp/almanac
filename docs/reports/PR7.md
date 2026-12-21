# PR7 report: focus timer

**Goal.** You can run a 25-minute timer for a task, pause it, reset it, and finish the task, and the view counts today's sessions.

Branch `pr7-focus`, worktree `../almanac-pr7`, off `main` at 7e18584. This session resumed the branch at 5c6d99d and changed no code, test or drive. It ran the remaining checks, ticked the boxes and wrote this report. Every PR7 box in `docs/PLAN.md` is ticked except the after-merge Live box, which waits for a live URL.

Commit 5c6d99d has the message `test: UNFINISHED WORK, continue form here`. It holds the reload fix described below. It was left as is because the branch was already pushed, and rewording it would need a force-push.

## What changed for the user

- The Focus view has a `Task` select with the week's unfinished tasks, carried-over ones included. Below it are the time left, a progress bar, `Start` or `Pause`, `Reset`, `Finish task`, and today's summary, for example `2 sessions today, 37 min`. The select is disabled while the timer runs or is paused.
- The Plan view has a Focus panel with the same timer and summary, plus `Start` or `Pause` and `Finish task`. With no task chosen it shows `Choose a task`, which opens the Focus view.
- The timer keeps counting through a reload, a hidden tab and a closed page. A session that ended while the page was closed is recorded once, also with two pages open.
- `Finish task` ticks the task and records the whole minutes elapsed, if at least 1. `Reset` records nothing.
- The timer and the sessions are stored in the `almanac` key's existing `timer` and `sessions` fields.

## Evidence

I ran everything below on macOS at 5c6d99d. The commits after it change only `docs/`.

| Box | Result |
|---|---|
| Unit `tests/focus.test.ts` | Pass. Start, pause at 10 min, wait 1 h, start, 5 more minutes: 10:00 left. A state serialized while running at 15 min elapsed, parsed and checked 3 min later: 7:00 left. Completion gives one 25 min session with the right `endedAtMs`, and a second completion adds none. Finish at 12:40 records 12 min and ticks the task. Finish at 0:30 records nothing and ticks the task. Reset records nothing. A session that ends at 23:50 on 20 December counts for the 20th, not the 21st. |
| `npm run verify` | exit 0 with `PERF_MAIN_BYTES=141382`. Vitest 101 passed. Playwright 177 passed, 19 skipped (tests limited to some profiles). |
| Live, four profiles (`drive.mjs --pr pr7 --feature focus`) | `RESULT PASS`, 11 checks per profile, 44 PASS, 0 FAIL, no console errors. Transcript `artifacts/verify/pr7/transcript-focus.md`, screenshots `artifacts/verify/pr7/focus-<profile>.png` (git-ignored, in the worktree). Server stopped with Cleanup, port 3418 free. |
| Start, 6:18, `Pause`, 10:00 | timer `18:42`, then still `18:42` with stored `kind: "paused"` |
| `Start`, 2:00, reload | timer `16:42` with stored `kind: "running"`, then `16:37` after 5 more seconds |
| Hide, 20:00, show | timer `25:00`, idle, `1 session today, 25 min` |
| `Start`, 3:00, `Reset` | timer `25:00`, still `1 session today, 25 min` |
| `Start`, 12:40, `Finish task` | task ticked in the Plan view, `2 sessions today, 37 min`, second stored session has `minutes: 12` |
| Plan panel | same timer and summary as the Focus view. `Start` there runs the timer: `24:00` after 1:00. |
| Delete the task while the timer runs | timer `25:00`, no task (`Choose a task` shows), still `2 sessions today, 37 min`, same two stored sessions |
| Perf: script bytes | 142,724 gzipped over 6 scripts. `main` at 7e18584, measured in a throwaway worktree: 141,382. +1,342 bytes. Limit 166,382. |
| Perf: timer drift | `perf: timer gap over 60 samples, 1 s apart, real clock: max 0.021 s, mean 0.018 s, limit 1`. One run in Desktop Chrome, no rerun needed. First number recorded, since `main` has no timer. |

The Live rows are one continuous drive in the plan's order, in one context per profile. All four profiles showed the same timer and summary values.

The drift number is small because the test samples about 20 ms after each tick. The display rounds up to the second, so a sample just before a tick would read a gap near 1 s with no drift. The run shows that no tick was missed or late at any of the 60 samples: a late tick would have read about 1.02 s.

The after-merge Live box stays open. There is no live URL.

## Conditions from MANAGER.md

| Condition | Result |
|---|---|
| Look checks with a running timer and a recorded session | Pass, 12 of 12 inside `npm run verify`: three `look.spec.ts` checks (390 px width, keyboard walk with focus ring, reduced motion) in four profiles with the `focus-running` preset. In both the Focus view and the Plan panel the spec first asserts a visible `Pause`, the timer text and `1 session today, 25 min`. |
| Reload after completion and after `Finish task` | Pass in the spec and in the drive. The summary and the stored `sessions` are the same before and after each reload. |
| Persistent-profile browser restart | Pass in all four profiles. WebKit persisted: Desktop Safari and iPhone 14 showed `2 sessions today, 50 min` and the same stored sessions after the restart. The seed holds one session, so a lost profile would have shown `1 session today, 25 min`. |
| No `rmSync` on a persistent profile | The profile is in `testInfo.outputPath("profile")`. |
| Stability | `focus.spec.ts` with `--repeat-each=3`, four profiles: 36 passed, no flake. |

## The reload fix

The mocked clock keeps running while the page reloads, so the timer could read less than `16:42` by the time the test looked. Commit 5c6d99d pauses the mocked clock before the reload and resumes it after the check, in both `focus.spec.ts` and `drives/focus.mjs`. The stability run above covers the spec.

## Files outside PR7's file list

Every file in `git diff --name-only main...HEAD` not in PR7's list:

- `fixtures/scenarios.json`: adds the `focus-running` saved-data preset for the look condition.
- `src/ui/App.tsx`: passes `PlanView` the callback that opens the Focus view (allowed by the condition).
- `src/ui/focus/focus.css`: focus styles in their own file, as PR6 did for habits.
- `src/ui/focus/focusActions.ts`: the choose, start, pause, reset and finish actions that the view and the panel share.
- `src/ui/plan/PlanView.tsx`: hands that callback to `FocusPanel` for `Choose a task` (allowed by the condition).
- `src/ui/useNow.ts`: takes a step and a phase, so the page ticks every second while the timer runs (allowed by the condition).
- `tests/e2e/look.spec.ts`: runs the look checks with the `focus-running` preset and asserts it rendered.
- `tests/e2e/perf.spec.ts`: the PR7 timer drift metric.
- `docs/PLAN.md`: ticks PR7's boxes.
- `docs/reports/PR7.md`: this report.

## Worth knowing

After you delete a running task, the stored `timer` still says `running` for the deleted id. The page reads it as idle with no task, and no session is recorded. This is behavior rule 5 in `docs/PLAN.md`, so the delete code needed no change.

## Principles that changed a choice

- **Laziness Protocol.** No check failed, so no code was edited.
- **Prove It Works.** I reran the checks instead of quoting the previous session, and read the restart test's seed logic before reporting that WebKit persisted.
- **Explain the Number.** The drift figure is reported with its sampling offset, because 0.021 s alone would overstate the display's precision.

## Needs the user

Nothing blocks merge.
