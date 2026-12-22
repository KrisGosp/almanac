# PR3 report: Sofia forecast

The goal was this. The header shows the current Sofia temperature and condition. Each of the 7 day columns shows its Open-Meteo condition, min and max in °C, with the matching fill. If the forecast fails or hangs, the columns still show with one `Forecast unavailable` line. `npm run verify:live` exists for the deployed page. PR3 is open at https://github.com/KrisGosp/almanac/pull/3 and is not merged. 17 of PR3's 19 boxes in `docs/PLAN.md` are ticked. The two after-merge Live boxes are left open for the manager.

| Item | Value |
|------|-------|
| Branch | `pr3-forecast`, from `9efeb25` |
| PR | #3 |
| Head commit (verified) | `88b05c2` |
| Evidence files | `C:/Projects/todo-planner-pr3/artifacts/verify/pr3/` and `C:/Projects/todo-planner-pr3/artifacts/verify-live/` (git-ignored) |

Two commits sit on top of `88b05c2`. One ticks the boxes and the other adds this report. Neither changes code.

## What you get

- The header reads `Sofia, 1° and cloudy` once the forecast loads, and `Sofia` while it loads or after a failure.
- Each column shows an icon, then a line such as `Cloudy, -1° to 6°`, on the design's fill. Clear is yellow, cloudy is blue-grey, rain is slate with white text, and snow is pale blue with dots.
- A failed request or a request with no answer for 8 seconds shows one `Forecast unavailable` line above the columns. The columns show the whole time.
- The page makes one Open-Meteo request per load. Switching to Habits and back does not fetch again.
- `npm run verify:live -- <url>` checks a deployed page with the real clock and the real API.

## Evidence (measured by me at `88b05c2`, after the worker's own run)

| Box | Result |
|-----|--------|
| Unit: weather | `tests/weather.test.ts` loops codes 0 to 99 against a table the test writes out from PROJECT.md. It reads both fixtures and rejects a body with `daily.time` deleted. It also drops a day with code 4 and keeps the others |
| Unit: http | `tests/http.test.ts` returns `undefined` for a 500, invalid JSON, and a network error. With fake timers it is still pending at 7,999 ms and gives `undefined` at 8,000 ms. A 200 returns the body |
| Unit: `npm run verify` | `PERF_MAIN_BYTES=137920 npm run verify`: exit 0. Vitest 37/37. Playwright 56 passed, 8 skipped (the stub and perf tests run in fewer profiles, as in PR2) |
| Live: christmas-week | All 4 profiles observed `"header":"Sofia, 1° and cloudy"` and `"lines":["Cloudy, -1° to 6°","Snow, -4° to 1°","Snow, -6° to 0°","Clear, -4° to 4°","Clear, -2° to 7°","Cloudy, 0° to 5°","Rain, 3° to 7°"]`. Backgrounds were `rgb(213, 222, 233)`, `rgb(237, 243, 250)` ×2 with a radial-gradient, `rgb(249, 222, 155)` ×2, `rgb(213, 222, 233)`, and `rgb(106, 123, 147)`. Only column 7 (rain) had white text |
| Live: forecast `fail` | All 4 profiles observed `"header":"Sofia","status":["Forecast unavailable"],"columns":7`, no forecast lines, and 7 white backgrounds |
| Live: forecast `hang` | Before `fastForward("00:09")`: `"status":[],"columns":7`. After it: `"status":["Forecast unavailable"]`, header `Sofia` |
| Live: week (regression) | `drive.mjs --feature week`: `RESULT PASS` in all 4 profiles |
| Console | `"consoleErrors":[]` in every profile of both drives. Both transcripts end `RESULT PASS` with 0 `FAIL` lines |
| Cleanup | `stopped pid 39924; port 3418 is free`. netstat shows nothing listening on 3417 or 3418 |
| Perf: script bytes | 139,136 gzipped over 6 scripts. `main` (`9efeb25`), measured first in the same worktree, had 137,920. Limit 162,920 |
| Perf: columns visible | `main` alone: 103, 68, 69, 75, 72 ms, median 72. Branch alone, two runs: medians 82 and 87 ms. Limit 1,000 ms. Every load made exactly 1 Open-Meteo request |

**`verify:live` against the local production build.** I launched with `verify-almanac`, then ran `npm run verify:live -- http://127.0.0.1:3418`. The page called the real Open-Meteo API. All 4 profiles observed `7` columns and `["Rain, -2° to 8°","Cloudy, 1° to 11°","Cloudy, 2° to 7°","Rain, 4° to 7°","Rain, 4° to 6°","Rain, 3° to 7°","Cloudy, 3° to 6°"]`. The header read `"Sofia, 1° and cloudy"` and the console errors were `[]`. The run ended `RESULT PASS` with exit 0. The worker also showed that the script fails when it should. A request URL changed to `daily=bogus` exited 1, with `[null x7]` lines, header `Sofia` and a 400 console error. A dead port exited 1 with `ERR_CONNECTION_REFUSED`. A missing URL prints the usage line and exits 1.

**The column numbers.** Inside `npm run verify` the column median reads 137 to 169 ms, because four profiles run in parallel. Run alone, as `main` was, the branch is 10 to 15 ms slower than `main`. That gap is within the noise between loads. The probe stops before the forecast arrives, so the gap is the 1,216 extra script bytes and hydration (inferred).

**Tests checked by breaking them.** The worker broke each guarded behavior, saw the test fail, and reverted. I reran only the last row myself.

