# PROTOTYPE, throwaway

Three variants each of the Habits and Focus tabs, on the real page, switched with `?view=habits|focus&variant=now|A|B|C`.
Question: what should these two tabs look like, so that today's habits and every recorded focus session are obvious?

Run `npm run prototype`, open http://localhost:3210/?view=habits&variant=A.
All data is fake and lives in memory. A reload resets it. Nothing reads or writes localStorage. Do not merge to main.

## Verdict, 2026-12-23

- **Habits: variant A** (`HabitsA.tsx`, `habitsA.css`), with the three weeks before the last seven days under them, smaller and paler.
- **Focus: variant B** (`FocusB.tsx`, `focusB.css`), with the totals for today and the last seven days made big.
- The rest was not chosen. The agreed behaviour is in `docs/PROJECT.md`, section 2, items 21 and 22, on main. Rewrite it properly there; do not copy this code as it is.

## Plan view fixes, 2026-12-23

The same branch holds a second commit that restyles the Plan view's controls in the real files, `src/ui/global.css` and `src/ui/plan/TaskItem.tsx`. See it at http://localhost:3210/?view=plan. That commit's diff can be brought over as it is.
