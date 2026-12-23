# Habits

The Habits view adds and deletes habits. Each habit is a row. A big button labelled like `Run, today` ticks today, and a ticked row is yellow. Under the name one line says where the habit stands: `3 days in a row`, `Started today`, `Started again today`, `Tick today to make it 3 days`, `Last done 2 days ago` or `Not started yet`. Beside it are 28 toggle buttons for the four weeks before today, newest week first, labelled like `Run, Sun 20 December`. The top of the view reads `1 left for Monday 21 December.` or `All done for today.` The Plan view's `Habits, last four weeks` panel shows 28 day cells per habit, oldest on the left and today on the right, with a `<n> day streak`, and its cells toggle too. Habits live in the `almanac.v2` localStorage key and survive a reload.

## Sub-features

- `habits-add-tick` opens the Habits view on `christmas-week`, adds `Run`, and ticks 19 and 20 December and today. The line reads `3 days in a row`, the row is yellow and the two days have `aria-pressed="true"`.
- `habits-untick-reload` unticks today. The line reads `Tick today to make it 3 days`. After a reload the days and the line are unchanged.
- `habits-oldest-day` ticks 23 November, the oldest day shown, and unticks it.
- `habits-plan-panel` opens the Plan view. The panel heading reads `Habits, last four weeks`, it shows `2 day streak` with the same days pressed, and ticking a cell there shows in the Habits view.
- `habits-delete` deletes `Run`. It is gone from both views and from the parsed `almanac.v2` key.
- `habits-live` adds a habit on the deployed page, ticks today, reloads, finds it, and deletes it.

## How to get to it (user POV)

- Open `/`, press `Habits` in the view buttons, type a name in `Add a habit`, and press Enter or `Add`.
- Press the big button to tick today, or a day beside the name to tick or untick that day. Press `Delete <name>` to remove the habit.
- The Plan view shows its habits panel under the week, without `Delete`.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.
- The recipe opens one context per profile with `ctx.open({ scenario: "christmas-week" })` and uses no saved preset.

- **Local.** Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature habits`. Each profile runs the sub-features in order. PASS lines start `add and tick`, `untick`, `oldest day`, `reload`, `plan`, `plan tick` and `delete`. The `observed` lines list the Habits view's lines, done rows and pressed days, the Plan panel's streaks and pressed cell positions, and the parsed stored habits.
- **Live.** Run `drive.mjs --pr <label> --feature habits --url <url>`. It adds one habit, ticks today, reloads, expects it, and deletes it.
- **Proof.** `artifacts/verify/<label>/habits-<profile>.png` shows the Plan view with the panel, and `habits-<profile>-view.png` the Habits view. `transcript-habits.md` ends with `RESULT PASS`.

## Gotchas

- The Habits view and the Plan panel both name their list `Habits`, but only one view shows at a time. Query a cell by its label, `<name>, <weekday> <d> <month>`.
- In the Plan panel, cell positions run 0 to 27 from the left, so today is 27. There today is `Run, Mon 21 December`, and in the Habits view it is `Run, today`.
- Phone widths show the panel's 28 cells in 7 columns, so a screenshot shows four rows per habit.
