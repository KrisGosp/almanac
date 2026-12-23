# PR11 fix round "try": the new Habits and Focus views

**Goal.** The Habits and Focus views show at a glance how today and the last days went, as in the prototype the user chose.

Branch `pr11-redesign`, worktree `../almanac-pr11-redesign`, PR https://github.com/KrisGosp/almanac/pull/12 (not merged). GitHub gave it number 12, so the plan's PR12 gets a higher number there. Check level: light.

**What I built.** Items 21 and 22, in the prototype's layout, sizes and colours, with the five settled differences. The Plan view's panels and the saved data are unchanged. The day and hour of a session come from `sofiaDate`, `sofiaClock` and `sofiaMinute` in `src/domain/dates.ts`, so PR13 changes the time zone in one file.

| Box | Result |
|---|---|
| Checks | Pass. `npm run lint`, `npm run typecheck`, `npm test` (176 tests) and `npm run build` exit 0. New unit tests cover the line under a habit's name, the totals, the time per task and where a session sits in its day. |
| Specs | Pass. `habits`, `focus`, `look` and `quote` specs in Desktop Chrome, one run: 44 passed. The `habits`, `focus` and `quote` drives are updated but not run, as the box says. |
| Click-through | Pass, with made-up data, stubbed APIs and a mocked clock, at 1280 px and 390 px. Habits: ticked today, 22 December and 10 December, added and deleted a habit. Focus: a 22-minute session moved the totals from 25 min to 47 min and from 4 h 21 min to 4 h 43 min, and its block was yellow for a minute. No console errors. Screenshots of both views, and of the prototype, are in the worktree's git-ignored `artifacts/pr11-redesign/`. |

**How to open it.** In the worktree, run `npm run build && npx next start --port 3418`, then open http://localhost:3418 and press `Habits` or `Focus`.

**Changed files outside the views, the domain and their tests**
- `tests/e2e/look.spec.ts`: it read the old summary in the Focus view and now reads the totals.
- `tests/e2e/quote.spec.ts`: today's button in the Habits view is now named `<habit>, today`.
- `.claude/skills/verify-almanac/scripts/drives/habits.mjs`, `focus.mjs`, `quote.mjs`: they read the old views.
- `.claude/skills/verify-almanac/features/habits.md`, `focus.md`: they described the old views.
- `docs/reports/PR11-try.md`: this report.

**Different from the prototype.** Just after midnight its hour scale starts at -1, and mine starts at 0. A block shows its title when a line of text fits, not from a fixed 18 minutes, so a map with many hours has no cut-off titles.

**Not fixed.** The saved data holds only the end and the length of a session. A session with a pause in it is drawn as one block that ends at the right time and starts too late. Two tasks with the same title share one line in `Where the time went`, as in the prototype.

**Needs the user.** Nothing.
