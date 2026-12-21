# Forecast

The header shows the current Sofia temperature and condition, and each of the 7 day columns shows its Open-Meteo forecast: an icon, the condition word, and the rounded minimum and maximum in °C, on the condition's fill. When the forecast fails or hangs, the columns still show, with one `Forecast unavailable` line above them and a bare `Sofia` in the header. The page asks Open-Meteo once per load, whichever view is open.

## Sub-features

- `forecast-columns` shows `Cloudy, -1° to 6°`, `Snow, -4° to 1°`, `Snow, -6° to 0°`, `Clear, -4° to 4°`, `Clear, -2° to 7°`, `Cloudy, 0° to 5°`, `Rain, 3° to 7°` in the `christmas-week` columns.
- `forecast-fills` paints cloudy `rgb(213, 222, 233)`, snow `rgb(237, 243, 250)` with a radial-gradient dot background, clear `rgb(249, 222, 155)` and rain `rgb(106, 123, 147)` with white text.
- `forecast-header` reads `Sofia, 1° and cloudy` for `christmas-week`, and `Sofia` while loading or after a failure.
- `forecast-fail` keeps 7 white columns with no condition and shows exactly one `Forecast unavailable` status line when the request fails.
- `forecast-hang` shows the 7 columns with no status line while the request is pending, then `Forecast unavailable` 8 seconds later.
- `forecast-live` shows 7 forecast lines and a `Sofia, <t>° and <condition>` header on the deployed page with the real API.

## How to get to it (user POV)

- Open `/`. The forecast loads by itself in the Plan view.
- Click `Habits` and back to `Plan`. The header keeps its weather and the page asks Open-Meteo for nothing new.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.

- **Forecast shown.** Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature forecast`. Each profile opens `/` with `christmas-week`. The first `observed` line shows `"header":"Sofia, 1° and cloudy"`, `"lines":["Cloudy, -1° to 6°",...,"Rain, 3° to 7°"]`, `"conditions":["cloudy","snow","snow","clear","clear","cloudy","rain"]`, `"whiteText":[6]` and `"iconsHidden":7`. The PASS lines start `christmas-week header reads`, `columns read`, `each fill matches its condition`, `snow columns have a radial-gradient dot background` and `only the rain column has white text`. The screenshot and ARIA snapshot come from this page.
- **Failure.** A second page opens with `{"openMeteo":"fail"}`. The `observed` line shows `"status":["Forecast unavailable"]`, `"header":"Sofia"`, `"columns":7` and `null` in every `lines` and `conditions` entry, with `PASS fail: ...` lines.
- **Hang.** A third page opens with `{"openMeteo":"hang"}`. The first `observed` line shows `"status":[]` and 7 columns. After `action: fast-forward the clock 9 seconds, past the 8 second timeout` it shows `"status":["Forecast unavailable"]`, then `PASS hang: ...` lines.
- **Live.** Run `drive.mjs --pr <label> --feature forecast --url <url>`. Each profile opens the URL with the real clock and API. It waits up to 20 s for the header to settle, logs one `observed` line, and checks `7 day columns`, `every column has a forecast line like Cloudy, -1° to 6°` (`^(Clear|Cloudy|Rain|Snow), -?\d+° to -?\d+°$`), `header weather reads Sofia, <t>° and <condition>` and `no Forecast unavailable line`. `npm run verify:live -- <url>` runs the same checks in Chromium and WebKit with its own screenshots.
- **Proof.** `artifacts/verify/<label>/forecast-<profile>.png` shows the week with the four fills. `transcript-forecast.md` ends with `RESULT PASS`, and every profile shows `"consoleErrors":[]`.

## Gotchas

- The `fail` and `hang` pages use the mocked clock. `fastForward` is what fires the 8 second timeout, so the real wait never happens.
- Never time anything on a scenario page, because `page.clock` fakes `performance.now`. The perf probe in `tests/e2e/perf.spec.ts` routes Open-Meteo to the fixture and uses no clock.
- A live run depends on Open-Meteo answering within 8 seconds. A `Forecast unavailable` line there is an outage, not a drive bug. Read `observed` before blaming the page.
- The server HTML has no columns and no forecast. Wait for the 7th column, then for the line, before reading values.
