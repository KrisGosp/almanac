# Almanac

Owner: manager. poteto-mode reads this to plan.

## 1. Goal
One page that holds a week of tasks, the forecast and public holidays for each day, a habit tracker and a focus timer. The user is one person planning their own time in their own browser. It matters because the week is easier to plan when you can see on the same screen that Saturday is clear and a day off.

The MVP is live at https://almanac-tan.vercel.app. **Batch 2** fixes every known issue worth fixing and builds the whole later list: quick add, repeating tasks, a signal when a focus session ends, export and import, a background that follows the day, a month view, and any city instead of only Sofia.

## 2. Done
### Batch 2
All of these hold:

**Fixes**
1. **Retry.** A failed or timed-out forecast, holiday or quote request is tried again after 30 s, then 2 min, then every 10 min, while the tab is visible. It is also tried at once when the browser comes back online or the tab becomes visible. When a retry succeeds the data appears and the failure line goes, without a reload. A successful request is not repeated, except as in items 2 and 17.
2. **Midnight.** When the day changes with the tab open, the forecast is fetched again and all 7 columns show a forecast. If the tab was hidden, this happens when it becomes visible.
3. **Unknown weather code.** If only the current weather code is unknown, the header shows the city and temperature without a condition, and the columns keep their forecast.
4. **Ticked tasks and the timer.** A task ticked done outside the Focus view is no longer chosen in an idle timer. Ticking the task of a running or paused timer does the same as Finish task: the session is recorded by the same rule and the timer goes idle.
5. **Keyboard focus.** After Reset, focus is on Start. After Finish task in the Focus view, focus is on the task picker; in the Plan view's Focus panel, it is on Choose a task. After Choose a task, focus is on the task picker.
6. **No empty writes.** An action that changes nothing, such as dropping a task on the day it is already on, does not write to localStorage.
7. **Contrast.** White text on the rain fill has a contrast of at least 4.5:1. The fill becomes #62738A.
8. **Holiday labels.** Two holidays with the same name on one day show once, with no console error.
9. **Test and tool gaps.** (a) A test checks that the quote's font is Instrument Sans. (b) The "all holiday requests fail" test uses a week with two years, and the holiday-request count in `perf.spec.ts` uses the mocked clock. (c) The architecture test covers `document`, `navigator` and `sessionStorage` in `domain`, and removes `__probe_*` folders left by a killed run before it starts. (d) The `tasks` drive no longer deletes its browser profile with `rmSync`. (e) The `page` drive with `--url` waits for the banner instead of `networkidle`, and every console error in a transcript names its URL.

