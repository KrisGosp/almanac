# Focus

The Focus view runs a 25-minute timer for one task. You choose an unfinished task of the week, then `Start`, `Pause`, `Reset` or `Finish task`. The timer reads the remaining time as `mm:ss`, rounded up to the second, over a progress bar. The summary reads `No sessions today`, `1 session today, 25 min` or `2 sessions today, 50 min`. A timer that reaches 25 minutes records a 25-minute session and goes idle on the same task. `Finish task` records the whole elapsed minutes if at least 1 and ticks the task. The Plan view's Focus panel shows the same timer and summary, with `Start` or `Pause` and `Finish task`, or `Choose a task`, which opens the Focus view. The timer and the sessions live in the `almanac` localStorage key.

## Sub-features

- `focus-start-pause` chooses `Send Christmas cards` on `christmas-week`, starts, and fast-forwards 6:18. The timer reads `18:42`. After `Pause` and 10:00 more it still reads `18:42`.
- `focus-reload` starts again, fast-forwards 2:00 and reloads. The timer reads `16:42` and runs.
- `focus-hidden` hides the page, fast-forwards 20:00 and shows it. The timer is idle at `25:00` and the summary reads `1 session today, 25 min`. A reload changes neither the summary nor the stored sessions.
- `focus-reset` starts, fast-forwards 3:00 and resets. The timer reads `25:00` and the summary is unchanged.
- `focus-finish` starts, fast-forwards 12:40 and presses `Finish task`. The task is ticked in the Plan view and the summary reads `2 sessions today, 37 min`, also after a reload.
- `focus-plan-panel` adds a task, presses `Choose a task` in the Plan panel, chooses it in the Focus view, and presses `Start` in the panel. The panel showed the Focus view's timer and summary, and the timer runs.
- `focus-delete` deletes the chosen task while the timer runs. The timer goes idle with no task and no session is added.
- `focus-live` opens the Focus view on the deployed page and reads the timer and the summary. It writes nothing.

## How to get to it (user POV)

- Open `/`, press `Focus` in the view buttons, pick a task in the `Task` select, and press `Start`.
- In the Plan view, the Focus panel under the week shows the timer. With no task chosen, `Choose a task` opens the Focus view.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.
- The recipe opens one context per profile with `ctx.open({ scenario: "christmas-week", saved })`, with one task `Send Christmas cards` on Mon 21 December. The scenario's mocked clock drives the timer with `page.clock.fastForward`.

- **Local.** Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature focus`. Each profile runs the sub-features in order in one page. PASS lines start `start`, `pause`, `reload`, `hidden`, `completion reload`, `reset`, `finish`, `finish reload`, `plan` and `delete`. The `observed` lines list the timer text, the summary, the focus buttons, the stored timer and the stored sessions.
- **Live.** Run `drive.mjs --pr <label> --feature focus --url <url>`. It reads the Focus view with the real clock and writes nothing.
- **Proof.** `artifacts/verify/<label>/focus-<profile>.png` shows the Plan view with the panel's timer at `24:00`. `transcript-focus.md` ends with `RESULT PASS`.

## Gotchas

- Hiding the page is emulated by redefining `document.visibilityState` and `document.hidden` and dispatching `visibilitychange`. The page rereads the clock on that event.
- The persistent-profile restart with a recorded session is in `tests/e2e/focus.spec.ts`, with the profile under `testInfo.outputPath`, not in this drive.
