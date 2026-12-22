# Retry

A failed or timed-out forecast, holiday or quote request is tried again by itself, 30 s after the first failure, 2 min after the second, and 10 min after every later one. When a try succeeds, the data appears and the `Forecast unavailable` line goes, without a reload. The page also tries at once when the browser comes online and when the tab becomes visible. A hidden tab asks for nothing. A failed forecast of a past day is not tried again, also when the computer slept past midnight. At midnight in Sofia the page asks for a new forecast, and until the answer comes the columns keep the forecasts they have.

## Sub-features

- `retry-steps` answers 503 three times, then with the data, for each API in turn. There is no request 1 s before a step ends, and one after 30 s, 2 min and 10 min. Then the data shows, and 30 more minutes and an `online` event add no request.
- `retry-online` starts one more request per API at once on an `online` event, and none while the tab is hidden.
- `retry-hidden` makes no request in 15 min while the tab is hidden, and one per API when it shows.
- `retry-overnight` crosses midnight with the `overnight` scenario. The 7 columns from `Today Tue 22` all show the new forecast, from 2 forecast requests.
- `retry-overnight-hidden` crosses midnight in a hidden tab. There is 1 forecast request until the tab shows, then 2.
- `retry-midnight-failed` fails the first request after midnight. The six known forecasts stay, `Mon 28` has none, one `Forecast unavailable` line shows and the header reads `Sofia`. 30 s later all 7 columns have a forecast and the line is gone.
- `retry-past-day` fails the forecast just before midnight. After the new day's forecast arrives, 11 min, an `online` event and a hidden tab that shows again add no request.
- `retry-views` fails the holidays. The Habits view asks for none in 15 min, and the Plan view asks once when it opens again.
- `retry-live` keeps the deployed page open for 45 s. Each API gets one request, Nager.Date one per year of the week, and all of them succeed.

## How to get to it (user POV)

- Open `/` while an API is down, and leave the page open until the API is back.
- Lose the network connection and get it back, or switch to another tab and return.
- Leave the page open across Sofia midnight, with the tab visible or hidden.
- Click `Habits` and back to `Plan` after the holidays or the quote failed.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.

- **Local.** Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature retry`. Each profile runs the sub-features in order. Each `observed` line has the number of requests per API so far, for example `"requests":{"forecast":2,"holidays":1,"quote":1}`, with the header, the status line, the day headings, the forecast lines, the holidays and the quote. PASS lines start `forecast`, `holidays`, `quote`, `online`, `hidden`, `overnight`, `overnight hidden`, `midnight failure` and `past day`.
- **Live.** Run `drive.mjs --pr <label> --feature retry --url <url>`. Each profile waits 45 s. The `observed` line lists each API request with its status. PASS lines start `live`.
- **Proof.** `artifacts/verify/<label>/retry-<profile>-midnight-failed.png` shows six forecasts with the failure line, and `retry-<profile>-midnight-recovered.png` shows seven without it. `transcript-retry.md` ends with `RESULT PASS`.

## Gotchas

- The local pages pause the mocked clock, so time passes only when the drive moves it. A request must have its answer before the clock moves, or the 8 second timeout fires first. `answered` in `tests/support/requests.mjs` waits for that.
- Cross midnight with `fastForward`, not `runFor`. `runFor` also plays the 8 seconds after midnight, so the new request times out before its answer arrives.
- The forecast URL does not contain the day. Tell a past day's request from today's by the count and the time.
- Playwright cannot hide a tab. The drive overrides `document.visibilityState` and dispatches `visibilitychange`.
- A live run needs all three APIs to answer. A second request there can be a retry after an outage, so read the statuses in `observed` first.
