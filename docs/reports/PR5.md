# PR5 report: saved data and tasks

**Goal.** You can add, tick, untick, delete and move tasks in the week, and they survive a reload and a browser restart (version 1 `AlmanacData` store, task rules, carry-over).

Branch `pr5-tasks`, worktree `C:/Projects/todo-planner-pr5`, 7 commits off `main`. Not pushed and no PR opened (outward-facing, not requested).

## Evidence

| Box | Result |
|---|---|
| Unit `tasks.test.ts`, `data.test.ts` | Pass. Carry-over, done past task hidden, ticking carried task sets `day` to `2026-12-21`, move, empty title, `parseData` accept/reject and JSON round-trip. |
| `npm run verify` | exit 0, rerun by me at the end: 131 passed, 13 skipped (same profile-limited skips as before). |
| Live, four profiles (`drive.mjs --pr pr5 --feature tasks`) | RESULT PASS, 51 checks, 0 FAIL, no console errors. Evidence in `artifacts/verify/pr5/` (git-ignored). |
| christmas-week add/tick/untick/move/delete | `Buy the tree` stored on `2026-12-22`, done true then false, moved to `2026-12-24`, deleted. Each step seen in page and parsed `almanac` key. |
| Drag Mon to Sat (Chrome, Safari) | Stored `day` `2026-12-26`. |
| Three tasks, reload, persistent-profile reopen | All three show in all four profiles. |
| before-midnight, +1 min | Task shows under new Today with `Carried over`; stored day unchanged. |
| `{not json` preset | `almanac.backup.<ms>` holds `{not json`, `almanac` holds the new task. |
| Two pages, one context | Both show both tasks; key holds both. |
| All APIs `fail` | Add, tick, move work. |
| Look condition | `look.spec.ts` runs phone width, keyboard focus ring and reduced motion with no preset and with preset `long-titles` (60+ char titles, a 90+ char unbroken title, a carried-over task, done tasks), in all four profiles. The spec asserts the preset rendered. |
| Perf: bytes | 141,104 gzipped over 6 scripts. `main` 139,448 (PR4 figure, not remeasured), +1,656, limit 164,448. |
| Perf: add latency | 20 adds with 200 tasks, Desktop Chrome: 12.8 to 17.6 ms, max 17.6, limit 100. First number recorded; `main` has no tasks. |

The two after-merge Live boxes stay open: there is no live URL.

## Files outside PR5's file list

Every file in `git diff --name-only main...HEAD` not in PR5's list:

- `src/ui/global.css`: styles for tasks, the add field and long-title wrapping.
- `tests/support/stub-apis.mjs`, `tests/support/stub-apis.d.mts`: a `saved` option that presets localStorage (needed for the look preset run).
- `tests/support/almanac.ts`: shared helpers for the new specs and the perf test.
- `tests/e2e/look.spec.ts`: runs the look checks with and without the preset (required condition).
- `tests/e2e/perf.spec.ts`: the 200-task add-latency metric.
- `.claude/skills/verify-almanac/SKILL.md`: documents the new drive options.
- `.claude/skills/verify-almanac/scripts/drive.mjs`: `ctx.open` accepts `saved`, `sameContextAs`, `profileDir` (preset, two pages, persistent profile).
- `docs/PLAN.md`: ticks PR5's boxes.
- `docs/reports/PR5.md`: this report.

## Decisions (reversible)

- Presets live in a top-level `saved` map in `fixtures/scenarios.json`; seeded once per context so reloads do not overwrite changes. `fixtures/scenarios.json` was re-serialized, so its diff is larger than the added map.
- Drag payload is `text/plain` with an `almanac-task:` prefix, because Playwright WebKit drops custom MIME types. Drag starts from the task text, with no handle.
- Saved text that fails `parseData` (including `version: 2`) stays untouched until the first write, then is backed up and replaced by `emptyData`.
- Control names: select `Move to day`, button `Delete`, add field `Add a task, Tuesday 22 December`.

## Needs the user

Nothing. Two things to judge by eye later: no drag handle, and the add-field label wording.
