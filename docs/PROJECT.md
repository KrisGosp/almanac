# Almanac

Owner: manager. poteto-mode reads this to plan.

## 1. Goal
One page that holds a week of tasks, the Sofia weather forecast and Bulgarian public holidays for each day, a habit tracker and a focus timer. The user is one person planning their own week in their own browser. It matters because the week is easier to plan when you can see on the same screen that Saturday is clear and a day off.

## 2. Done (MVP)
All of these hold:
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
- `npm test` passes. Unit tests cover the mapping from weather codes to the four conditions, the streak count, carrying over unfinished tasks, the timer after a pause and a reload, the choice of the day's quote, and the holidays of a week that crosses New Year.
- `npm run build` succeeds.
- Playwright runs in the same four profiles as Latinizator (Desktop Chrome, Pixel 7, Desktop Safari, iPhone 14) against the built page, with all three APIs stubbed from files in `fixtures/`. It checks section 2 items 1 to 9. It checks item 7 by reloading. It checks item 8 by making each API fail in turn. It checks the timer with a mocked clock.
- The stub fixtures cover each condition, a holiday week, and a week that crosses New Year.
- After deploy, a script opens the live URL in Chromium and WebKit with the real APIs. It checks that 7 columns show forecasts, that the week of 24 to 26 December shows its three holidays when it is in range, and that the console has no errors.
- Screenshots of the built page at desktop and phone width are saved as evidence for each PR that changes the UI.
- After deploy, not a release gate: the user uses the page for a few days and reports what feels wrong.

## 4. Scope
### MVP
- The Plan, Habits and Focus views as in section 2, in one Next.js app.
- Open-Meteo forecast, Nager.Date holidays and a DummyJSON quote, called from the browser.
- Deployed on Vercel.

### Later (by importance)
1. Quick add in plain words: "run tomorrow 7am" puts the task on tomorrow.
2. A sound or a browser notification when a focus session ends.
3. Recurring tasks.
4. Export and import of all data as a JSON file.
5. A background that follows the time of day.
6. A month view.
7. Choosing another city.

### Out of scope
- Accounts, sync between devices, any database or server-side storage.
- Locations other than Sofia, and holidays of other countries.
- Languages other than English.
- A native or installable app.

## 5. Constraints
- Stack: Next.js, set up like Latinizator: `src/domain`, `src/platform`, `src/ui`, `src/app` layers enforced by lint and an architecture test, `npm run verify`, and a project verify skill that drives the built page in four Playwright profiles and saves screenshots.
- Hosting: Vercel. Every push to `main` deploys; PRs get preview deployments.
- Repo: https://github.com/KrisGosp/almanac (public), the `origin` of `~/code/almanac`.
- Existing code to read: `~/code/latinizator-kstack-test` for the setup above. Copy what fits; it is not a dependency.
- Deadline: none. Agents do the coding.

## 6. Decisions
- Design: direction A, "Weather window", on the design canvas https://claude.ai/artifact/WE7C3crxGTRqDDVV2i7bv5 (file `project/Main.dc.html`). Fonts Bricolage Grotesque (headings, dates, timer) and Instrument Sans (everything else). Colours: ink #1B2235, page #E6ECF3, cloudy #D5DEE9, snow #EDF3FA with #B9CBE2 dots, clear #F9DE9B, rain #6A7B93, accent #F4B942, white cards. The canvas shows the Plan view with Focus and Habits panels; the full Habits and Focus views use the same look.
- Location is fixed: Sofia, latitude 42.6977, longitude 23.3219, time zone Europe/Sofia. "Today" and the quote's day are by Sofia time. Temperatures are in °C.
- Weather: Open-Meteo `/v1/forecast` with `daily=weather_code,temperature_2m_max,temperature_2m_min`, `current=temperature_2m,weather_code`, `forecast_days=7`, `timezone=Europe/Sofia`. The header shows the current temperature and condition. WMO codes map as: 0 and 1 clear; 2, 3, 45 and 48 cloudy; 51 to 67, 80 to 82 and 95 to 99 rain; 71 to 77, 85 and 86 snow.
- Holidays: Nager.Date `/api/v3/PublicHolidays/{year}/BG`, English names as given.
- Quote: DummyJSON `/quotes?limit=0`; the day's quote is picked by a stable index from the Sofia date.
- No API keys or secrets. All three APIs allow calls from the browser.
- Data lives in localStorage under one versioned key, so a later change of shape can migrate it.
- The user tests nothing by hand before deploy. Every box in section 3 must be checkable by agents.
- The page and the repo are public. Nothing personal is stored anywhere but the user's browser.

### Inputs the user supplies
| What | Where it goes | Needed before |
|------|---------------|---------------|
| Vercel connected to the GitHub repo (vercel.com/new, import KrisGosp/almanac, framework Next.js), and the live URL | Told to the manager, who puts the URL in the hand-out command | The first PR that deploys |
| A few days of real use, and what feels wrong | Reply to the manager | After deploy (blocks nothing) |

## 7. Rabbit-hole guard
### Must fix
- Anything in section 2 that fails.
- Any loss of saved tasks, habits or sessions.
- A blank or broken page when an API fails.

### Log only, do not fix now
- Visual polish beyond the design.
- API rate limits and outages beyond showing the failure states.
- Many tasks on one day (more than fit in a column).
- Use from time zones other than Sofia.
- Data from more than 28 days ago.
