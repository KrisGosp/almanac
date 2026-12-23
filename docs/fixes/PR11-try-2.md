# After the redesign: the Plan view's controls and columns

The user approved the new Habits and Focus views, then asked for a design review of the Plan view. The review is done. This round brings its fixes to the page, before PR12, in one PR.

## What the user said

> After that please analyze the main screen with some frontend design tool so it makes sure that all is perfect (hint: the dropdowns and some inputs are not)

## What to do

The fixes are commit 8cadf95 on the branch `prototype-habits-focus`. This part of it is real code, not throwaway. Bring over exactly these two files, and nothing from `src/ui/prototype`:

```
git diff 8cadf95^ 8cadf95 -- src/ui/global.css src/ui/plan/TaskItem.tsx | git apply
```

It applies cleanly to `main` at be6b92e. What it fixes:

1. The day dropdown on a task had the browser's own look. It now matches the design, with its own arrow, and has the same height as the button beside it.
2. The checkbox was the browser's 13 px default, blue when ticked. It is 18 px and ink.
3. Delete is an icon button. Its accessible name stays `Delete`.
4. The placeholder of `Add a task` had too little contrast on a rain column (3.8:1 in Chrome, about 2:1 in Safari). It is over 4.5:1, and the field is solid white.
5. The seven columns had different widths (152 to 176 px in Chrome). They are equal.
6. The `Today` label pushed today's date lower than the other dates. It now sits beside the weekday, so all dates line up.
7. The Focus panel stretched to the height of the Habits panel and was mostly empty. It is as high as its content.
8. Below 1000 px today takes two places in the grid, so no row has a gap. On a phone, empty days are no longer 400 px high.
9. On a phone the task's controls are 40 px high, and fields use 16 px text, because iOS Safari zooms the page into smaller ones.

One addition, because the user wants the same styles there too:

10. The task picker in the Focus view (`.focus-dock select` in `src/ui/focus/focus.css`) still has the browser's own arrow. Give it the same arrow and look as the day dropdown, at its present size, with 16 px text on a phone. Share the style instead of copying the arrow.

## The bar

`docs/PLAN.md` has no boxes for this work. These two are the bar. Put each result in the report.

- [ ] **Checks.** `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` exit 0.
- [ ] **Click-through.** Once, in a local build with made-up data in a throwaway browser profile, at 1280, 800 and 390 px. Points 1 to 10 hold, and nothing is cut off, also with a holiday, a carried-over task and a long task title on screen. Add a task, tick it, move it with the dropdown and delete it; drag one at 1280 px. Save one screenshot of the Plan view at each width, and one of the Focus view at 390 px, under `artifacts/pr11-plan-view/`.

If a Playwright spec or a `verify-almanac` drive reads something this changes, update it but do not run it: PR12 runs the whole set.

## Out of scope

- The layout of the Habits and Focus views, except the look of the picker.
- What any control does, and every accessible name.
- The saved data, and every later item: city, month view, task times, repeats, the session signal, export and import, background tints.
- Any other polish you notice. List it in the report.
- `docs/PLAN.md`, `docs/PROJECT.md` and `docs/MANAGER.md`.
- The worktree `../almanac-prototype` and the server on port 3210. The user is using both: do not work in, stop or remove them.
