# Tasks

Each day column has an add field, and each task has a checkbox labelled with its title, a `Move to day` select and a `Delete` button. Tasks live in the `almanac.v2` localStorage key, so they survive a reload and a browser restart, show in a second tab, and keep working when every API fails. An unfinished task from a past day shows in today's column under `Carried over`.

## Sub-features

- `tasks-crud` adds `Buy the tree` to Tue with the keyboard, ticks it, unticks it, moves it to Thu with `Move to day`, then deletes it. Each step shows in the page and in the parsed `almanac.v2` key.
- `tasks-drag` drags a task from Mon onto Sat in Desktop Chrome and Desktop Safari. Its stored day becomes `2026-12-26`.
- `tasks-own-day` drops a task on the day it already shows on, in Desktop Chrome and Desktop Safari. A task on its own day and a carried-over task on today both give a `drop` event and no write to localStorage. A drop on another day gives exactly one write.
- `tasks-persist` adds three tasks, reloads, then closes the browser and reopens the same persistent profile. All three still show. Each run makes a new profile folder, `tasks-profile-<random>`, in the evidence folder.
- `tasks-carry-over` opens `before-midnight` with an unfinished task today, fast-forwards 1 minute, and finds it under the new `Today` with `Carried over`.
- `tasks-backup` presets `almanac.v2` to `{not json`, adds a task, and finds `almanac.v2.backup.<ms>` holding `{not json` and `almanac.v2` holding the task.
- `tasks-two-pages` adds a task in each of two pages of one context. Both pages show both, and the key holds both.
- `tasks-apis-fail` fails all three APIs. Add, tick and move still work.
- `tasks-live` adds a task on the deployed page, reloads, finds it, and deletes it.

## How to get to it (user POV)

- Open `/`. The Plan view shows an `Add a task, <weekday> <d> <month>` field in each column.
- Type a title and press Enter. Tick the checkbox, pick a day in `Move to day`, press `Delete`, or drag the task onto another column.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.
- Saved data is preset with `ctx.open({ scenario, saved })`. `saved` is a name from the `saved` map in `fixtures/scenarios.json` (for example `long-titles`), data in the MVP or the `almanac.v2` format, or `{ raw: "<text>", key: "almanac.v2" }` for text stored as is. The preset is written once per context, so a reload keeps the page's own changes.
- `ctx.open({ sameContextAs: page })` opens a second page in that page's context. `ctx.open({ profileDir })` opens a persistent profile, so a recipe can close it and open it again. `ctx.profile` names the profile.

- **Local.** Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature tasks`. Each profile runs the sub-features in order. PASS lines start `add`, `tick`, `untick`, `move`, `delete`, `drag`, `own day` and `other day` (two desktop profiles only), `reload`, `restart`, `before-midnight`, `backup`, `two pages` and `fail`. The `observed` lines list the page's titles and the parsed stored tasks. After a drop on the same day they also list `writes` (`Storage.prototype.setItem` calls) and `drops`.
- **Live.** Run `drive.mjs --pr <label> --feature tasks --url <url>`. It adds one task, reloads, expects it, and deletes it.
- **Proof.** `artifacts/verify/<label>/tasks-<profile>.png` shows the task after the move to Thu. The desktop files ending in `-own-day` show both tasks where they were after the drops. `transcript-tasks.md` ends with `RESULT PASS`.

## Gotchas

- Task rows are `li.task`, and day columns are `li.day`, so a role query for `listitem` inside the week matches both. Query the task list by its name, `Tasks, <weekday> <d> <month>`.
- Playwright's WebKit drag keeps only `text/plain`, so the page puts the task id there with an `almanac-task:` prefix.
- Start a drag on the task title, not on the select or the button.
- A persistent-profile recipe must close its context before it reopens the profile.
- The drive does not delete its `tasks-profile-<random>` folders. Each run leaves one per browser profile in `artifacts/verify/<label>/`.