**Features**
10. **Quick add.** One field above the columns in the Plan view. It reads a day and a time, in either order, only at the end of the text. The rest is the title. Days: `today`, `tomorrow`, a weekday name in full or 3 letters (the next one, today included), or a date such as `24 dec` or `24 december` (the next one, today included). A date that does not exist, such as `31 feb`, stays in the title. Times: `7am`, `7:30pm`, `19:00`, with or without `at`. No day means today. Case does not matter. If nothing is left for the title, the whole text is the title, on today. Before you press Enter, a line under the field shows the day and time it understood. The add field in each column, and of an opened day in the Month view, reads a time the same way, but no day.
11. **Task times.** A task with a time shows it as `07:00`. In a day, timed tasks come first in time order, then carried-over tasks, then the rest. A carried-over task no longer shows its time.
12. **Repeating tasks.** A task can repeat daily, on weekdays (Monday to Friday) or weekly on chosen days, set with a Repeat control on the task. The task's own day always counts as its first repeat, even when it is not one of the chosen days. Setting Repeat on a carried-over task makes today its first day. A tick the task already has stays on its day. Changing the pattern keeps ticked days. Weekly needs at least one chosen day. Unticking a past repeat makes it a missed one. Each day has its own tick. Turning Repeat off keeps the repeat you did it on as a normal task, keeps ticked past days and removes all other days. A missed repeat is not carried over. For one repeat you can choose Skip this day or Delete repeat. Delete repeat removes it from today on and keeps ticked past days. Moving a repeat moves only that day's one, which then is a normal task. A repeat works in the focus timer like any task; the task picker lists only today's one.
13. **Session end.** When a session reaches 25 minutes with the page open, a short chime plays, and a browser notification with the task's title shows if you allowed it and the browser can show one. This happens once per session, in one tab only, within 2 s when the tab is visible. One switch in the Focus view, on by default and saved, turns both off. The permission is asked for on the first Start with the switch on, never on load. If the browser has no notifications or you refuse, the chime still plays and nothing breaks. It works in every view. A session that ended while the page was closed, or in an imported file, gives no signal.
14. **Export and import.** Export downloads one JSON file with all data: tasks, repeats, habits, sessions, timer, city and settings. Import shows how many tasks, repeats, habits and sessions the file holds and asks to confirm, inside the page. Confirm replaces everything. Undo then restores the old data exactly, until a reload. A file that is not a valid Almanac export changes nothing and shows one error line. Export, then import into an empty browser, gives the same data.
15. **Background.** The page background is one of four tints from the chosen city's sunrise and sunset: dawn (45 min either side of sunrise), day, dusk (45 min either side of sunset), night. It changes without a reload. Without usable sun times (the forecast failed, or sunrise and sunset are less than 90 min or more than 22 h 30 min apart, as in the far north) dawn is 06:00 to 08:00, day to 18:00, dusk to 20:00, then night. All text on the page background has a contrast of at least 4.5:1 in every tint.
16. **Month view.** A fourth view, Month, shows a calendar month with weeks starting on Monday. You can go to the previous and next month and back to today. Each day shows its holidays and tasks. The next 7 days, today included, also show their forecast. At phone width a day may show marks and counts instead of names; the opened day shows everything in full. Opening a day lets you add, tick, move and delete its tasks. Moving can go to any day from today on. Today also shows the carried-over tasks, as in the Plan view. Past days show their finished tasks and take no new ones. Changes show in the Plan view and the other way round.
17. **City.** You can search for a city by name and choose from up to 5 results, each with country, and region when the service gives one. The forecast, the header, the holidays and the date of "today" (tasks, habits, focus summary, quote) then follow that city and its time zone. The choice survives a reload. Sofia is the default. Tasks and habit ticks keep their dates. A country without holiday data shows one line, for example `No holiday data for India`. No match shows `No city found`. A failed search shows `City search unavailable`, and the current city stays.

**Redesign of the Habits and Focus views** (the user asked for it on 2026-12-23, before PR12; section 6 says where to see it)