| Break | Result |
|-------|--------|
| Map code 45 to rain | `code 45: expected 'rain' to be 'cloudy'` |
| Drop the `setTimeout` in `getJson` | `expected 'pending' to be undefined` |
| Clear the timer before the body read | The stalled-body test fails the same way |
| Map columns by index | The shifted-fixture test fails, `toHaveText` with 5 extra lines |
| Remove the white rain text | `rain text color rgb(27, 34, 53)`, expected true |
| Add a second Open-Meteo request | `Expected length: 1  Received length: 2` |
| Show `Forecast unavailable` while loading | Hang test, `toHaveCount` expected 0, received 1 |
| No ink colour on the `Today` tag (mine) | `new-year-week` test: `Expected "rgb(27, 34, 53)"`, `Received "rgb(255, 255, 255)"` |

## Choices

- **The data shapes are the plan's.** `Condition`, `DayForecast`, `Forecast`, `parseForecast`, `getJson` and `Remote<T>` match PLAN.md. I fixed them before the worker started, so the worker wrote no shapes of its own.
- **One request per load.** `useForecast` keeps a module-level promise. `App` calls the hook once and passes the result to `Header` and `PlanView`. The `christmas-week` test switches to Habits and back and still counts 1 request.
- **Columns match by date.** `PlanView` builds a `Map` keyed by `SofiaDate`. A test loads the 26 December fixture on the 21 December clock. Only Sat 26 and Sun 27 get a forecast, and the other five stay white.
- **An unmapped day is dropped, and an unmapped current code rejects the whole forecast.** The first follows the Behavior rules. The second follows the plan's `Forecast` type. MANAGER.md logs it as an issue, which the hand-out put out of scope.
- **The `Today` tag sets its own ink colour.** I found this in the `verify:live` screenshot, not in a test. Today's real Sofia forecast is rain, and the tag inherited the rain column's white text, so it read white on yellow. The worker said it had fixed this, but the commit did not have the change. I added a failing assertion to the `new-year-week` test, whose fixture has rain on today, and then fixed the CSS in `88b05c2`.
- **Fixtures.** `2026-12-21.json` is a real Open-Meteo response captured on 2026-12-21. Only its values were changed, to the plan's codes `3, 71, 73, 0, 1, 2, 61` and to temperatures that test rounding, such as `-0.4` giving `0°`. `2026-12-26.json` uses the same shape for 26 December to 1 January.
- **Old specs now stub Open-Meteo.** The scenarios name a fixture, and `perf.spec.ts` routes the API without `page.clock`. Without the stub, each spec would call the real API or fail on an unconfigured request. `stub-apis.spec.ts` now waits for `Forecast unavailable` and then filters by its probe URL, because the app's own failed request raced it.
- **`verify:live` checks all four profiles.** The box asks for Chromium and WebKit with a desktop and a phone screenshot per engine. Running every check in each of the four profiles costs a few seconds. Its checks are a list that PR4 and PR8 can extend.

## Throughput checkpoint

| Item | Outcome |
|------|---------|
| Blocking first steps | Baseline perf on `main` in the new worktree, then the domain parser and `getJson`, each with its unit tests |
| Independent workstreams | n/a. The UI, the specs, the drive and `verify:live` all read the same page text and fixtures |
| Shared mutable state | `.next/` and ports 3417 and 3418. `npm run verify` and Launch always ran one after the other |
| Smallest safe decomposition | One worker (`sonnet`, effort `high`, one step above the `feature` line, because of the clock and abort timing in two engines) with a fixed design. Then I reviewed the diff and reran every box |

## Principles that shaped this

- **Foundational Thinking.** I settled the types and the one-request rule before any code. Because of that, `App` owns the forecast and the view switch cannot refetch.
- **Boundary Discipline.** `parseForecast` is the only place that inspects the Open-Meteo JSON, and `getJson` is the only place that catches errors. The components trust `Forecast` and branch only on `Remote.status`.
- **Model the Domain.** The WMO mapping is one table of ranges, and the fills are a CSS rule per `data-condition` value. The `Remote` union replaces loading and error booleans.
- **Test Behavior, Not Implementation.** The weather test writes its expected codes out from PROJECT.md and does not reuse the implementation's table. The e2e specs read computed colours and visible text.
- **Prove It Works.** I reran `npm run verify`, both drives and `verify:live` at the final head, and looked at the screenshots. The screenshot caught the `Today` tag bug, which every check had passed.
- **Laziness Protocol.** I added no state library, no fetch wrapper beyond `getJson`, and no icon package. The four icons are inline SVG paths.

## Look at when done

- On a rain column, the ink outline that marks today has low contrast against the slate fill. It shows, but it is faint. See `artifacts/verify-live/webkit-desktop.png`.
- The rain fill `#6A7B93` with white text follows the design. Its contrast is about 4.3 to 1, just under WCAG AA for small text (inferred from the hex values, not measured).
- The phone layout keeps PR2's two columns per row, with the forecast under each date.

## Not done here

- The two after-merge Live boxes need the production URL. After merge, run `gh api repos/KrisGosp/almanac/commits/<merge sha>/status` and then `npm run verify:live -- <live url>`.
- `/deslop` from `cursor-team-kit` was skipped because that plugin is not installed in this session. I checked the diff for comments by hand and removed the one that was added.
- No merge, no push to `main`, no Vercel.

## Needs the user

Nothing blocks PR3. The after-merge boxes still need the Vercel production URL. To get it, connect Vercel at vercel.com/new, import KrisGosp/almanac, and pick framework Next.js.
