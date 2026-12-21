# Habits

The Habits view adds and deletes habits. Each habit shows 28 day cells, oldest on the left and today on the right, and a `<n> day streak`. Each cell is a toggle button labelled like `Run, Mon 21 December`. The Plan view's `Habits, last four weeks` panel shows the same grids, and its cells toggle too. Habits live in the `almanac` localStorage key and survive a reload.

## Sub-features

- `habits-add-tick` opens the Habits view on `christmas-week`, adds `Run`, and ticks 19, 20 and 21 December. The streak reads `3 day streak` and the three cells have `aria-pressed="true"`.
- `habits-untick-reload` unticks 21 December. The streak reads `2 day streak`. After a reload the grid and the streak are unchanged.
- `habits-plan-panel` opens the Plan view. The panel heading reads `Habits, last four weeks`, the grid matches the Habits view, and ticking a cell there shows in the Habits view.
- `habits-delete` deletes `Run`. It is gone from both views and from the parsed `almanac` key.
- `habits-live` adds a habit on the deployed page, ticks today, reloads, finds it, and deletes it.

## How to get to it (user POV)

- Open `/`, press `Habits` in the view buttons, type a name in `Add a habit`, and press Enter or `Add`.
- Press a day cell to tick or untick it. Press `Delete <name>` to remove the habit.
- The Plan view shows the grids under the week, without `Delete`.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.
- The recipe opens one context per profile with `ctx.open({ scenario: "christmas-week" })` and uses no saved preset.

- **Local.** Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature habits`. Each profile runs the sub-features in order. PASS lines start `add and tick`, `untick`, `reload`, `plan`, `plan tick` and `delete`. The `observed` lines list the page's streak texts, the pressed cell positions and the parsed stored habits.
- **Live.** Run `drive.mjs --pr <label> --feature habits --url <url>`. It adds one habit, ticks today, reloads, expects it, and deletes it.
- **Proof.** `artifacts/verify/<label>/habits-<profile>.png` shows the last capture, the Plan view with the grid. `transcript-habits.md` ends with `RESULT PASS`.

## Gotchas

- The Habits view and the Plan panel both name their list `Habits`, but only one view shows at a time. Query a cell by its label, `<name>, <weekday> <d> <month>`.
- Cell positions run 0 to 27 from the left, so today is 27.
- Phone widths show the 28 cells in 7 columns, so a screenshot shows four rows per habit.
