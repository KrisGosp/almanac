# After PR11: build the new Habits and Focus views

The user tried PR11 and found nothing broken. They want the two views rebuilt now, before PR12. This is one round of work, in one PR.

## What the user said

> yeah it all works and the session is recorded. But it is barely shown.

> They suck. (about the Habits and Focus tabs)

> i like a for the habits. but also show the previous 3 weeks under the current week, just smaller and more pale. You can make the habit box height a bit more if needed. For the focus i like B, just make somehow the weekly and daily focus time more visible.

After those changes were made in the prototype:

> i like it, go ahead with it.

## What to build

- **What each view does:** items 21 and 22 in section 2 of `docs/PROJECT.md`. Items 5, 6 and 19 also hold.
- **How it looks:** the prototype, at 1280 px and 390 px. Section 6 of `docs/PROJECT.md` names its files and what must not be brought over.

To see the prototype, open `http://localhost:3210/?view=habits&variant=A` and `http://localhost:3210/?view=focus&variant=B`. The user's own server answers there: do not stop it, and do not work in or change `../almanac-prototype`. If it does not answer, make your own detached worktree of `origin/prototype-habits-focus`, run it on another port, and remove that worktree and server at the end. `git show origin/prototype-habits-focus:<path>` reads its code.

## Where the prototype and the page differ

The manager settled these. Follow them.

1. **Button names.** The timer's buttons are `Start`, `Pause`, `Reset` and `Finish task`, as item 22 says. After a pause the button reads `Start`, not the prototype's `Continue`, the same as in the Plan panel.
2. **Keyboard focus (item 5).** The prototype has none of this. `Choose a task` in the Plan panel still lands on the picker, `Reset` on `Start` (or on the picker when `Start` is disabled), and `Finish task` on the picker. The prototype removes the picker while a session runs, so check that it is back before focus moves to it.
3. **A streak of one day.** Item 21 gives no text for it. Use the prototype's `Started again today`, but `Started today` when it is the habit's only tick.
4. **Sessions for a screen reader.** Each session in the map has its task, start time and length as text, not only as a tooltip.
5. **One place for the time zone.** The day and the hour of a session come from functions in `src/domain`, next to `sofiaDate`. PR13 replaces Sofia with the chosen city there.

## The bar

`docs/PLAN.md` has no boxes for this work. These three are the bar. Put each result in the report.

- [ ] **Checks.** `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` exit 0. Unit tests cover the new logic in `src/domain`: the line under a habit's name, the totals, the time per task, and where a session sits in its day.
- [ ] **Specs.** The unit tests, Playwright specs and `verify-almanac` drives that this work breaks are updated, and only those spec files run, once, with `--project="Desktop Chrome"`. Expect `habits.spec.ts`, `focus.spec.ts` and `look.spec.ts`, which reads `1 session today, 25 min` in the Focus view. Check whether `quote.spec.ts` needs a change: it ticks a habit in the Habits view and uses the timer. Drives are updated but not run: PR12 runs them.
- [ ] **Click-through.** Once, in a local build with stubbed or made-up data in a throwaway browser profile, at 1280 px and 390 px, beside the prototype. Habits: tick today, tick a day in the last seven and one in the three weeks before, add and delete a habit. Focus: run a session of at least 1 minute, finish it, and see both totals go up and the new block stand out. Save one screenshot of each view at each width under `artifacts/pr11-redesign/`.

## Out of scope

- The Habits and Focus panels in the Plan view. They stay exactly as they are, with `N day streak` and `N sessions today, N min`.
- The saved data. No new field, no new key, no change to `AlmanacData`. PR12 does that.
- Every later item: city, month view, task times, repeats, the session signal and its switch, export and import, background tints.
- The other prototype variants, and any polish the prototype does not show.
- `docs/PLAN.md`, `docs/PROJECT.md` and `docs/MANAGER.md`.
