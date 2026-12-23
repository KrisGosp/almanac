# Focus

The Focus view runs a 25-minute timer for one task. You choose an unfinished task of the week, then `Start`, `Pause`, `Reset` or `Finish task`. The timer reads the remaining time as `mm:ss`, rounded up to the second. While a session runs or is paused, the task's title replaces the picker. The totals for `Today` and `Last seven days` read like `37 min` or `1 h 29 min`. Under them a map has one column per day for the last seven days, with each session as a block at its time, the running session as it grows, and a line at now. Each block says its task, start time and length as text. `Where the time went` lists the time per task for the same days. A new session stands out for a minute. A timer that reaches 25 minutes records a 25-minute session and goes idle on the same task. `Finish task` records the whole elapsed minutes if at least 1 and ticks the task. The Plan view's Focus panel shows the same timer over a progress bar, and a summary such as `No sessions today` or `2 sessions today, 50 min`, with `Start` or `Pause` and `Finish task`, or `Choose a task`, which opens the Focus view. Ticking the timer's task in the Plan view does the same as `Finish task`, and a task that is ticked is never chosen in an idle timer. Keyboard focus moves to `Start` after `Reset`, to the `Task` picker after `Choose a task` and after `Finish task` in the Focus view, and to `Choose a task` after `Finish task` in the Plan panel. The timer and the sessions live in the `almanac` localStorage key.

## Sub-features

- `focus-start-pause` chooses `Send Christmas cards` on `christmas-week`, starts, and fast-forwards 6:18. The timer reads `18:42`. After `Pause` and 10:00 more it still reads `18:42`.
- `focus-reload` starts again, fast-forwards 2:00 and reloads. The timer reads `16:42` and runs.
- `focus-hidden` hides the page, fast-forwards 20:00 and shows it. The timer is idle at `25:00` and both totals read `25 min`. A reload changes neither the totals nor the stored sessions.
- `focus-reset` starts, fast-forwards 3:00 and resets. The timer reads `25:00` and the totals are unchanged.
- `focus-finish` starts, fast-forwards 12:40 and presses `Finish task`. Both totals read `37 min` and the map shows two sessions today. The task is ticked in the Plan view and the summary there reads `2 sessions today, 37 min`, also after a reload.
- `focus-plan-panel` adds a task, presses `Choose a task` in the Plan panel, chooses it in the Focus view, and presses `Start` in the panel. The panel showed the Focus view's timer and the same time today, and the timer runs.
- `focus-delete` deletes the chosen task while the timer runs. The timer goes idle with no task and no session is added.
- `focus-tick` starts, fast-forwards 10:00 and ticks the task in the Plan view. In the Focus view both totals read `10 min`, the timer is idle at `25:00` and the picker is empty. The same holds after `Pause`.
- `focus-tick-idle` chooses a task without `Start` and ticks it. Both totals read `0 min` and the picker is empty, also after an untick. An idle timer saved on a finished task shows an empty picker too.
- `focus-keyboard` uses only the keyboard and reads which control has focus after `Choose a task`, `Start` then `Reset`, and `Finish task` in both places.
- `focus-live` opens the Focus view on the deployed page and reads the timer and the totals. Then it adds three tasks in its fresh context, runs `focus-keyboard` on two of them, and ticks the third in the Plan view while its timer runs.

## How to get to it (user POV)

- Open `/`, press `Focus` in the view buttons, pick a task in the `Task` select, and press `Start`.
- In the Plan view, the Focus panel under the week shows the timer. With no task chosen, `Choose a task` opens the Focus view.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.
- The recipe opens one context per profile with `ctx.open({ scenario: "christmas-week", saved })`, with one task `Send Christmas cards` on Mon 21 December. The scenario's mocked clock drives the timer with `page.clock.fastForward`.

- **Local.** Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature focus`. Each profile runs the sub-features in order in one page. The tick cases and the keyboard flow then run in contexts of their own. PASS lines start `start`, `pause`, `reload`, `hidden`, `completion reload`, `reset`, `finish`, `finish in plan`, `finish reload`, `plan`, `delete`, `tick running`, `tick paused`, `tick idle`, `untick idle`, `saved idle timer` and `keyboard`. The `observed` lines list the timer text, the Plan panel's summary, the Focus view's totals and today's blocks, the focus buttons, the stored timer and the stored sessions, plus the `picker` value in the tick cases, and `focused` in the keyboard flow.
- **Live.** Run `drive.mjs --pr <label> --feature focus --url <url>`. It uses the real clock. PASS lines start `live`, `keyboard` and `live tick`. It writes only to its own fresh context, which closes with the browser.
- **Proof.** `artifacts/verify/<label>/focus-<profile>.png` shows the Plan view with the panel's timer at `24:00`. The files ending in `-finished` show the Focus view just after `Finish task`. Those ending in `-ticked` show the Focus view after a tick in the Plan view, and those ending in `-keyboard` show the Plan view with focus on `Choose a task`. `transcript-focus.md` ends with `RESULT PASS`.

## Gotchas

- The keyboard flow presses Tab and Enter and never clicks. It picks the option with `selectOption`, because the native list of a select differs per platform.
- Hiding the page is emulated by redefining `document.visibilityState` and `document.hidden` and dispatching `visibilitychange`. The page rereads the clock on that event.
- The persistent-profile restart with a recorded session is in `tests/e2e/focus.spec.ts`, with the profile under `testInfo.outputPath`, not in this drive.
