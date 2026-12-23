# Saved data

Everything the user adds is kept in the browser under the localStorage key `almanac.v2`. The MVP kept its data under `almanac`. The first load after the update copies that data to `almanac.v2`, and the page looks the same as before: every task, habit, tick, session and a running timer. The text under `almanac` never changes again, and a change that a tab still open on the MVP saves there does not appear in the new version.

## Sub-features

- `saved-move` opens the page with MVP data under `almanac`: six tasks, one of them carried over and one finished on a past day, three habits, four sessions, one of them of a deleted task, and a running timer. All of it shows in the Plan, Habits and Focus views, and `almanac.v2` holds exactly the moved data.
- `saved-old-text` adds a task, ticks one, pauses and starts the timer, and reloads. The new data holds all of the old data plus the change, and the text under `almanac` is the same string as before the first load.
- `saved-old-tab` writes a task under `almanac` from a second page, as a tab still open on the MVP does. The new version does not show it, also after a reload.
- `saved-live` runs `saved-move` and `saved-old-text` on the deployed page, in a fresh browser context, with MVP data dated around the real today.

## How to get to it (user POV)

- Open `/` in a browser that used the MVP. There is nothing to press.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.
- The recipe presets the `mvp-full` data of `fixtures/scenarios.json`. It never touches a real user's browser profile.

- **Local.** Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature saved`. The `observed` lines list what each view shows, the parsed `almanac.v2`, and whether the old text is unchanged. PASS lines start `every task`, `the timer`, `every habit`, `every session`, `after the load`, `after the add` and `old tab`.
- **Live.** Run `drive.mjs --pr <label> --feature saved --url <url>`. The `old tab` check runs only locally.
- **Proof.** `artifacts/verify/<label>/saved-<profile>-moved.png`, `-moved-habits.png` and `-moved-focus.png` show the three views after the move. `transcript-saved.md` ends with `RESULT PASS`.

## Gotchas

- The preset is written once per browser context, so a reload keeps the page's own changes.
- The preset's sessions are moved with the clock. Within an hour after midnight in Sofia, the live run counts some of today's sessions as yesterday's, and its expected totals follow.
- The second page opens `/icon.svg`, which shares the page's localStorage but does not run the page.
