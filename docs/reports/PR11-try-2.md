# PR11 fix round "try 2": the Plan view's controls and columns

**Goal.** Every dropdown, checkbox, button and text field in the Plan view matches the design at desktop, tablet and phone width, and the seven day columns line up.

Branch `pr11-plan-view`, worktree `../almanac-pr11-plan-view`, PR https://github.com/KrisGosp/almanac/pull/13 (not merged). Check level: light.

**What I built.** The two files from 8cadf95, unchanged, in the first commit. In the second, the task picker in the Focus view gets the day dropdown's look. That look moved to the `select` element in `global.css`, so both dropdowns share one arrow. The picker keeps its height of 48 px, and a long title in it ends in `…`.

| Box | Result |
|---|---|
| Checks | Pass. `npm run lint`, `npm run typecheck`, `npm test` (176 tests) and `npm run build` exit 0. No new unit tests: the change is styles and one icon. |
| Click-through | Pass, with made-up data, stubbed APIs and a mocked clock, at 1280 and 800 px in Chromium and 390 px in WebKit. Points 1 to 10 hold, and nothing is cut off with three holidays, a carried-over task and long titles. Add, tick, move and delete work at each width, and the drag works at 1280 px. No console errors. |

**Measured.** At 1280 px all columns are 162.3 px wide, and every date starts 34.8 px below the top of its column. The placeholder is 9.4:1 on white. The Focus panel is 295 px high beside a Habits panel of 507 px. On the phone, empty days are 224 to 279 px high, the task controls are 40 px, and the fields and both dropdowns use 16 px text.

**Screenshots.** `plan-1280.png`, `plan-800.png`, `plan-390.png` and `focus-390.png` are in the worktree's git-ignored `artifacts/pr11-plan-view/`, with the logs and the script `click.mjs`.

**How to open it.** In the worktree, run `npm run build && npx next start --port 3418`, then open http://localhost:3418.

**Other changed files.** Only `docs/reports/PR11-try-2.md`, this report. By reading, no Playwright spec or `verify-almanac` drive depends on what changed, so none is updated. I did not run them: PR12 does.

**Not fixed.** In a narrow column a long word in a task title can break in the middle, for example `neighbourho-od` at 1280 px. The checkbox stays 18 px on a phone, but its whole title is also a tap target.

**Needs the user.** Nothing.
