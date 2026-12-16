# Week

The Plan view shows 7 day columns, today and the next 6 days by Sofia time. Each column shows its weekday and date. Today's column is outlined and also carries a `Today` label. The `h1` reads `Week of <date> <month>` for today, and the view buttons `Plan`, `Habits` and `Focus` switch views by mouse and by keyboard.

## Sub-features

- `week-columns` shows 7 columns in the list `This week`, headed `Today Mon 21`, `Tue 22` to `Sun 27` for the `christmas-week` clock.
- `week-today` gives only today's column `aria-current="date"` and the inset ink outline.
- `week-title` shows the `h1` `Week of 21 December` and the subtitle `Monday 21 December.`.
- `week-rollover` moves the columns to the next day at Sofia midnight with no reload.
- `week-views` switches between `Plan`, `Habits` and `Focus`, with `aria-pressed="true"` on the current button only.
- `week-live` shows 7 columns on the deployed page, the first headed `Today` and today's Sofia weekday and date.

## How to get to it (user POV)

- Open `/`. The Plan view shows first.
- Click `Habits`, `Focus` or `Plan` in the header, or Tab to one and press Enter.
- Leave the page open across Sofia midnight.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.

- **Columns and Today.** Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature week`. Each profile opens `/` with the `christmas-week` scenario. The transcript's first `observed` line shows `"headings":["Today Mon 21","Tue 22","Wed 23","Thu 24","Fri 25","Sat 26","Sun 27"]`, `"current":[0]`, `"outlined":[0]` and `"h1":["Week of 21 December"]`, then `PASS christmas-week columns read ...`, `PASS christmas-week only the first column is aria-current and outlined`, `PASS christmas-week h1 reads Week of 21 December` and `PASS christmas-week subtitle reads Monday 21 December.`. The screenshot and ARIA snapshot come from this page.
- **Midnight.** A second page opens with `before-midnight` (23:59:30 in Sofia). The transcript logs the columns, then `action: fast-forward the clock 1 minute, past Sofia midnight`, then columns starting `"Today Tue 22"` with `"reloaded":false`, and `PASS before-midnight first column becomes Today Tue 22 with 7 columns and no reload`.
- **Views.** A third page opens with `christmas-week`. The transcript logs `action: mouse Habits`, `Focus`, `Plan`, then the same three by keyboard, each followed by `observed` with `h1` and `pressed`, and a `PASS <how> <button> shows h1 <h1> and only <button> pressed` line. In WebKit on macOS the keyboard key is `Alt+Tab` (see Gotchas).
- **Live.** Run `drive.mjs --pr <label> --feature week --url <url>`. Each profile opens the URL with the real clock and APIs. The drive computes today's Sofia weekday and date with its own `Intl` clock and logs it as `expectedFirst`, then `PASS 7 day columns` and `PASS first column reads Today <Wkd> <d> ...`.
- **Proof.** `artifacts/verify/<label>/week-<profile>.png` shows the week with the first column outlined and labelled `Today`. `transcript-week.md` ends with `RESULT PASS`, and every profile shows `"consoleErrors":[]`.

## Gotchas

- The server HTML has no columns and no `h1`, because the dates render only in the browser. Wait for the 7th column before reading anything.
- WebKit on macOS follows the system Keyboard navigation setting, which is off by default. Tab then reaches only text fields, and Option+Tab (`Alt+Tab`) reaches buttons, as in Safari. `tests/support/keyboard.mjs` picks the key.
- In WebKit, a click does not focus a button. Start a Tab walk from where focus is, not from the clicked button.
- `page.clock` fakes `performance.now`, so never time anything on a scenario page.
- Columns roll over on the next once-a-minute tick, so a live run within a minute of Sofia midnight can read the previous day.
