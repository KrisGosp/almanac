# Almanac plan, batch 2

Batch 2 fixes the known issues, moves the saved data to a new format, and adds a city choice, a month view, quick add, task times, repeating tasks, a session-end signal, export and import, and a background that follows the sun. Eleven PRs build it, PR9 to PR19. Each PR ends in a state that an agent proves in a real browser. Written on 2026-12-22 against `main` at 472199d.

`docs/PROJECT.md` holds the requirements. "Item 4" means item 4 of its section 2, Batch 2. "Row 4" means the row for item 4 of the table in its section 3.

## Needs the user

Nothing. No open question blocks a PR. [How the plan reads PROJECT.md](#how-the-plan-reads-projectmd) lists the small readings the plan chose.

## PRs at a glance

| PR | Change | Items | Rows closed | Depends on |
|----|--------|-------|-------------|------------|
| PR9 | Test and tool gaps | 9 | 9 | nothing |
| PR10 | Retry, midnight refetch, unknown weather code | 1, 2, 3 | 1, 2, 3 | PR9 |
| PR11 | Task, timer and keyboard fixes, rain colour, duplicate labels | 4, 5, 6, 7, 8 | 4, 5, 6, 8 | PR10 |
| PR12 | The `almanac.v2` data format | 18 | none, see [Coverage](#coverage) | PR11 |
| PR13 | City | 17 | 17 (all three) | PR12 |
| PR14 | Month view | 16 | 16 (both) | PR13 |
| PR15 | Task times and quick add | 10, 11 | 10, 11 | PR14 |
| PR16 | Repeating tasks | 12 | 12 (both) | PR15 |
| PR17 | Session-end signal | 13 | 13 | PR16 |
| PR18 | Export and import | 14 | 14, 18 | PR17 |
| PR19 | Background tints, then the closing checks | 15, 19, 20 | 15, 7+15+19, 20 | PR18 |

```
PR9 -> PR10 -> PR11 -> PR12 -> PR13 -> PR14 -> PR15 -> PR16 -> PR17 -> PR18 -> PR19
```

- **One PR at a time.** Each branches from `main` after the previous one merges and its after-merge boxes pass. The PRs share `App.tsx`, `TaskItem.tsx`, `stub-apis.mjs` and `verify-live.mjs`, so none of them runs beside another.
- **Why this order.** Fixes come first, then the format, then features. City comes before the month view and the background, which need the chosen city. The month view comes before quick add, because quick add accepts a date months away and only the month view can show that task. Row 13 runs a session in all four views, so PR17 needs the month view. Row 14 exports a repeat, a time, a city and the switch, so PR18 follows all of them. PR19 is last because its contrast row covers every new control in every tint.
- **Review.** The operator delegates merge review to the manager. No PR waits for the operator.
- **A failing after-merge box** opens a fix PR before the next PR is handed out.

## Coverage

Each item belongs to the PR in the table above. Each row of section 3 is a box in exactly one PR, marked **Row n**. Three cases need a note.

- **Row 18** includes "and importing", so it can only pass in full in PR18. PR12 is the PR that could lose data, so its own boxes run everything in row 18 except the import, before it merges.
- **Row 7, 15, 19** needs every tint and every new control, so it is a box in PR19. PR11 changes the rain fill and has its own contrast check. Every feature PR runs `look.spec.ts` with its own new controls.
- **Item 19** applies to every PR through its **Look** box. PR19 closes it.

## Facts found by running things

Probed on 2026-12-22 from this machine.

- **Script size.** `main` loads 142,898 gzipped script bytes. The limit is 190,000, so the eleven PRs share 47,102 bytes. The per-PR limit of 25,000 would allow far more than that. Watch the total.
- **City search.** `Tokyo` returns 10 results by default, 4 of them populated places, plus peaks, parks and a heliport. `Mumbai` and `Pristina` return the right city first. `zzzzqqq` returns no `results` field. The API sends `access-control-allow-origin: *`.
- **Holidays.** India answers 204 with no body, and Kosovo (`XK`) answers 404. Both send CORS headers. `response.json()` throws on the 204, so today's `getJson` would report it as a failure and PR10's retry would repeat it. PR13 changes that.
- **A 404 logs a console error** in Chromium and WebKit, and the page cannot stop it. The stub must mark a configured 404 as deliberate, and no live drive may choose Kosovo.
- **Failing hosts.** For a host that does not resolve, both engines put the URL in `message.location().url`. Row 9 (e) is testable.
- **Sun times.** `daily=sunrise,sunset` returns local times such as `2026-12-22T07:54` for Sofia. Svalbard in December returns `T00:00` for both, so they are 0 minutes apart. McMurdo returns sunrise `2026-12-23T00:00` and sunset `2026-12-24T00:00`, so they are 24 hours apart. Compare the full date and time, not only the clock part.
- **Contrast.** White on `#62738A` is 4.84:1 (the old fill is 4.31:1). The lowest pair on a tint is `--sub` on night, at 5.12:1. Ink on night is 8.59:1. The text colours need no change.
- **Quick add.** A throwaway parser with the rules in [Quick add](#quick-add) gives all seven expected results of row 10 and the column example.
- **One tab.** `navigator.locks` exists in all four profiles on `http://127.0.0.1`. When two pages ask for the same lock with `ifAvailable`, exactly one gets it.
- **Notifications.** `Notification` is undefined in the iPhone 14 profile and works in the other three. Chrome on real Android phones throws from the constructor. That part is known behaviour, not probed here. The tests stub both cases.
- **Date input.** One arrow key in `<input type="date">` changes the value at once, and WebKit goes below `min`. So a move needs a button press, and the domain must reject a day before today.
- **Files.** A Blob download and a file input created on click both work in all four profiles, with Playwright's `download` and `filechooser` events.

## Design

Layers, lint rules, fixtures and the verify skill stay as they are. `docs/mvp/PLAN.md` describes the current behaviour. Where this plan says something else, this plan wins.

### Saved data

PR12 adds the whole shape. No later PR changes it.

```ts
// src/domain/dates.ts
export type Day = string & { readonly brand: "Day" }; // "YYYY-MM-DD", a day that exists. Renamed from SofiaDate.
export type Time = string & { readonly brand: "Time" }; // "HH:MM", "00:00" to "23:59"
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7; // Monday is 1

// src/domain/data.ts
export type Task = { id: TaskId; title: string; day: Day; time: Time | null; done: boolean };
export type Pattern =
	| { kind: "daily" }
	| { kind: "weekdays" }
	| { kind: "weekly"; days: readonly [Weekday, ...Weekday[]] };
export type Repeat = {
	id: RepeatId;
	title: string;
	time: Time | null;
	firstDay: Day;
	pattern: Pattern;
	doneDays: readonly Day[];
	skippedDays: readonly Day[];
};
export type TaskRef = { kind: "task"; id: TaskId } | { kind: "repeat"; id: RepeatId; day: Day };
export type Timer =
	| { kind: "idle"; task: TaskRef | null }
	| { kind: "running"; task: TaskRef; startedAtMs: number; bankedMs: number }
	| { kind: "paused"; task: TaskRef; bankedMs: number };
export type Session = { task: TaskRef; endedAtMs: number; minutes: number };
export type City = {
	name: string;
	region: string | null;
	country: string;
	countryCode: string;
	latitude: number;
	longitude: number;
	timeZone: string;
};
export type Settings = { sessionSignal: boolean };
export type AlmanacData = {
	version: 2;
	tasks: readonly Task[];
	repeats: readonly Repeat[];
	habits: readonly Habit[];
	timer: Timer;
	sessions: readonly Session[];
	city: City;
	settings: Settings;
};
```

Rules for reading and writing:

1. The key is `almanac.v2`. The page never writes to `almanac`.
2. On load, if `almanac.v2` is absent, the page writes it once. The value is the migrated MVP data if `almanac` holds valid MVP data, otherwise empty data. It writes even when there is nothing to copy, so a later change in an old tab never appears in the new version.
3. The migration is a pure function with no clock and no random ids. Two tabs that load at the same time write the same text.
4. The migration sets `time: null`, `repeats: []`, city Sofia and `sessionSignal: true`. A `taskId` becomes `{ kind: "task", id }`.
5. Until rule 2's write succeeds, the page reads the migrated data from memory. A failed write never shows an empty page.
6. Unreadable text under `almanac.v2` is copied to `almanac.v2.backup.<epoch ms>` before the first write that replaces it. Unreadable text under `almanac` stays where it is.
7. The parser rejects everything that could crash the page: a day that does not exist, a time out of range, a time zone that `Intl` rejects, coordinates out of range, an epoch time that `Date` cannot hold, an empty `weekly` list. An imported file goes through the same parser.
8. A timer whose `TaskRef` does not resolve reads as idle with no task, as today. From PR12 on, a `repeat` reference that the code cannot show yet follows the same rule. So a tab left open on the PR12 deploy keeps every field it does not use.

"Today" is `dayIn(nowMs, data.city.timeZone)`. Domain functions take `nowMs` and read the city from `data`, so no caller can pass the wrong day.

### Requests

PR10 replaces the three module-level promises with one keyed store in `src/ui/remote.ts`. A key is one request: `forecast` with city and day, `holidays` with country and year, `quotes`. Components with the same key share it.

- After a failure the next try comes after 30 s, then 2 min, then 10 min, then every 10 min. Every failed try counts as a step, also one started by `online` or by the tab.
- While the tab is hidden, nothing is tried. When the tab becomes visible, every failed key is tried at once. `online` does the same if the tab is visible.
- A key with a request in flight starts no second one. A key that succeeded is never requested again.
- The forecast key contains today, so a new day makes a new request. The columns keep the forecasts they have, by date, until the answer arrives. If the new request fails, those forecasts stay and `Forecast unavailable` shows.
- A new city makes new keys. The old city's values never show under the new name.

### What a day shows

PR14 adds `tasksOn(data, day, today)` in `src/domain/tasks.ts`. The Plan columns and the opened month day both use it with the same row component, so PR15 and PR16 appear in both views at once. Each entry has a `TaskRef`, a title, a time, `done`, `carried` and, from PR16, its `Repeat`.

Order from PR15 on: timed entries by time, then carried-over tasks, then the rest. Equal times, and the rest, keep the order they were added in, with tasks before repeats.

### Quick add

`src/domain/quickAdd.ts` reads words from the end of the text. It takes at most one day and one time, in either order, and stops at the first word that is neither. It removes `at` only directly before a time.

- A day is `today`, `tomorrow`, a weekday, or a number and a month, with 3-letter or full names. It means the next such day, today included. `29 feb` means the next year that has one.
- A time is `7am`, `7:30pm` or `19:00`. `12am` is 00:00 and `12pm` is 12:00. `13pm`, `24:00`, `7 am` and a bare `7` are not times, so they stay in the title.
- If no title is left, the whole text is the title, on today, with no time.
- The line under the field reads `Wednesday 23 December, 07:00` or `Tuesday 22 December, no time`. It adds the year when that is not the current year. An empty field shows no line.
- The add field of a day uses the same function with days switched off.

### Repeats

`src/domain/repeats.ts` holds the rules. A repeat occurs on a day when that day is in `doneDays`, or when it is not in `skippedDays` and either is `firstDay` or comes later and fits the pattern.

| Action, on the repeat shown on day D | Result |
|--------------------------------------|--------|
| Set Repeat on a task | The task becomes a repeat with `firstDay` D, or today if it was carried over. A ticked task starts with its day in `doneDays`. |
| Change the pattern | Only `pattern` changes. `firstDay`, ticks and skips stay. |
| Tick, untick | Adds D to `doneDays` or removes it. |
| Skip this day | D goes into `skippedDays` and leaves `doneDays`. |
| Move to day E | D is skipped, and a normal task with the same title, time and tick appears on E. |
| Turn Repeat off | A normal task with the same tick stays on D. Each ticked day before today becomes a finished normal task on its day. The repeat is gone. |
| Delete repeat | Each ticked day before today becomes a finished normal task on its day. The repeat is gone. |

A timer on the affected task follows it: from a task to its repeat, from a repeat to the task it became. If the thing it pointed to is gone, the timer reads as idle with no task.

### Page text

| Where | Exact text |
|-------|------------|
| View buttons | `Plan`, `Habits`, `Focus`, `Month` |
| Header with an unknown current code | `Sofia, 5°` |
| City | `Change city` button in the header, field `City`, button `Search`. A result reads `Tokyo, Tokyo, Japan` (name, region, country), without the region when there is none |
| City messages | `No city found`, `City search unavailable`, `No holiday data for India` |
| Month | `h1` `December 2026`, buttons `Previous month`, `Today`, `Next month` |
| Month day | A button whose accessible name holds the date, the holidays, the number of tasks and the forecast, at every width |
| Opened day | A section with an `h2` such as `Thursday 24 December`, and a `Close` button |
| Move in the opened day | A date input `Move to date` and a `Move` button |
| Quick add | Field `Quick add`, placeholder `Run tomorrow 7am` |
| Repeat | Select `Repeat` with `Does not repeat`, `Daily`, `Weekdays`, `Weekly`, then 7 toggle buttons `Mon` to `Sun` for `Weekly` |
| One repeat | `Skip this day` and `Delete repeat` in place of `Delete` |
| Session signal | Switch `Sound and notification when a session ends` in the Focus view. Notification title `Session finished`, with the task's title as its body |
| Data | `Export` and `Import` in a footer under every view |
| Import | `This file holds 2 tasks, 1 repeat, 1 habit and 1 session. Replace everything?` with `Replace` and `Cancel`, then `Data replaced.` with `Undo`. Error: `This file is not an Almanac export.` |

## How the plan reads PROJECT.md

### The late wording changes named in MANAGER.md

| Change | Testable as written? | Where |
|--------|----------------------|-------|
| Item 12, pattern changes | Yes, with one reading. "Changing the pattern keeps ticked days" does not say what happens to the first day. The plan keeps it. If the repeat no longer falls on the day you are looking at, it leaves that day, and keyboard focus goes to that day's add field. | PR16 |
| Item 13, one tab only | Yes. Two pages of one context, with the counts of both stubs added up. | PR17 |
| Item 16, phone marks | "May show marks" is optional, so it is not a check by itself. The plan fixes it: below 640 px a day shows its number, a mark for a holiday and a task count. The test reads the accessible name, which is complete at every width. | PR14 |
| Row 9 | Yes. (b) says the count "uses the mocked clock", but a mocked clock fakes `performance.now`. So the request count becomes its own test with the mocked clock, and the timing test keeps the real clock. | PR9 |
| Row 10 | Yes. The seven texts and the column text ran through a throwaway parser with the expected results. | PR15 |
| Row 13 | Yes. "Permission refused" and "no working `Notification`" are different stubs. iPhone 14 has no `Notification`, and Pixel 7 has one whose constructor throws. | PR17 |
| Row 14 | Yes. "Exactly A" means that the parsed `almanac.v2` equals the parsed file. "Byte for byte" for Undo means the stored text. A's timer is paused, so no session completes during the check. | PR18 |
| Row 17 | Yes. "The header reads `Tokyo`" means that it starts with `Tokyo`, since the weather follows it. "Asked once" means one request per country and year. In the week of 22 December 2026 that is one request. | PR13 |
| Row 18 | Yes, but only after import exists. See [Coverage](#coverage). | PR12, PR18 |

### Other readings

- **Item 1.** A try started by `online` or by a visible tab counts as a step of the schedule.
- **Item 6.** "The day it is already on" is the column that shows the task. Dropping a carried-over task on today writes nothing, and it stays carried over.
- **Item 11.** A carried-over task keeps its saved time and does not show it. The time shows again when the task gets a new day.
- **Item 12.** A past day in the month view shows no Repeat control, because nothing new can start in the past.
- **Item 13.** The permission is requested on a Start while it is still undecided, at most once per page load. A session signals only if this page saw the timer run before it ended. That covers a closed page, a reload and an imported file with one rule.
- **Item 14.** Undo restores the old data exactly. Changes made between Replace and Undo are lost with the import, as "restores the old data exactly" says.
- **Item 15.** The fallback times also apply while the first forecast loads. After midnight only the new day's sun times count. A dusk that would run past midnight ends there.
- **Item 16.** The forecast shows on each of the next 7 days that the visible grid contains. In December 2026 that is all 7.
- **Item 17.** The search runs when you press Enter or `Search`, not on each letter.

## Boxes every PR has

Each PR repeats these boxes by name, except that PR9 has no **Look** box because it changes nothing on the page. A box passes only with its result quoted in the PR body and its evidence path under `artifacts/`.

- **Verify.** `npm run verify` exits 0: lint, types, unit tests, build, and Playwright in Desktop Chrome, Pixel 7, Desktop Safari and iPhone 14. An MVP test changes only where the PR names the behaviour, colour or key that changed.
- **Look.** `npx playwright test tests/e2e/look.spec.ts` passes in all four profiles with the PR's new controls on screen and long content in them. It checks 390 px, focus rings and reduced motion.
- **Size.** On `main`, run `npx playwright test tests/e2e/perf.spec.ts --project="Desktop Chrome" -g "byte budget"` and note the total M. On the branch, run the same command with `PERF_MAIN_BYTES=<M>` in front. Expect exit 0 and a printed total of at most 190,000 and at most M + 25,000. Save the output to `artifacts/<pr>-size.log`.
- **Live.** Follow `.claude/skills/verify-almanac/SKILL.md`: Launch, Doctor, then `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <pr> --feature <name>`, then Cleanup. Expect `RESULT PASS` and exit 0 in four profiles, with desktop and phone screenshots. The drive runs the flows that the PR's boxes describe.
- **After merge.** Three steps, in order.
	1. `gh api repos/KrisGosp/almanac/commits/<merge sha>/status --jq .state` prints `success`. `pending` means wait.
	2. `npm run verify:live -- https://almanac-tan.vercel.app` ends with `RESULT PASS`. Save the output to `artifacts/<pr>-live.log`.
	3. Each named drive with `--pr <pr>-live --url https://almanac-tan.vercel.app` ends with `RESULT PASS`.

Live drives run in a fresh browser context, so they never touch the user's data. A live check that fails only because a public API failed, with the right failure state on the page, is run again.

Every PR also updates `features/<name>.md` and the README where they describe what changed. The PR body lists each file outside its file list with a reason.

## PR9: test and tool gaps

**Goal.** The tests and the verify skill catch what they missed in the MVP. The page does not change.

**Depends on.** Nothing.

**Files**

- `tests/architecture.test.ts`, `tests/e2e/quote.spec.ts`, `tests/e2e/holidays.spec.ts`, `tests/e2e/perf.spec.ts`
- `tests/support/stub-apis.mjs`, `tests/support/stub-apis.d.mts`
- `.claude/skills/verify-almanac/`: `SKILL.md`, `scripts/drive.mjs`, `scripts/drives/page.mjs`, `scripts/drives/tasks.mjs`, `scripts/drives/holidays.mjs`, `features/page.md`, `features/tasks.md`, `features/holidays.md`
- `scripts/verify-live.mjs`, `README.md`

**Change**

- [x] `quote.spec.ts` checks that the first font family of `.habits-quote` is Instrument Sans.
- [x] The test and the drive for failing holidays use `new-year-week`, which has two years. The holiday-request count leaves the timing test and becomes a test with the mocked clock.
- [x] The architecture test has probes for `document`, `navigator` and `sessionStorage` in `domain`. Before it starts, it removes every `__probe_*` folder in `src/` and its layer folders.
- [x] `ctx.outDir` gives a drive its evidence folder. The `tasks` drive puts its persistent profile in a new folder there for each run and deletes nothing.
- [x] The `page` drive waits for the banner. Console errors in transcripts and in `verify:live` end with their URL.

**Out of scope.** Any file in `src/`. New stub features, which come with the PR that needs them.

**Boxes**

- [x] **Row 9 (a).** Set `font-family: serif` on `.habits-quote` in `habits.css` and run `npx playwright test tests/e2e/quote.spec.ts`. The new test fails. Put the file back, and it passes.
- [x] **Row 9 (b).** `npx playwright test tests/e2e/holidays.spec.ts tests/e2e/perf.spec.ts` passes. The failing-holidays test sees one request for 2026 and one for 2027, both answered with an error. The count test calls `stubApis` with a scenario clock.
- [x] **Row 9 (c).** `mkdir src/domain/__probe_1`, then `npm test` exits 0 and `ls src/domain` shows no `__probe_1`. The output lists probes for `document`, `navigator` and `sessionStorage`.
- [x] **Row 9 (d).** `grep -n rmSync .claude/skills/verify-almanac/scripts/drives/tasks.mjs` finds nothing. Two runs of the `tasks` drive in a row both pass.
- [x] **Row 9 (e).** In `src/ui/useForecast.ts` change the host to `api.open-meteo.invalid`. Run Launch with `--port 3419`, then the `page` drive with `--url http://127.0.0.1:3419`. The drive ends with `RESULT FAIL`, and its transcript has a console error with `https://api.open-meteo.invalid/` in it, in all four profiles. Run Cleanup and put the file back. `git status --short src` prints nothing. `grep -n networkidle .claude/skills/verify-almanac/scripts/drives/page.mjs` finds nothing.
- [x] **Verify.**
- [x] **Size.** The total equals M, because `src/` did not change.
- [x] **Live.** Drives `page`, `tasks`, `holidays`.
- [ ] **After merge.** Drives `page`, `tasks`. The page does not change, but two live drives do.

## PR10: retry, midnight and an unknown code

**Goal.** A failed request recovers without a reload, and a tab left open overnight shows 7 forecasts.

**Depends on.** PR9.

**Files**

- `src/domain/retry.ts` (the schedule), `src/domain/weather.ts`
- `src/platform/tab.ts` (visible and online events)
- `src/ui/remote.ts`, `src/ui/useForecast.ts`, `src/ui/useHolidays.ts`, `src/ui/useQuote.ts`, `src/ui/App.tsx`, `src/ui/Header.tsx`, `src/ui/plan/PlanView.tsx`
- `fixtures/open-meteo/2026-12-22.json`, `fixtures/open-meteo/unknown-now.json`, `fixtures/scenarios.json`
- `tests/support/stub-apis.mjs`, `tests/support/stub-apis.d.mts` (a list of answers per API, and numeric statuses)
- `tests/retry.test.ts`, `tests/weather.test.ts`, `tests/e2e/retry.spec.ts`, `tests/e2e/forecast.spec.ts`
- `.claude/skills/verify-almanac/`: `features/retry.md`, `scripts/drives/retry.mjs`, `features/forecast.md`, `scripts/drives/forecast.mjs`

**Change**

- [x] Add the keyed request store of [Requests](#requests) and move all three APIs to it. Delete the module-level promises.
- [x] Put today in the forecast's key.
- [x] `nowCondition` may be missing. The header then shows the city and the temperature.

**Out of scope.** Another city. Answers 204 and 404. Refreshing the current temperature during the day.

**State of `main` after merge.** Complete. No new control shows.

**Boxes**

- [x] **Row 1.** `npx playwright test tests/e2e/retry.spec.ts`. For each API, the stub answers 503 three times, then 200. After 30 s, 2 min and 10 min of mocked time there are 2, 3 and 4 requests. Then the data shows, and for the forecast the failure line is gone. With an `online` event, one more request starts at once. While the tab is hidden, 15 min pass with no request, and one starts when the tab shows. With four 503 answers, a fifth request comes 10 min after the fourth. After success, 30 more minutes and an `online` event add no request.
- [x] **Row 2.** The clock is at 23:59 and moves 2 min, and the second forecast answer is `2026-12-22.json`. There are 7 columns from `Today Tue 22`, each with a forecast, and exactly 2 forecast requests. With the tab hidden across midnight there is 1 request until the tab shows, then 2.
- [x] **Row 3.** With `unknown-now.json` (code 10, 5.0 °C) the header reads exactly `Sofia, 5°` and 7 forecasts show.
- [x] If the request after midnight fails, the six known forecasts stay and one `Forecast unavailable` line shows.
- [x] `npx vitest run tests/retry.test.ts` passes. The waits after failures 1 to 5 are 30 s, 2 min, 10 min, 10 min and 10 min.
- [x] **Verify.** The perf spec still finds at most one forecast request and one quote request per load.
- [x] **Look.**
- [x] **Size.**
- [x] **Live.** Drives `retry`, `forecast`, `holidays`, `quote`.
- [ ] **After merge.** Drives `retry`, `forecast`. With `--url`, `retry` keeps the page open for 45 s and expects one request per API and year that succeeded.

## PR11: task, timer and keyboard fixes

**Goal.** Ticking a task and the timer agree, keyboard focus is never lost, nothing is written without a change, and rain columns are readable.

**Depends on.** PR10.

**Files**

- `src/domain/focus.ts`, `src/domain/tasks.ts`, `src/domain/habits.ts`, `src/domain/holidays.ts`
- `src/ui/useAlmanac.ts`, `src/ui/App.tsx`, `src/ui/global.css`, `src/ui/plan/DayColumn.tsx`, `src/ui/plan/TaskItem.tsx`, `src/ui/plan/PlanView.tsx`
- `src/ui/focus/FocusView.tsx`, `src/ui/focus/FocusPanel.tsx`, `src/ui/focus/focusActions.ts`
- `fixtures/nager/duplicate-2026.json`, `scripts/verify-live.mjs` (it removes duplicate names from its expected labels)
- `tests/focus.test.ts`, `tests/tasks.test.ts`, `tests/habits.test.ts`, `tests/holidays.test.ts`, `tests/e2e/focus.spec.ts`, `tests/e2e/tasks.spec.ts`, `tests/e2e/holidays.spec.ts`, `tests/e2e/forecast.spec.ts`
- `.claude/skills/verify-almanac/`: drives and features `focus`, `tasks`, `holidays`, `forecast`

**Change**

- [x] A tick on the task of a running or paused timer calls `finish`. A tick on the task of an idle timer clears it. An idle timer saved by the MVP on a finished task reads as no task.
- [x] Focus moves as item 5 says.
- [x] Every domain action that changes nothing returns the same object. `change()` then writes nothing and makes no backup.
- [x] The rain fill is `#62738A`. Holiday names on one day are unique.

**Out of scope.** Today's outline on a rain column, which MANAGER.md logs. The other tints.

**State of `main` after merge.** Complete.

**Boxes**

- [x] **Row 4.** `npx playwright test tests/e2e/focus.spec.ts`. (a) Start, 10 min, tick in Plan: `1 session today, 10 min`, the timer is idle, the picker is empty. (b) The same after Pause. (c) Choose without Start, tick in Plan: `No sessions today`, the picker is empty, also after an untick.
- [x] **Row 5.** By keyboard only. After Start then Reset, focus is on `Start`. After `Finish task` in the Focus view, it is on the `Task` picker. After `Finish task` in the Plan panel, it is on `Choose a task`. After `Choose a task`, it is on the `Task` picker.
- [x] **Row 6.** With `Storage.prototype.setItem` counted, a task dropped on its own day gives 0 writes in both desktop profiles. The same holds for a carried-over task dropped on today. `npm test` has a case for every exported action in `tasks.ts`, `habits.ts` and `focus.ts` that expects `toBe(data)`.
- [x] **Row 8.** With `duplicate-2026.json`, one label shows on the day and no console error appears. With the change to `holidayNames` reverted, the test fails. The revert: skipped (light).
- [x] `forecast.spec.ts` reads the computed rain fill `rgb(98, 115, 138)` and white text, and computes a contrast of at least 4.5:1 from them.
- [x] **Verify.** Lint, types, unit tests, build and 5 of the 13 Playwright spec files pass. The other 8 files: skipped (light).
- [x] **Look.**
- [ ] **Size.** skipped (light)
- [x] **Live.** Drives `focus`, `tasks`, `holidays`, `forecast`. One click-through in Desktop Chrome. The drives: skipped (light).
- [ ] **After merge.** Drives `focus`, `tasks`, `holidays`, `forecast`.

## PR12: the almanac.v2 format

Check level: thorough

**Goal.** Everything the MVP saved is in a new key with every field batch 2 needs. The page looks and works the same.

**Depends on.** PR11.

**Files**

- `src/domain/data.ts` (version 2 and its parser), `src/domain/dataV1.ts` (the MVP parser and the migration), `src/domain/dates.ts`
- `src/platform/storage.ts`, `src/ui/useAlmanac.ts`
- For the renames `SofiaDate` to `Day` and `taskId` to `task`: the other files in `src/domain/`, `src/ui/focus/`, `src/ui/habits/` and `src/ui/plan/` that use them, `src/ui/useHolidays.ts`, `src/ui/useQuote.ts`
- `fixtures/scenarios.json` (`mvp-full` and `v2-full` presets), `tests/support/almanac.ts`, `tests/support/stub-apis.mjs`, `tests/support/stub-apis.d.mts` (a preset goes under the key of its version)
- `tests/data.test.ts`, `tests/migration.test.ts`, `tests/e2e/saved.spec.ts`, and the tests that read the saved key
- `.claude/skills/verify-almanac/`: `features/saved.md`, `scripts/drives/saved.mjs`, `scripts/drive.mjs` (`saved` also works with `--url`), `SKILL.md`, and the drives that read the key

**Change**

- [x] Add the types, the parser, the migration and the storage rules of [Saved data](#saved-data).
- [x] Existing presets stay in the MVP format, so the older tests also exercise the migration.

**Out of scope.** Any control for times, repeats, city or the switch. "Today" stays Sofia's until PR13. No code can set another city yet, so no user can see a mix.

**State of `main` after merge.** Complete, and nothing new shows. This PR holds the highest risk for saved data, so it has after-merge boxes although nothing visible changes.

**Boxes**

- [x] `npx vitest run tests/migration.test.ts tests/data.test.ts` passes.
	- `mvp-full` (tasks, a carried-over task, habits with ticks, sessions, a running timer) migrates to the expected object. Running it twice gives the same text, and the parser accepts the result.
	- `v2-full` uses every field and every variant. It survives stringify and parse unchanged.
	- The parser rejects each bad value named in rule 7.
- [x] Every domain action applied to `v2-full` leaves the fields it does not own deeply equal. An older batch 2 tab therefore drops nothing.
- [x] `npx playwright test tests/e2e/saved.spec.ts`: load with `mvp-full`. All tasks, habits, ticks, today's sessions and the running timer show. The text under `almanac` is the same string after the load, an add, a tick, a start and a reload.
- [x] Old tab. After the first load, a second page of the same context writes a new task under `almanac`, as an MVP tab would. The new version does not show it, also after a reload. The same holds when the first load found no saved data.
- [x] Two pages that open at the same time over `mvp-full` end with one `almanac.v2` text, equal to the migrated data.
- [x] `{not json` under `almanac.v2`: after an add, `almanac.v2.backup.<ms>` holds `{not json`. `{not json` under `almanac`: the page starts empty, and the old text stays.
- [x] If the first `setItem` throws, all of `mvp-full` still shows and there is no page error. Then let writes work and add a task: `almanac.v2` holds all of `mvp-full` plus that task.
- [x] `grep -rnE "SofiaDate|taskId" src` finds matches only in `src/domain/dataV1.ts`.
- [x] **Verify.**
- [x] **Look.** No new control. The presets pass as before.
- [x] **Size.**
- [x] **Live.** Drives `saved`, `tasks`, `habits`, `focus`, `quote`.
- [ ] **After merge.** Drives `saved`, `tasks`, `habits`, `focus`. With `--url`, `saved` puts MVP data in a fresh context on the live site, loads the page and checks that all of it shows and that the old text is unchanged.

## PR13: city

**Goal.** You choose any city, and the forecast, the holidays and today follow it.

**Depends on.** PR12.

**Files**

- `src/domain/city.ts` (parse and filter results), `src/domain/dates.ts` (`dayIn`), `src/domain/focus.ts`, `src/domain/holidays.ts`
- `src/platform/http.ts` (the result is `ok`, `empty` for 204 and 404, or `failed`)
- `src/ui/city/CityPicker.tsx`, `src/ui/city/city.css`, `src/ui/city/cityActions.ts`, `src/ui/useToday.ts`
- `src/ui/App.tsx`, `src/ui/Header.tsx`, `src/ui/remote.ts`, `src/ui/useForecast.ts`, `src/ui/useHolidays.ts`, `src/ui/useQuote.ts`, `src/ui/plan/PlanView.tsx`, `src/ui/habits/HabitsPanel.tsx`, `src/ui/habits/HabitsView.tsx`, `src/ui/focus/useTimer.ts`, `src/ui/focus/focusActions.ts`
- `fixtures/geocoding/` (`tokyo`, `mumbai`, `pristina`, `sofia`, `none`, `eight-results`), `fixtures/nager/JP-2026.json`, `fixtures/open-meteo/tokyo-2026-12-23.json`, `fixtures/scenarios.json`
- `tests/support/stub-apis.mjs`, `tests/support/stub-apis.d.mts` (a fourth host, answers by country and by time zone, a configured 404 is deliberate)
- `tests/city.test.ts`, `tests/dates.test.ts`, `tests/focus.test.ts`, `tests/http.test.ts`, `tests/e2e/city.spec.ts`, `tests/e2e/look.spec.ts`, `tests/e2e/perf.spec.ts`
- `scripts/verify-live.mjs`, `.claude/skills/verify-almanac/`: `features/city.md`, `scripts/drives/city.mjs`

**Change**

- [ ] `Change city` in the header opens a search in the page. Choosing a result saves it, closes the search and puts focus back on `Change city`. Only the answer to the last search shows.
- [ ] A result needs a `feature_code` that starts with `PPL`, a country, and a time zone that `Intl` accepts. At most 5 show.
- [ ] `sofiaDate` is gone. Every "today" comes from `dayIn` with the chosen city.
- [ ] A country with no holiday data shows one line and is not asked again.
- [ ] `verify:live` also searches for Tokyo, chooses it, and checks the header, 7 forecasts and the Japanese holidays of the week.

**Out of scope.** Search while typing, recent cities, more than one city, a guess from the device's location.

**State of `main` after merge.** Complete. Sofia stays the city until the user changes it.

**Boxes**

- [ ] **Row 17, choosing.** `npx playwright test tests/e2e/city.spec.ts`. At 22:00 in Sofia on 22 December, choose Tokyo. Today is Wed 23, and the header starts with `Tokyo`, also after a reload. Saved tasks and habit ticks keep their dates in `almanac.v2`. Choose Mumbai and wait 10 min: `No holiday data for India` shows, with one request for `2026/IN`. Search `zzzzqqq`: `No city found`.
- [ ] **Row 17, following.** With Tokyo, the forecast request has latitude 35.6895, longitude 139.69171 and `timezone=Asia/Tokyo`. The columns show the Tokyo fixture. The JP holiday shows and no Bulgarian one. The quote and the focus summary are those of 23 December. Choose Pristina: `No holiday data for Kosovo`, with one request for `2026/XK` after 10 min. Choose Sofia: its forecast and its three holidays are back.
- [ ] **Row 17, results.** With `eight-results`, at most 5 results show and the peak is not among them. With a failing search, `City search unavailable` shows and the header still names the old city.
- [ ] While the new city's forecast loads, no old temperature shows. If it fails, `Forecast unavailable` shows and PR10's retry runs.
- [ ] By keyboard: open the search, search, choose, and focus is on `Change city`.
- [ ] `grep -rn "sofiaDate\|Europe/Sofia" src` finds only the default city.
- [ ] **Verify.**
- [ ] **Look.** With the search open and 5 results with long names, in every view.
- [ ] **Size.**
- [ ] **Live.** Drives `city`, `week`, `forecast`, `holidays`, `quote`, `focus`.
- [ ] **After merge.** Drives `city`, `forecast`, `holidays`. With `--url`, `city` searches for the real Tokyo and never chooses Kosovo.

## PR14: month view

**Goal.** You see and plan a whole month, and it always agrees with the Plan view.

**Depends on.** PR13.

**Files**

- `src/domain/month.ts` (the grid), `src/domain/tasks.ts` (`tasksOn`, and moves to any day from today on)
- `src/ui/month/MonthView.tsx`, `src/ui/month/OpenedDay.tsx`, `src/ui/month/month.css`
- `src/ui/Header.tsx`, `src/ui/App.tsx`, `src/ui/useHolidays.ts`, `src/ui/useAlmanac.ts`, `src/ui/plan/PlanView.tsx`, `src/ui/plan/DayColumn.tsx`, `src/ui/plan/TaskItem.tsx`, `src/ui/plan/AddTask.tsx`
- `fixtures/nager/2025.json`, `fixtures/scenarios.json` (a `full-month` preset)
- `tests/month.test.ts`, `tests/tasks.test.ts`, `tests/e2e/month.spec.ts`, `tests/e2e/look.spec.ts`, `tests/e2e/week.spec.ts`
- `.claude/skills/verify-almanac/`: `features/month.md`, `scripts/drives/month.mjs`, `scripts/drives/week.mjs`

**Change**

- [ ] Add the view, its three buttons and the grid of whole weeks from Monday.
- [ ] Opening a day shows its section under the grid and moves focus to its heading. `Close` puts focus back on the day.
- [ ] The opened day uses the same rows and add field as a Plan column. It moves a task with `Move to date` and `Move`. The domain ignores a day before today.
- [ ] A past day shows finished tasks, which you can untick, move and delete, and has no add field.

**Out of scope.** Drag in the month, a week or year view, events that span days, titles that fit a phone-width cell.

**State of `main` after merge.** Complete.

**Boxes**

- [ ] **Row 16, grid and move.** `npx playwright test tests/e2e/month.spec.ts`. In December 2026 the first cell is Mon 30 Nov. Open 30 December, add a task, move it to 24. It shows on 24 in Month and in Plan. 24, 25 and 26 show their holidays.
- [ ] **Row 16, agreement.** Start with a carried-over task. It shows on today with `Carried over`. Tick one task and delete another in Month, and Plan shows the same. The `h1` reads `January 2027` after `Next month`, `December 2026` after `Previous month`, and `December 2026` after `Next month` and `Today`. An opened past day shows its finished task and no add field. Exactly 7 days show a forecast.
- [ ] A task added and ticked in Plan shows the same in Month.
- [ ] Unticking a finished task on a past day makes it carried over on today, in both views.
- [ ] `Move` with a date before today changes nothing and writes nothing.
- [ ] `npx vitest run tests/month.test.ts` passes: December 2026 runs from 30 Nov to 3 Jan, February 2027 has exactly 4 weeks, and every grid starts on a Monday.
- [ ] **Verify.** All MVP tests of the Plan view pass without an edit to what they expect.
- [ ] **Look.** With `full-month` and a day open. At 390 px nothing overflows and every day can be pressed.
- [ ] **Size.**
- [ ] **Live.** Drives `month`, `tasks`, `week`.
- [ ] **After merge.** Drives `month`, `tasks`, `week`. With `--url`, `month` adds a task, moves it to the next day, finds it in Plan and deletes it.

## PR15: task times and quick add

**Goal.** You type `run tomorrow 7am` and the task is in the right place.

**Depends on.** PR14, which shows a task that is months away.

**Files**

- `src/domain/quickAdd.ts`, `src/domain/tasks.ts`
- `src/ui/plan/QuickAdd.tsx`, `src/ui/plan/AddTask.tsx`, `src/ui/plan/TaskItem.tsx`, `src/ui/plan/PlanView.tsx`, `src/ui/useAlmanac.ts`, `src/ui/global.css`, `src/ui/month/OpenedDay.tsx`
- `fixtures/scenarios.json` (a clock on Tuesday 2026-12-22 at 09:00, and a preset with times)
- `tests/quickAdd.test.ts`, `tests/tasks.test.ts`, `tests/e2e/quick-add.spec.ts`, `tests/e2e/look.spec.ts`
- `.claude/skills/verify-almanac/`: `features/quick-add.md`, `scripts/drives/quick-add.mjs`

**Change**

- [ ] Add the parser and the field of [Quick add](#quick-add).
- [ ] Every add field reads a time at the end of the text.
- [ ] A task shows its time, and days use the order of [What a day shows](#what-a-day-shows).

**Out of scope.** Editing a title or a time, quick add of repeats, other languages, reminders.

**State of `main` after merge.** Complete.

**Boxes**

- [ ] **Row 10.** `npx playwright test tests/e2e/quick-add.spec.ts` types the seven texts of the row on Tue 22 December 2026. The line under the field, read before Enter, and the saved task both match this table.

	| Text | Title | Line |
	|------|-------|------|
	| `run tomorrow 7am` | `run` | `Wednesday 23 December, 07:00` |
	| `call mum 7pm fri` | `call mum` | `Friday 25 December, 19:00` |
	| `buy sun cream` | `buy sun cream` | `Tuesday 22 December, no time` |
	| `gifts 24 dec` | `gifts` | `Thursday 24 December, no time` |
	| `tomorrow` | `tomorrow` | `Tuesday 22 December, no time` |
	| `CALL BOB AT 7:30PM Thursday` | `CALL BOB` | `Thursday 24 December, 19:30` |
	| `pay 31 feb` | `pay 31 feb` | `Tuesday 22 December, no time` |

	`call tomorrow 7am` in the Thursday column's add field gives `call tomorrow` at 07:00 on 24 December.
- [ ] **Row 11.** Add 19:00, no time and 07:00 on a day with a carried-over task. The order is 07:00, 19:00, carried over, no time. The carried-over task was saved with a time and shows none.
- [ ] The add field of an opened month day gives the same result as the column's.
- [ ] `npx vitest run tests/quickAdd.test.ts` passes. It covers `12am`, `12pm`, `13pm`, `24:00`, `at 7am`, `7am fri`, `29 feb` (gives 2028), `21 dec` (gives 2027), `tue` (gives today), and spaces inside a title, which stay.
- [ ] A task added for `14 feb` shows on 14 February 2027 in Month.
- [ ] **Verify.** The perf spec still adds a task in at most 100 ms with 200 tasks saved.
- [ ] **Look.** With text in the field, its line, and long timed tasks.
- [ ] **Size.**
- [ ] **Live.** Drives `quick-add`, `tasks`, `month`.
- [ ] **After merge.** Drives `quick-add`, `tasks`, `month`. With `--url`, `quick-add` adds a task for tomorrow at 07:00 and deletes it.

## PR16: repeating tasks

**Goal.** A task you do every day, every weekday or on chosen weekdays is entered once.

**Depends on.** PR15.

**Files**

- `src/domain/repeats.ts`, `src/domain/tasks.ts`, `src/domain/focus.ts`
- `src/ui/plan/RepeatControl.tsx`, `src/ui/plan/TaskItem.tsx`, `src/ui/plan/DayColumn.tsx`, `src/ui/useAlmanac.ts`, `src/ui/global.css`
- `src/ui/focus/FocusView.tsx`, `src/ui/focus/FocusPanel.tsx`, `src/ui/focus/useTimer.ts`, `src/ui/focus/focusActions.ts`
- `src/ui/month/MonthView.tsx`, `src/ui/month/OpenedDay.tsx`
- `fixtures/scenarios.json` (a clock on 2026-12-25 and a preset with repeats)
- `tests/repeats.test.ts`, `tests/focus.test.ts`, `tests/e2e/repeats.spec.ts`, `tests/e2e/look.spec.ts`, `tests/e2e/perf.spec.ts`
- `.claude/skills/verify-almanac/`: `features/repeats.md`, `scripts/drives/repeats.mjs`

**Change**

- [ ] Add the rules of [Repeats](#repeats) and the controls of [Page text](#page-text). `Weekly` starts with the weekday of the task's day. The last chosen day cannot be switched off.
- [ ] The timer, the task picker, drag and `Move to day` work on a `TaskRef`. The picker lists only today's repeat.

**Out of scope.** Monthly and other patterns, an end date, quick add of repeats, changes to the title or time of a repeat. A repeat that is still in the timer when its day ends, which section 7 logs.

**State of `main` after merge.** Complete in Plan, Focus and Month, because all three read the same functions.

**Boxes**

- [ ] **Row 12, weekdays.** `npx playwright test tests/e2e/repeats.spec.ts`. Set Weekdays on a task on Fri 25 December 2026. It shows on 25 and not on 26 or 27. Leave 25 unticked and move the clock to Mon 28. It shows on 28 and nothing is carried over.
- [ ] **Row 12, actions.** With daily and weekly (Tue, Thu) repeats:
	- Tick one day, and only that day is ticked.
	- `Skip this day` removes only that day.
	- Move one, and only that day's one moves. It is then a normal task with `Does not repeat`.
	- Set a carried-over task to weekly on another weekday, and it still shows today.
	- Turn Repeat off, and one normal task stays on that day, ticked past days stay, and all others are gone.
	- `Delete repeat` with a ticked past day keeps that day in Month and removes today and later.
	- Run one in the timer and press `Finish task`, and only today's one is ticked.
	- The picker lists each repeat once.
- [ ] Change Daily to Weekly on Tue and Thu. Ticked days stay ticked, also a ticked day that is now neither. The first day still shows. When the repeat leaves the day you changed it on, focus is on that day's add field.
- [ ] Unticking a past repeat in Month removes it from that day, and it is not carried over.
- [ ] A running timer keeps its time when its task becomes a repeat and when its repeat is moved. It goes idle when that day is skipped.
- [ ] `npx vitest run tests/repeats.test.ts` has a case for each line of the table in [Repeats](#repeats), and one for a year boundary.
- [ ] **Verify.** The perf test for adds also runs with 20 daily repeats saved next to the 200 tasks, and each add shows within 100 ms.
- [ ] **Look.** With a weekly repeat, its 7 day buttons and a long title, in a Plan column and in an opened day.
- [ ] **Size.**
- [ ] **Live.** Drives `repeats`, `tasks`, `focus`, `month`.
- [ ] **After merge.** Drives `repeats`, `tasks`, `focus`, `month`. With `--url`, `repeats` sets a task to Daily, ticks today, reloads, checks that tomorrow is not ticked, and deletes the repeat.

## PR17: session-end signal

**Goal.** You hear and see that a focus session ended, whatever view is open.

**Depends on.** PR16. Row 13 runs in four views, so the month view must exist.

**Files**

- `src/platform/signal.ts` (chime, notification, permission, the lock)
- `src/domain/focus.ts`, `src/domain/settings.ts`
- `src/ui/focus/useSessionEnd.ts`, `src/ui/focus/useTimer.ts`, `src/ui/focus/FocusView.tsx`, `src/ui/focus/focusActions.ts`, `src/ui/focus/focus.css`, `src/ui/App.tsx`, `src/ui/useAlmanac.ts`
- `tests/support/signal-stubs.mjs`, `tests/support/signal-stubs.d.mts`
- `tests/focus.test.ts`, `tests/settings.test.ts`, `tests/e2e/signal.spec.ts`, `tests/e2e/look.spec.ts`
- `.claude/skills/verify-almanac/`: `features/signal.md`, `scripts/drives/signal.mjs`

**Change**

- [ ] `useSessionEnd` runs in `App` and replaces the completion effect in `useTimer`, so a session also completes in the Habits and Month views. It waits for the end with one timeout and checks again when the tab becomes visible.
- [ ] A page signals when four things hold. Its own `complete` recorded the session. It saw the timer run before the end. The switch is on. It got the Web Lock named after the session's end time, with `ifAvailable`, held for 10 s. A browser without Web Locks skips the last condition.
- [ ] The chime is two short tones from an `AudioContext`, with no sound file. A press on the page resumes the context, so the chime also works after a reload and one press.
- [ ] A missing `Notification`, a constructor that throws and a refusal all leave the chime working and log nothing.

**Out of scope.** A signal while the page is closed, a service worker, a choice of sounds, a reminder at a task's time.

**State of `main` after merge.** Complete.

**Boxes**

- [ ] **Row 13.** `npx playwright test tests/e2e/signal.spec.ts` with stubbed audio and notifications. The phone profiles have no working `Notification`.

	| Case | Chimes | Notifications (desktop) | Session recorded |
	|------|--------|-------------------------|------------------|
	| 25 min in each of Plan, Habits, Focus and Month | 1 each | 1 each, with the task's title | yes |
	| Reload after that | 0 | 0 | no new one |
	| Switch off, reload, then 25 min | 0 | 0 | yes |
	| Permission refused | 1 | 0 | yes |
	| Two tabs open, counted together | 1 | 1 | once |
	| Page opens with a timer that started 30 min ago | 0 | 0 | yes |
	| Phone profiles | 1 | 0, no error | yes |

	Both signals come within 2 s of 25:00. `requestPermission` is called 0 times on load and once on the first Start.
- [ ] With the switch off, Start does not ask for the permission.
- [ ] A session that ends while the tab is hidden gives one signal in total, also after the tab shows again.
- [ ] The switch works by keyboard and keeps its state after a reload.
- [ ] **Verify.** All MVP focus tests pass.
- [ ] **Look.** With the switch on and off in the Focus view.
- [ ] **Size.**
- [ ] **Live.** Drives `signal`, `focus`.
- [ ] **After merge.** Drives `signal`, `focus`. With `--url`, `signal` presets a timer with 10 s left, with stubbed audio and the real clock, and expects one chime within 2 s of the end.

## PR18: export and import

Check level: thorough

**Goal.** You can take all your data out, put it back, and undo that.

**Depends on.** PR17, so that a file can hold every kind of data.

**Files**

- `src/domain/transfer.ts` (counts and file name), `src/platform/files.ts` (download and pick)
- `src/ui/data/DataTools.tsx`, `src/ui/data/data.css`, `src/ui/App.tsx`, `src/ui/useAlmanac.ts` (replace all, restore the text)
- `fixtures/scenarios.json` (data A and data B)
- `tests/transfer.test.ts`, `tests/e2e/transfer.spec.ts`, `tests/e2e/saved.spec.ts`, `tests/e2e/look.spec.ts`
- `.claude/skills/verify-almanac/`: `features/transfer.md`, `scripts/drives/transfer.mjs`, `scripts/drives/saved.mjs`

**Change**

- [ ] `Export` downloads `almanac-<today>.json`, which holds the `AlmanacData`.
- [ ] `Import` reads a file with the parser of PR12, shows the counts and waits for `Replace`. `Replace` keeps the old text in memory and moves focus to `Undo`. `Undo` writes that text back.
- [ ] A file that the parser rejects shows one error line.

**Out of scope.** Merging, MVP-format files, automatic backups, an Undo that survives a reload.

**State of `main` after merge.** Complete.

**Boxes**

- [ ] **Row 14.** `npx playwright test tests/e2e/transfer.spec.ts`. Export A: a repeat with a tick and a skipped day, a timed task, a habit, a session, a paused timer, city Tokyo and the switch off. Preset B with other data in every field. Import A: the counts are A's, and the text of `almanac.v2` is B's until `Replace`. Then the parsed data equals A, and the page shows Tokyo and nothing of B. `Undo` restores B's text byte for byte. A broken file over B shows `This file is not an Almanac export.` once, and B's text is unchanged.
- [ ] **Row 18.** Start with `mvp-full`: tasks, habits, sessions and a running timer. All of it shows. The text under `almanac` is byte for byte the same after adding, ticking, starting the timer and importing A.
- [ ] Export, then import into an empty browser: the parsed data is equal.
- [ ] Each of these files counts as broken: `{not json`, an MVP-format text, version 2 without `city`, a task on `2026-02-31`, a city with time zone `Mars/Base`. The page still works after each one.
- [ ] A file with a running timer that ended in the past records the session after `Replace`, with 0 chimes and 0 notifications.
- [ ] `Cancel` changes nothing. After a reload no `Undo` shows.
- [ ] A second open tab shows A after `Replace` and B after `Undo`.
- [ ] **Verify.**
- [ ] **Look.** With the question, the `Undo` line and the error line on screen.
- [ ] **Size.**
- [ ] **Live.** Drives `transfer`, `saved`.
- [ ] **After merge.** Drives `transfer`, `saved`. With `--url`, `transfer` exports from one fresh context and imports into another.

## PR19: background, then the closing checks

**Goal.** The page's background follows the day in the chosen city. Batch 2 is proven as a whole.

**Depends on.** PR18. The tint itself needs only PR13, but the closing rows need every feature.

**Files**

- `src/domain/tint.ts`, `src/domain/weather.ts` (optional sun times), `src/domain/dates.ts` (minutes since midnight in a city)
- `src/ui/useTint.ts`, `src/ui/useForecast.ts` (adds `sunrise,sunset`), `src/ui/App.tsx`, `src/ui/global.css`, `src/ui/focus/focus.css`, `src/ui/habits/habits.css`
- `fixtures/open-meteo/` (sun times in every file, plus `polar-night.json` and `midnight-sun.json`), `fixtures/scenarios.json`
- `tests/tint.test.ts`, `tests/weather.test.ts`, `tests/e2e/background.spec.ts`, `tests/e2e/look.spec.ts`
- `scripts/verify-live.mjs`, `README.md`, `.claude/skills/verify-almanac/`: `features/background.md`, `scripts/drives/background.mjs`

**Change**

- [ ] `tintAt` returns `dawn`, `day`, `dusk` or `night`. Dawn is from 45 min before sunrise up to 45 min after it, and dusk is the same around sunset. Each range includes its start and excludes its end. The fallback applies as in item 15.
- [ ] The tint sets `--page`. The bar and the habit rows inside white cards get their own fixed variable, `#E6ECF3`, so they do not change with the day.
- [ ] A forecast without sun times is still a good forecast.

**Out of scope.** Animated changes, a dark theme, a correction on the day the clocks change, the tint after midnight where the sun sets after midnight.

**State of `main` after merge.** Batch 2 is complete.

**Boxes**

- [ ] **Row 15.** `npx playwright test tests/e2e/background.spec.ts` for Sofia on 21 December, with sunrise 07:54 and sunset 16:56 in the fixture. The clock moves without a reload.

	| Clock | Background |
	|-------|------------|
	| 00:00, 07:08 | night `rgb(180, 192, 209)` |
	| 07:10, 08:38 | dawn `rgb(243, 227, 220)` |
	| 08:40, 12:00, 16:10 | day `rgb(230, 236, 243)` |
	| 16:12, 17:40 | dusk `rgb(227, 214, 228)` |
	| 17:42 | night |

	With the forecast failing, with `polar-night.json` and with `midnight-sun.json`, the changes are at 06:00, 08:00, 18:00 and 20:00. They are checked 1 min before and after each, at noon and at midnight.
- [ ] **Row 7, 15, 19.** `npx playwright test tests/e2e/look.spec.ts` runs in each tint with every control of batch 2 on screen. Every text on the page background, and white on the rain fill, has a computed contrast of at least 4.5:1. At 390 px nothing overflows. Fonts and colours are those of section 6. Focus rings show, and nothing animates with reduced motion.
- [ ] Choosing Tokyo changes the tint to the one of Tokyo's time.
- [ ] `npx vitest run tests/tint.test.ts` covers sun times 89 min, 90 min, 22 h 30 min and 22 h 31 min apart. The first and the last use the fallback.
- [ ] **Verify.**
- [ ] **Look.** The row above covers it.
- [ ] **Size.** The total for the whole batch is at most 190,000.
- [ ] **Live.** Drive `background`, then every other drive in `scripts/drives/`.
- [ ] **Row 20, after merge.** The Vercel status is `success` for the merge commit. `npm run verify:live -- https://almanac-tan.vercel.app` exits 0 with the real APIs. That includes a real search for Tokyo, its forecast, and the Japanese holidays of the week if there are any. Then every file in `scripts/drives/` with `--pr pr19-live --url https://almanac-tan.vercel.app` ends with `RESULT PASS`. With `--url`, `background` computes the tint from the real sun times and compares it.

## Kept out

- Everything under "Out of scope" in section 4 and "Log only" in section 7 of `docs/PROJECT.md`.
- The open issues in `docs/MANAGER.md`: today's outline on rain, touch drag, dates on habit cells, and editing a task.
- A full localStorage. The migration keeps a second copy, so the page uses about twice the space.
- No CI workflow. Agents run `npm run verify`, and Vercel builds on push.

## Unproven after batch 2

- Real phones and real desktop Safari are not tested. Device profiles stand in for them.
- No test hears a real chime or sees a real notification. The stubs prove when and how often they are asked for.
- A tab from before the update is simulated by a write to its key, not by running the old build beside the new one.
- The day the clocks change is not checked for the tint. Open-Meteo gives one offset per answer, so that day may be an hour off.
