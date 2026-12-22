# Manager log, batch 2

Owner: manager. Nobody else edits this file.

The MVP (PR1-PR8) is done and live. Its plan, log and reports are in `docs/mvp/`. A "plan approved" line there is about the MVP, not about this batch. In this batch "MVP" in the kstack skills means batch 2: section 2, items 1 to 20 of PROJECT.md.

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
| | | | | |

## Conditions

Blocking findings solved by hand-out order or command text instead of a replan. Apply each when handing out its PR.

| PR | Condition |
|----|-----------|
| Every PR | Push the branch and open a PR to `main` when the bar passes. Do not merge. (Missed in MVP PR5 and PR6.) |
| Every PR | The report lists every file from `git diff --name-only main...HEAD` outside the PR's file list, with a one-line reason each. |
| Every PR | Save the output of the perf run and of any `verify:live` run under `artifacts/`, and give the local path in the report. |
| Every PR | Do not delete a persistent browser profile with `rmSync`. Put it in `testInfo.outputPath(...)` or the drive's artifacts folder. |
| Every PR | `look.spec.ts` passes in all four profiles with the new controls on screen and long content in them. |
| Every PR | An after-merge check that fails only because a public API failed, with the page showing the right failure state, is run again before it counts. |

## For the plan review

MINOR findings from reviewing PROJECT.md that the plan should settle. The plan reviewer checks each one.

| Found in | Note |
|----------|------|
| PROJECT.md review r3 | Late wording changes after round 3 (item 12 pattern changes, item 13 one tab only, item 16 phone marks, rows 9, 10, 13, 14, 17 and 18) had no fresh review. Check that each can be tested as written. |
| Orient | Check that the plan follows every line of "Directive for planning". |

## Issue list

Found but not fixed.

| Found in | Issue | Severity | Decision |
|----------|-------|----------|----------|
| MVP PR3 | Today's ink outline is faint on a rain column. The new rain fill is slightly darker, so it may get fainter. | MINOR | Log. |
| MVP PR5 | No touch drag on phones. The `Move to day` select covers it. | MINOR | Log. |
| MVP PR6 | Habit cells show no visible date. | MINOR | Log. |
| Batch 2 scope | A task's title or time cannot be edited after adding it. The manager suggested adding this; the user approved the spec without it. | MINOR | First candidate for the later list. |

## Look at when done

Things a person should judge (how it looks and feels), with what the manager already checked. Never a reason to stop.

| PR | Look at | Already checked |
|----|---------|-----------------|
| | | |

## Cut or deferred

- None yet.

## Log

One line per event: plan approved, verdict for a PR, fix round opened, cut.

- 2026-12-22: Batch 2 PROJECT.md approved by the user, as written (no task editing). Three review rounds, the last one PASS (details in `docs/mvp/MANAGER.md`). MVP documents moved to `docs/mvp/`. Next: planning. There is no plan for this batch yet.
- 2026-12-22: Auto run. No `docs/PLAN.md` for batch 2, so handed off to a planning session (Multi-phase plan, PR9 onwards, with the directive above). No user input needed.