21. **Habits view.** One row per habit. A big tick button ticks today, and a ticked row turns the clear yellow (#F9DE9B). Under the name one line says where the habit stands: `17 days in a row`, `Tick today to make it 13 days`, `Last done 18 days ago` or `Not started yet`. Beside it are the seven days before today with their weekday letters, and under those, lined up by weekday, the three weeks before that, smaller and paler, newest first. Each of these 28 days can be ticked and unticked and says its date on hover and to a screen reader. The top of the view says how many habits are left today. Add a habit is under the list, and every row has Delete.
22. **Focus view.** The totals of finished focus time for today and for the last seven days, today included, are the biggest numbers after the timer. They go up as soon as a session is recorded, and the new session stands out for a minute. Below is a map of the last seven days: one column per day with its date and its total in bold, and each session as a block at the time it happened, with its task's title when it fits. The running session shows as it grows, and a line marks now. Beside the map are the timer with its task picker, Start, Pause, Reset and Finish task, and the time per task for the same seven days. A session whose task was deleted counts and is called `Deleted task`. The keyboard focus rules of item 5 still hold.

The Focus and Habits panels in the Plan view stay as they are.

**Everywhere**
18. **Existing data.** Everything saved by the MVP is still there after the update: tasks, habits, ticks, sessions and a running timer. The old saved text stays untouched under its old key, so a tab still open on the old version cannot damage the new data. What you change in such an old tab after the update stays under the old key and does not appear in the new version.
19. **Look.** Every new control follows design A (the fonts, ink, accent and white cards of section 6), works at 390 px with nothing cut off, works by keyboard with a visible focus ring, and does not animate with reduced motion.
20. **Live.** All of this is live at https://almanac-tan.vercel.app.

### MVP (done on 2026-12-22, must keep working)
Where batch 2 changes an item, batch 2 wins.
1. **Week.** The Plan view shows 7 day columns, today and the next 6 days. Each column shows the weekday, the date, the forecast condition and the min and max °C for Sofia from Open-Meteo. The column's fill follows the condition, one each for clear, cloudy, rain and snow, as in the design. Today's column is outlined and labelled Today.
2. **Holidays.** A Bulgarian public holiday from Nager.Date shows as a label on its day. A week that crosses New Year shows the holidays of both years.
3. **Tasks.** You can add a task to any of the 7 days, tick it done, untick it, delete it, and move it to another day. Moving works by drag and drop with a mouse and by a day picker with a keyboard or on a phone. An unfinished task from a past day appears in today's column, marked as carried over.
4. **Focus.** The Focus view runs a 25-minute timer for a chosen task, with Start, Pause, Reset and Finish task. Finish task ticks the task done. The timer keeps correct time when the tab is in the background and after a reload. The view shows today's finished sessions and minutes.
5. **Habits.** You can add and delete a habit, and tick or untick any of the last 28 days. Each habit shows a 28-day grid and its current streak, in days, ending today or yesterday.
6. **Quote.** The page shows a quote of the day with its author from DummyJSON. The quote stays the same all day and changes the next day.
7. **Saved.** Tasks, habits and focus sessions survive a reload and a browser restart. They are kept in localStorage only.
8. **Failures.** If any API fails or is slow, the rest of the page still works. Weather failure: the columns show without a forecast, with one line saying the forecast is unavailable. Holiday failure: no labels. Quote failure: no quote line.
9. **Look.** The page matches design A, Weather window (section 6), at desktop width and works at phone width (390 px): nothing is cut off and every action can be reached. Everything works by keyboard with a visible focus ring. With reduced motion on, nothing animates.
10. **Live.** The page is live on Vercel.

## 3. How to verify
Check level: light, thorough for PR12 (the `almanac.v2` format and the move of saved data into it) and PR18 (export and import), because a mistake there can lose the user's saved data.

The MVP checks stay and must still pass, changed only where batch 2 changes the behaviour, the colour or the storage key. Script size, as before: at most 190,000 gzipped bytes, and at most 25,000 more than `main` for each PR. Commands run from the repo root.
- `npm run verify` exits 0. It runs lint, types, unit tests, the build and Playwright in four profiles (Desktop Chrome, Pixel 7, Desktop Safari, iPhone 14), with all APIs stubbed from `fixtures/` and a mocked clock.
- The redesign (items 21 and 22) is light, with one addition: it updates the existing unit tests, Playwright specs and drives of the Habits and Focus views that it breaks, and runs only those spec files once in Desktop Chrome. PR12 runs the whole set and must not find it broken.
- Every feature has a drive in the `verify-almanac` skill that runs in the four profiles and saves screenshots at desktop and phone width.

| Items | Check | Expected |
|-------|-------|----------|
| 1 | Each API's stub answers 503 three times, then 200. Move the clock 30 s, 2 min, 10 min. Again with an `online` event, and with the tab hidden | One more request after each step, then the data shows and the failure line is gone. `online` retries at once. No retry while hidden, one at once when shown. A fourth 503 is followed by another try 10 min later |
| 2 | Clock at 23:59 in the city, move it 2 min, with a new forecast fixture that starts on the next day. Again with the tab hidden, then shown | 7 columns from the new day, each with a forecast; exactly 2 forecast requests |
| 3 | New forecast fixture with current code 10 and 5.0 °C | Header `Sofia, 5°`, 7 forecasts |
| 4 | (a) Start a task, 10 min later tick it in Plan. (b) The same after Pause. (c) Choose a task without starting, tick it in Plan | (a), (b) `1 session today, 10 min`, timer idle, picker empty. (c) No session, picker empty |
| 5 | By keyboard: Start then Reset; Finish task in the Focus view and in the Plan panel; Choose a task | Focus is on the element item 5 names each time |
| 6 | Count `localStorage` writes while a task is dropped on its own day. Unit test: every domain action that changes nothing returns the same data object | 0 writes; same object |
| 7, 15, 19 | Computed colours in each tint, `look.spec.ts` with every new control | Contrast at least 4.5:1, no overflow at 390 px, fonts and colours of section 6 |
| 8 | Holiday stub with the same name twice on one day | One label, no console error; fails when the fix is reverted |
| 9 | (a) Change the quote's font. (b) Run the test. (c) Put a `src/domain/__probe_1` folder in place, run `npm test`. (d) Search `drives/tasks.mjs` for `rmSync`. (e) Run the `page` drive with `--url` against a temporary local build whose Open-Meteo host is misspelled, then put the source back | (a) The new test fails. (b) Both years are requested and fail; the count uses the mocked clock. (c) The folder is gone, and all three globals have a probe. (d) No match. (e) The transcript names the failing URL, and `page.mjs` has no `networkidle` |
| 10 | On Tuesday 22 December 2026: `run tomorrow 7am`; `call mum 7pm fri`; `buy sun cream`; `gifts 24 dec`; `tomorrow`; `CALL BOB AT 7:30PM Thursday`; `pay 31 feb`. Read the line under the field before each Enter | `run`, 23 Dec, 07:00; `call mum`, 25 Dec, 19:00; `buy sun cream`, 22 Dec, no time; `gifts`, 24 Dec, no time; `tomorrow`, 22 Dec, no time; `CALL BOB`, 24 Dec, 19:30; `pay 31 feb`, 22 Dec, no time. The line shows the same day and time. `call tomorrow 7am` in a column's add field gives `call tomorrow`, 07:00, on that column's day |
| 11 | Add 19:00, no time, 07:00 on a day with a carried-over task | Order: 07:00, 19:00, carried over, no time |
| 12 | Weekday repeat from Fri 25 Dec 2026. Look at 25 to 27, leave 25 unticked, move the clock to Mon 28 | First it shows on 25, not on 26 or 27. Then it shows on 28 and nothing is carried over |
| 12 | Daily and weekly (Tue, Thu) repeats: tick one day; Skip this day; move one; set Repeat on a carried-over task; turn Repeat off; Delete repeat with a ticked past day; run one in the timer; open the picker | Only that day is ticked, skipped or moved. A carried-over task set to weekly on another day still shows today. Off and Delete leave exactly what item 12 says. Finish task ticks today's one. The picker lists it once |
| 13 | Stubbed audio and notifications. Run 25 min in each of the four views, then reload. Again with the switch off, after a reload, and with permission refused | One chime and one notification per session; none after the reload; none with the switch off; one of each with two tabs open; none, but a recorded session, when the page opens with a timer that started 30 min ago; chime only when refused, or when the browser has no working `Notification` (the phone profiles are stubbed that way). Both come within 2 s of 25:00. The permission is asked for on the first Start, not on load |
| 14 | Export data A: a repeat with a tick and a skipped day, a timed task, a habit, a session, a paused timer, city Tokyo and the switch off. Put different, non-empty data B in the browser. Import A, look before Confirm, Confirm, then Undo. Then import a broken file over B | The right counts, and B unchanged until Confirm; then exactly A, nothing of B; Undo gives B back byte for byte. The broken file shows one error line and B is unchanged |
| 15 | Clock 1 min before and after each of the four tint changes, at noon and at midnight. Again with the forecast failing, with sunrise equal to sunset, and with them 24 h apart | The tint of item 15 each time |
| 16 | Month view on December 2026, open 30 December, add a task, move it to 24 | Grid starts Mon 30 Nov; the task shows on 24 in Month and in Plan; 24, 25 and 26 show their holidays |
| 16 | Start with a carried-over task; tick and delete in Month; go next, previous, today; open a past day with a finished task; count the forecasts | The carried-over task shows on today; Plan shows the same; the right month each time; the past day shows the task and no add field; exactly 7 forecasts |
| 17 | City search stub: choose Tokyo at 22:00 Sofia time, reload; choose Mumbai and wait 10 min; search `zzzzqqq` | Today is the next date and the header reads `Tokyo`, also after the reload; saved tasks and ticks keep their dates; `No holiday data for India`, asked once per year; `No city found` |
| 17 | With Tokyo chosen: forecast stub with Tokyo values, holiday stub for JP. Then choose Pristina (holidays answer 404). Then Sofia | The forecast request has Tokyo's coordinates and `Asia/Tokyo`; columns show the Tokyo values; the JP holiday shows and no Bulgarian one; the quote and the focus summary are those of Tokyo's date. `No holiday data for Kosovo`, asked once. Sofia's forecast and holidays are back |
| 17 | Search stub with 8 results, one of them a peak; search stub that fails | At most 5 results and no peak; `City search unavailable`, and the city stays |
| 18 | Start with a saved MVP-format fixture (tasks, habits, sessions, running timer) | All of it shows; the old key's text is byte for byte the same, also after adding, ticking, starting the timer and importing |
| 20 | After deploy: `npm run verify:live -- https://almanac-tan.vercel.app`, and every drive with `--url` | Exit 0 with the real APIs, including a real search for Tokyo: its forecast shows, and the Japanese holidays of the week if there are any |

A live check that fails only because a public API failed, with the page showing the right failure state, is run again, not counted as a failed box.

## 4. Scope
### Batch 2
- Section 2, items 1 to 22. Order: fixes first, then the redesign (items 21 and 22), then the new data format, then features. City comes before the background and the month view, because both depend on it.

### Later (by importance)
- Empty. The user's notes from real use fill it.

### Out of scope
- Accounts, sync between devices, any database or server-side storage.
- Languages other than English, for the page and for quick add.
- A native or installable app, a service worker, push messages, and any signal while the page is closed.
- Reminders at a task's time.
- Quick add of repeats ("every Monday"), and other repeat patterns such as monthly.
- Editing a task's title or time after adding it.
- Merging on import.
- More than one city at a time.
- A dark theme.

## 5. Constraints
- Stack: Next.js, set up like Latinizator: `src/domain`, `src/platform`, `src/ui`, `src/app` layers enforced by lint and an architecture test, `npm run verify`, and a project verify skill that drives the built page in four Playwright profiles and saves screenshots.
- Hosting: Vercel. Every push to `main` deploys; PRs get preview deployments.
- Repo: https://github.com/KrisGosp/almanac (public), the `origin` of `~/code/almanac`.
- Existing code to read: this repo. The MVP's plan, manager log and reports are in `docs/mvp/`, for reference only; its behaviour rules and performance rule still describe the current page. PR numbers continue at PR9.
- Deadline: none. Agents do the coding.

## 6. Decisions
- Design: direction A, "Weather window", on the design canvas https://claude.ai/artifact/WE7C3crxGTRqDDVV2i7bv5 (file `project/Main.dc.html`). Fonts Bricolage Grotesque (headings, dates, timer) and Instrument Sans (everything else). Colours: ink #1B2235, page #E6ECF3, cloudy #D5DEE9, snow #EDF3FA with #B9CBE2 dots, clear #F9DE9B, rain #62738A (was #6A7B93), accent #F4B942, white cards. The canvas shows the Plan view with Focus and Habits panels; the full Habits, Focus and Month views use the same look.
- Habits and Focus views: chosen by the user from a prototype on the branch `prototype-habits-focus`, folder `src/ui/prototype`: Habits is `HabitsA.tsx` and `habitsA.css`, Focus is `FocusB.tsx` and `focusB.css`. To see it, run `npm ci` and `npm run prototype` in a checkout of that branch and open `http://localhost:3210/?view=habits&variant=A` and `http://localhost:3210/?view=focus&variant=B`. Match its layout, sizes and colours at 1280 px and 390 px. Its code is throwaway: write it properly in `src/ui/habits`, `src/ui/focus` and `src/domain`, and bring over none of the fake data, the variant switcher, the in-memory storage or the URL parameters. The branch is never merged.
- Background tints: dawn #F3E3DC, day #E6ECF3 (the current page colour), dusk #E3D6E4, night #B4C0D1. Text stays dark in all four.
- Default city: Sofia, latitude 42.6977, longitude 23.3219, time zone Europe/Sofia, country BG. "Today" and the quote's day are by the chosen city's time. Temperatures are in °C.
- City search: Open-Meteo `https://geocoding-api.open-meteo.com/v1/search?name=<text>&language=en&format=json`. Only populated places (`feature_code` starting with `PPL`) with a time zone and a country are offered. No match returns no `results` field.
- Weather: Open-Meteo `/v1/forecast` with `daily=weather_code,temperature_2m_max,temperature_2m_min`, `current=temperature_2m,weather_code`, `forecast_days=7`, and the chosen city's coordinates and time zone. Batch 2 adds `sunrise,sunset` to `daily`. The header shows the current temperature and condition. WMO codes map as: 0 and 1 clear; 2, 3, 45 and 48 cloudy; 51 to 67, 80 to 82 and 95 to 99 rain; 71 to 77, 85 and 86 snow.
- Holidays: Nager.Date `/api/v3/PublicHolidays/{year}/{country}`, English names as given. Every holiday it returns shows, regional ones too, with no filter. A country it does not cover answers 204 with no body (India) or 404 (Kosovo, `XK`). Both mean "no holiday data": not a failure, and not tried again.
- Quote: DummyJSON `/quotes?limit=0`; the day's quote is picked by a stable index from the city's date.
- No API keys or secrets. All four APIs allow calls from the browser.
- Data lives in localStorage only. The new format gets its own key, `almanac.v2`. The PR that adds it defines every field batch 2 needs (times, repeats, city, settings), so no later PR changes the format and an open tab from an earlier deploy cannot drop a field. The first load copies the MVP data from the old key `almanac` and never writes to the old key again. An import accepts the new format only.
- Notifications use the page's `Notification` API, so they work in desktop browsers. Phones get the chime only.
- The user tests nothing by hand before deploy. Every box in section 3 must be checkable by agents.
- The page and the repo are public. Nothing personal is stored anywhere but the user's browser.

### Inputs the user supplies
| What | Where it goes | Needed before |
|------|---------------|---------------|
| Nothing for the build. Vercel is connected and the live URL is known. | | |
| What feels wrong in real use | Reply to the manager | Never blocks |

## 7. Rabbit-hole guard
### Must fix
- Anything in section 2 that fails.
- Any loss of saved tasks, habits or sessions.
- A blank or broken page when an API fails or an import file is broken.

### Log only, do not fix now
- Visual polish beyond the design.
- API rate limits and outages beyond showing the failure states.
- Many tasks on one day (more than fit in a column).
- A device time zone different from the chosen city's (the city's time counts).
- A chime or notification that comes late because the browser slows a hidden tab.
- A chime blocked by the browser after a reload, before any click.
- A repeat still in the timer when its day ends.
- The background tint after midnight where the sun sets after midnight.
- Data from more than 28 days ago.
