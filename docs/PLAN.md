# Almanac plan

You get one page that shows the next 7 days with the Sofia forecast, Bulgarian public holidays, your tasks, a habit tracker, a focus timer, and a quote of the day. Eight PRs build it. Each PR ends in a state that an agent proves in a real browser. Written Wednesday 2026-12-16. No deadline.

## PRs at a glance

| PR | Change | Depends on | Can run beside | Needs the live URL |
|----|--------|------------|----------------|--------------------|
| PR1 | Foundation: folders, lint boundaries, tests, `npm run verify`, the `verify-almanac` skill | nothing | nothing | No |
| PR2 | The week: app shell, three views, 7 dated day columns, Today | PR1 | nothing | After merge |
| PR3 | Sofia forecast in the header and the columns, and `npm run verify:live` | PR2 | nothing | After merge |
| PR4 | Holiday labels | PR3 | nothing | After merge |
| PR5 | Saved data and tasks | PR4 | nothing | After merge |
| PR6 | Habits | PR5 | PR7 | After merge |
| PR7 | Focus timer | PR5 | PR6, PR8 | After merge |
| PR8 | Quote of the day | PR6 | PR7 | After merge |

```
PR1 -> PR2 -> PR3 -> PR4 -> PR5 -> PR6 -> PR8
                                 \
                                  -> PR7
```

- Each PR branches from `main` after the PRs it depends on merge. PR6 and PR7 branch from the same `main` and touch disjoint files. PR8 branches after PR6 and does not touch PR7's files.
- **Review.** The operator delegates merge review to the manager. No PR waits for the operator. The manager reads the evidence in the PR body, checks the boxes, and merges.
- **Live URL.** The operator connects Vercel after PR1 merges and gives the manager the production URL. Only the after-merge boxes need it. A PR is handed out without it, and its after-merge box stays open until the URL exists. The MVP is not done while any after-merge box is open.
- **Previews.** Vercel protects preview deploys with a login by default, so no box uses a preview URL. After-merge boxes check the production deploy of `main`.
- **A failing after-merge box** opens a fix PR before the manager hands out the next PR.
- **Manual tests.** None. Every box below is run by an agent. The operator's few days of real use come after PR8 and block nothing.

## How the notes from MANAGER.md are settled

`docs/MANAGER.md` lists no notes for the plan review at commit 0f1fc2d.

## Bar for done

Section 2 of `docs/PROJECT.md` is the bar, with these limits.

- Browser checks run in four Playwright profiles: `Desktop Chrome`, `Pixel 7`, `Desktop Safari` (WebKit), and `iPhone 14` (WebKit). Emulation stands in for real devices.
- Local checks use stubbed APIs and a mocked clock. Only `npm run verify:live` and the after-merge boxes use the real APIs and the real clock.
- "Matches design A" is checked by agents as design tokens (colors, fonts, Today outline, layout at 1280 px) plus screenshots. A person judges the look later, and that judgment blocks nothing.

## Facts found by running things

Probed on 2026-12-16 from this machine.

- **Open-Meteo.** The URL in PROJECT.md returns `daily.time` as Sofia dates (`2026-12-16` to `2026-12-22`), and `current.weather_code` 45 (fog). It sends `access-control-allow-origin: *`.
- **Nager.Date.** Both years answer with `access-control-allow-origin: *`. 2026 has `2026-12-24 Christmas Eve`, `2026-12-25 Christmas Day`, and `2026-12-26 Second day of Christmas`. 2027 moves the second day to `2027-12-27` and has two holidays on `2027-05-01` (International Workers' Day and Holy Saturday). So one day can carry more than one label.
- **DummyJSON.** `/quotes?limit=0` returns `{ quotes, total: 1454, skip: 0, limit: 1454 }` with `{ id, quote, author }` items. The body is 188,749 bytes, 61,164 bytes gzipped. CORS echoes the request origin.
- **Drag and drop.** A throwaway page with native HTML5 `draggable` and `drop` handlers was driven with Playwright 1.66 `locator.dragTo`. The drop landed in both Chromium and WebKit. So tasks use native drag and drop, with no library.
- **Mocked clock.** `page.clock.install` survived `page.reload()` in both engines, and `page.clock.fastForward("10:00")` moved `Date.now()` by 10 minutes across the reload. So the timer check after a reload is scriptable.
- **Versions.** `npm view` gives Next 16.5.2, `eslint-plugin-boundaries` 7.4.5, `@playwright/test` 1.66.0, and Vitest 5.1.2. Local Node is 26.11.1.

## Design

### Folder structure

The architect pass compared two shapes.

- **Layers** (chosen). `src/domain`, `src/platform`, `src/ui`, and `src/app`, with one file per feature inside each layer. A lint rule names each folder, so "domain imports no React" is a path rule. PROJECT.md section 5 asks for this shape.
- **Feature folders.** `src/features/tasks/` holds the task logic, storage, and components together. Fewer jumps while reading, but the layer rules would depend on file names. Rejected.

```
src/domain/      Pure logic and types. Dates, weather codes, holidays, tasks, habits, focus timer, quote choice, the saved-data parser. No packages, no browser globals.
src/platform/    Browser edges. getJson with a timeout, the localStorage key. No React, no Next.
src/ui/          React client components and hooks. May use domain and platform.
src/app/         Next route and layout. May use ui only.
tests/           Vitest tests, tests/support/, Playwright specs in tests/e2e/.
fixtures/        API stub files and scenarios.json.
scripts/         verify-live.mjs (PR3).
```

Inside `src/ui/`, PR2 creates one folder per view: `plan/`, `habits/`, and `focus/`. PR2 also creates the files that PR6 and PR7 fill in, so those two PRs never edit the same file.

### Data shapes

Each piece of state has one owner.

- Saved data is owned by localStorage. React reads it with `useSyncExternalStore`. Every change reads the key, applies a pure function, and writes the key back in one synchronous step. A second tab gets the `storage` event and rereads. Two tabs never hold diverging copies.
- API data is owned by one hook per API, as a `Remote<T>`.
- "Now" is owned by one `useNow()` hook that ticks once a second while the timer runs and once a minute otherwise. "Today" is derived from it, so the columns roll over at Sofia midnight.

```ts
// src/domain/dates.ts
export type SofiaDate = string & { readonly brand: "SofiaDate" }; // "YYYY-MM-DD" in Europe/Sofia
export function sofiaDate(nowMs: number): SofiaDate;
export function addDays(day: SofiaDate, n: number): SofiaDate;
export function weekFrom(today: SofiaDate): readonly SofiaDate[]; // 7 days, today first

// src/domain/weather.ts
export type Condition = "clear" | "cloudy" | "rain" | "snow";
export function conditionOf(wmoCode: number): Condition | undefined;
export type DayForecast = { day: SofiaDate; condition: Condition; minC: number; maxC: number };
export type Forecast = { nowC: number; nowCondition: Condition; days: readonly DayForecast[] };
export function parseForecast(json: unknown): Forecast | undefined;

// src/domain/holidays.ts
export type Holiday = { day: SofiaDate; name: string };
export function yearsOf(week: readonly SofiaDate[]): readonly number[];
export function parseHolidays(json: unknown): readonly Holiday[] | undefined;
export function holidayNames(holidays: readonly Holiday[], day: SofiaDate): readonly string[];

// src/domain/quote.ts
export type Quote = { text: string; author: string };
export function parseQuotes(json: unknown): readonly Quote[] | undefined;
export function quoteOfDay(quotes: readonly Quote[], day: SofiaDate): Quote | undefined;

// src/domain/data.ts (PR5 defines the whole version 1 shape, so PR6 and PR7 add no fields)
export type TaskId = string & { readonly brand: "TaskId" };
export type HabitId = string & { readonly brand: "HabitId" };
export type Task = { id: TaskId; title: string; day: SofiaDate; done: boolean };
export type Habit = { id: HabitId; name: string; doneDays: readonly SofiaDate[] };
export type Timer =
	| { kind: "idle"; taskId: TaskId | null }
	| { kind: "running"; taskId: TaskId; startedAtMs: number; bankedMs: number }
	| { kind: "paused"; taskId: TaskId; bankedMs: number };
export type Session = { taskId: TaskId; endedAtMs: number; minutes: number };
export type AlmanacData = {
	version: 1;
	tasks: readonly Task[];
	habits: readonly Habit[];
	timer: Timer;
	sessions: readonly Session[];
};
export const emptyData: AlmanacData;
export function parseData(json: unknown): AlmanacData | undefined; // migrates older versions when they exist

// src/platform/http.ts
export function getJson(url: string, timeoutMs?: number): Promise<unknown | undefined>; // undefined on error, non-2xx, or timeout (8000 ms)

// src/platform/storage.ts
export const STORAGE_KEY = "almanac";
export function readRaw(): string | null;
export function writeRaw(value: string): void;
export function backupRaw(value: string, nowMs: number): void; // writes "almanac.backup.<nowMs>"
export function onExternalChange(listener: () => void): () => void; // the storage event

// src/ui/remote.ts
export type Remote<T> = { status: "loading" } | { status: "ok"; value: T } | { status: "failed" };
```

`getJson` uses `AbortController` with `setTimeout`, not `AbortSignal.timeout`, so the mocked clock controls the timeout. Parsers live in `domain` as pure functions over `unknown`, so Vitest runs them on the fixture files.

### Lint rules

`eslint.config.mjs` copies Latinizator's file: `eslint-config-next/core-web-vitals`, `eslint-plugin-boundaries` with the v7 `policies` key, and two core rules.

| From | May import |
|------|------------|
| `app` | `app`, `ui` |
| `ui` | `ui`, `platform`, `domain` |
| `platform` | `platform` |
| `domain` | `domain` |

- `boundaries/no-unknown-files` fails on a file in `src/` outside the four folders.
- `no-restricted-imports` bans package imports in `domain` and `platform`.
- `no-restricted-globals` bans `window`, `document`, `navigator`, `localStorage`, `sessionStorage`, and `fetch` in `domain`. `Intl` and `Date` stay allowed, because the Sofia date needs them.

### Toolchain

Copy Latinizator's pins, then move Next and `eslint-config-next` to 16.5.2 if a throwaway install passes lint, `tsc`, and `next build`. Otherwise keep 16.5.1.

- `"type": "module"` in `package.json`. Next 16 has no `next lint`, so the script is `eslint .`.
- TypeScript `~6.0.3`, ESLint `^9.39.5`, Vitest 5.1.2, Playwright 1.66.0, React 19.3.1.
- `"engines": { "node": ">=24" }`.
- Fonts come from `next/font/google` (`Bricolage_Grotesque` and `Instrument_Sans`), so the built page makes no font request at run time.

### Page text

| Where | Exact text |
|-------|------------|
| `<html>` | `lang="en"` |
| Document title | `Almanac` |
| Brand in the header | `Almanac` |
| View buttons | `Plan`, `Habits`, `Focus`, with `aria-pressed="true"` on the current one |
| Header weather | `Sofia, 1° and cloudy` (rounded current °C and condition). `Sofia` while loading or after a failure |
| Plan `h1` | `Week of 21 December` (today's date) |
| Plan subtitle | `Monday 21 December.` |
| Column weekday | `Mon` to `Sun`. Today's column says `Today` |
| Column forecast | `Cloudy, -1° to 6°`. Condition words are `Clear`, `Cloudy`, `Rain`, and `Snow` |
| Forecast failure | `Forecast unavailable` in one `role="status"` line above the columns |
| Carried-over task | `Carried over` under the title |
| Habits and Focus `h1` | `Habits`, `Focus` |
| Plan habits panel heading | `Habits, last four weeks` |
| Streak | `6 day streak` |
| Focus summary | `2 sessions today, 50 min`, `1 session today, 25 min`, or `No sessions today` |
| Timer buttons | `Start`, `Pause`, `Reset`, `Finish task` |
| Quote | `“Well begun is half done.” Aristotle` |

The design's `h1` reads `Christmas week` and its subtitle writes a weather summary. Generating that text is a feature beyond section 2, so the plan uses the date. See [Needs the user](#needs-the-user).

### Behavior rules

**Week and forecast.** Columns map forecast days by date, not by index. A day with no forecast, or with a WMO code outside the four ranges, shows no condition, no temperatures, and a white fill. Fills follow the design: clear `#F9DE9B`, cloudy `#D5DEE9`, rain `#6A7B93` with white text, and snow `#EDF3FA` with `#B9CBE2` dots.

**Holidays.** The page fetches each year that the week touches, one request per year. A failed year shows no labels for its days. Each holiday on a day gets its own label.

**Tasks.**

1. Each column has an add field. Enter adds the task to that day. An empty title adds nothing.
2. A task has a checkbox labelled with its title, a `Move to day` select listing the 7 days, and a `Delete` button. Delete asks no confirmation.
3. Drag a task onto another column to move it there. Moving sets `day`.
4. A task with `day` before today and `done: false` shows in today's column with `Carried over`. Its stored `day` does not change.
5. Ticking a carried-over task sets `day` to today and `done` to `true`, so it stays visible in today's column.
6. Done tasks from past days do not show.

**Saved data.**

1. All saved data lives under the key `almanac` as `AlmanacData` JSON.
2. If the key holds text that `parseData` rejects, the page copies it to `almanac.backup.<epoch ms>` before its first write, then starts from `emptyData`. Saved text is never dropped without a copy.
3. Each change is a read, a pure function, and a write. The `storage` event makes other tabs reread.

**Focus timer.**

1. A session is 25 minutes. The task picker lists every unfinished task in the week, carried-over tasks included. The picker is disabled while the timer runs or is paused.
2. `Start` moves idle or paused to running. `Pause` moves running to paused. `Reset` moves to idle with the same task and records nothing. `Finish task` records a session of the whole elapsed minutes if at least 1, ticks the task done, and moves to idle with no task.
3. Elapsed time is `bankedMs` plus `now - startedAtMs` while running. Nothing counts ticks, so a background tab and a reload keep correct time.
4. When elapsed reaches 25 minutes, the page records a 25-minute session that ended at `startedAtMs + 25 min - bankedMs`, and the timer goes idle with the same task. This runs on load too, so a session that ended while the tab was closed is recorded once. Completion reads the stored timer first, so two tabs record one session.
5. When the timer's task no longer exists, `focus.ts` reads the timer as idle with no task. So deleting a task needs no change in `tasks.ts`.
6. Today's sessions are those whose `endedAtMs` falls on today's Sofia date.

**Habits.**

1. Add a habit by name. `Delete` removes it with no confirmation.
2. Each habit shows 28 cells, oldest on the left and today on the right. Each cell is a toggle button with `aria-pressed` and a label such as `Run, Mon 21 December`.
3. The streak counts consecutive done days back from today if today is done, otherwise back from yesterday. Otherwise it is 0.
4. Days older than 28 days stay in storage and are never shown.

**Plan view panels.** The design shows a Focus panel and a Habits panel under the week. The Focus panel shows the timer, the progress bar, the task, the summary, `Start` or `Pause`, and `Finish task`. With no task chosen it shows a `Choose a task` button that opens the Focus view. The Habits panel shows every habit's grid and streak, and its cells toggle. Adding and deleting habits happens only in the Habits view. The quote sits in the Habits panel header, as in the design.

**Quote.** `quoteOfDay` picks index `days since 1970-01-01 of the Sofia date, modulo the list length`.

**Failures.** Each API has its own `Remote` state. Nothing waits on another API. A loading or failed API never blocks tasks, habits, or the timer.

**Reduced motion.** A global rule under `prefers-reduced-motion: reduce` sets every animation and transition to none.

### Fixtures and stubs

- `fixtures/open-meteo/2026-12-21.json`: the week of 21 to 27 December 2026 with codes `3, 71, 73, 0, 1, 2, 61`, so the columns read cloudy, snow, snow, clear, clear, cloudy, rain, as in the design. Current code 3.
- `fixtures/open-meteo/2026-12-26.json`: the week of 26 December 2026 to 1 January 2027.
- `fixtures/nager/2026.json` and `fixtures/nager/2027.json`: real responses captured from Nager.Date.
- `fixtures/dummyjson/quotes.json`: 5 real quotes in the real response shape.
- `fixtures/scenarios.json` names each setup once. Each scenario has a clock time and a response per API: a fixture file, `fail` (HTTP 500), or `hang` (no answer).

| Scenario | Clock (Sofia) | Used for |
|----------|---------------|----------|
| `christmas-week` | 2026-12-21 09:00 | All four conditions, three holiday labels |
| `new-year-week` | 2026-12-26 09:00 | Holidays of 2026 and 2027 in one week |
| `before-midnight` | 2026-12-21 23:59:30 | Today and carry-over roll over at midnight |

`tests/support/stub-apis.mjs` is plain JavaScript, so both Playwright specs and the verify skill's drive scripts import it. `stubApis(page, scenario, overrides)` installs the clock, answers the three API hosts from the scenario, and aborts every other external request. An aborted request counts as a test failure.

### Verify commands

| Command | Runs |
|---------|------|
| `npm test` | Vitest |
| `npm run e2e` | Playwright against a local `next build && next start` on port 3417, four profiles |
| `npm run verify` | `eslint .`, `tsc --noEmit`, `npm test`, `npm run build`, `npm run e2e` |
| `npm run verify:live -- <url>` | `scripts/verify-live.mjs` against a deployed URL with the real APIs, in Chromium and WebKit (PR3) |

A fresh checkout runs `npm ci` and `npx playwright install chromium webkit` first.

### Live boxes

- Every live box from PR2 on follows `.claude/skills/verify-almanac/`, created in PR1. It launches the production build on a port it owns, drives the four profiles, saves evidence, and cleans up.
- Evidence goes to `artifacts/verify/<pr>/`, which git ignores. Each drive saves a screenshot per profile, so every UI PR has desktop and phone screenshots. The PR body quotes the observed values, so the manager does not need the local files.
- Each PR that adds a feature runs `/pstack:maintain-verification-skill` to add `features/<feature>.md` and a drive recipe in `scripts/drives/<feature>.mjs`. One file per feature lets parallel PRs avoid editing the same file.
- Console errors and uncaught page errors fail every live box.

### Look checks

PR2 adds `tests/e2e/look.spec.ts`. Its checks walk every view and every focusable element, so features added later are covered with no edit.

- **Phone.** At 390 px wide, `document.documentElement.scrollWidth` is at most 390, and every button, input, and select has a nonzero size and scrolls into view.
- **Keyboard.** Tab reaches every interactive element, and each focused element shows an outline at least 2 px wide.
- **Reduced motion.** With `reducedMotion: "reduce"`, every element's computed `transition-duration` and `animation-duration` is `0s` and `document.getAnimations()` is empty after an interaction.
- **Tokens.** At 1280 px, the page background is `rgb(230, 236, 243)`, `document.fonts.check` passes for both families, and today's column has the inset outline.

### Perf rule for every PR

Every perf box includes this probe. `tests/e2e/perf.spec.ts` (PR1) loads `/` in Desktop Chrome and sums the gzipped size of every script response. Measure `main` first, then the branch. Fail above 190,000 bytes, or above `main` plus 25,000 bytes. Latinizator's near-empty page measured 137,219 bytes on the same toolchain. Each PR's perf box adds its own metric below.

## PR1: foundation

**Depends on**

- [x] Nothing. Branch from local `main`.

**Files**

- [x] `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `.gitignore`, `README.md`
- [x] `src/app/layout.tsx`, `src/app/page.tsx`
- [x] `src/domain/README.md`, `src/platform/README.md`, `src/ui/README.md`, each stating its import rule
- [x] `tests/architecture.test.ts`, `tests/e2e/smoke.spec.ts`, `tests/e2e/perf.spec.ts`
- [x] `.claude/skills/verify-almanac/` (written by the skill below)

**Change**

- [x] Run the **architect** skill against [Folder structure](#folder-structure) and [Data shapes](#data-shapes), and create the four folders.
- [x] Set up Next.js, the [lint rules](#lint-rules), Vitest, Playwright with the four profiles, and `npm run verify`.
- [x] The page is the first runnable thing, so run `/pstack:create-verification-skill`. It writes `.claude/skills/verify-almanac/` with Launch, Doctor, Drive, Evidence, Cleanup, and `features/`. Launch builds and starts the production server on a port it owns, default 3418, and stops only that process. `drive.mjs` loads its recipe from `scripts/drives/<feature>.mjs`. `features/README.md` and `SKILL.md` say "one file per feature" and list no feature names, and `drive.mjs --feature` accepts any file in `scripts/drives/`.

**Result**

- [x] A local page with `lang="en"` and title `Almanac` shows the `h1` `Almanac`.

**Unit**

- [x] `npm run verify` exits 0 from a fresh `npm ci`.
- [x] `tests/architecture.test.ts` writes temporary probe files, lints them, and removes them. It expects an error for each of these: `domain` imports `ui`, `domain` imports `react`, `domain` reads `window`, `domain` reads `localStorage`, `domain` calls `fetch`, `platform` imports `ui`, `platform` imports `react`, `app` imports `platform`, `app` imports `domain`, and a file in `src/` outside the four folders. It expects no error for `ui` importing `domain` and `platform`, `app` importing `ui`, and `domain` using `Intl.DateTimeFormat`.

**Live**

- [x] Follow `verify-almanac` end to end: Launch, Doctor, Drive the `page` feature, Cleanup. Pass when all four profiles show the `h1`, the title, and `lang="en"` with no console errors, the port is free afterwards, and the evidence files still exist.

**Perf**

- [x] Script bytes per [the rule](#perf-rule-for-every-pr). Baseline: none, `main` has no app. Record the PR1 number in the PR body.

## PR2: the week

**Depends on**

- [x] PR1 merged.

**Files**

- [x] `src/domain/dates.ts`, `src/ui/App.tsx`, `src/ui/Header.tsx`, `src/ui/useNow.ts`, `src/ui/global.css`
- [x] `src/ui/plan/PlanView.tsx`, `src/ui/plan/DayColumn.tsx`
- [x] `src/ui/habits/HabitsView.tsx`, `src/ui/habits/HabitsPanel.tsx`, `src/ui/focus/FocusView.tsx`, `src/ui/focus/FocusPanel.tsx`. The views render their `h1` only and the panels render nothing. PR6 and PR7 fill them in.
- [x] `src/app/layout.tsx` (fonts, CSS), `src/app/page.tsx`
- [x] `fixtures/scenarios.json` (clocks only), `tests/support/stub-apis.mjs`
- [x] `tests/dates.test.ts`, `tests/e2e/week.spec.ts`, `tests/e2e/look.spec.ts`
- [x] `.claude/skills/verify-almanac/` (`features/week.md`, `scripts/drives/week.mjs`, scenario support in Drive)

**Change**

- [x] Add the header, the three view buttons, the Plan `h1` and subtitle, and 7 day columns per [Page text](#page-text), with the design's fonts, colors, and layout. Columns have a white fill until PR3. Add the reduced-motion rule and the [look checks](#look-checks).

**Result**

- [x] The Plan view shows today and the next 6 days by Sofia time, with today outlined and labelled `Today`. The view buttons switch views.

**Unit**

- [x] `tests/dates.test.ts`: `sofiaDate` gives `2026-12-21` for `2026-12-20T22:30Z` (00:30 in Sofia) and `2026-12-20` for `2026-12-20T21:30Z`. `weekFrom` crosses a month and a year end. A week across the October 2026 clock change has 7 distinct dates.
- [x] `npm run verify` exits 0.

**Live** (with `verify-almanac`, local production build, four profiles)

- [x] Scenario `christmas-week`. Pass when the columns read `Today 21`, `Tue 22`, `Wed 23`, `Thu 24`, `Fri 25`, `Sat 26`, `Sun 27`, only the first has the outline, and the `h1` reads `Week of 21 December`.
- [x] Scenario `before-midnight`, then fast-forward 1 minute. Pass when the first column becomes `Today 22` with no reload.
- [x] Click `Habits`, then `Focus`, then `Plan` with the mouse, then again with Tab and Enter. Pass when each view's `h1` shows and only the current button has `aria-pressed="true"`.
- [x] Pass when `look.spec.ts` passes in all four profiles.

**Live** (after merge, against the live URL)

- [ ] Drive `week` with `--url <live url>` and the real clock. Pass when 7 columns show and the first reads `Today` with today's Sofia date.

**Perf**

- [x] Script bytes per [the rule](#perf-rule-for-every-pr).
- [x] Metric: time from navigation start until 7 columns are visible, median of 5 loads in Desktop Chrome. Baseline: `main` has no columns, so record the first number. Fail above 1,000 ms.

## PR3: Sofia forecast

**Depends on**

- [x] PR2 merged.

**Files**

- [x] `src/domain/weather.ts`, `src/platform/http.ts`, `src/ui/remote.ts`, `src/ui/useForecast.ts`
- [x] `src/ui/Header.tsx`, `src/ui/plan/PlanView.tsx`, `src/ui/plan/DayColumn.tsx`
- [x] `fixtures/open-meteo/2026-12-21.json`, `fixtures/open-meteo/2026-12-26.json`, `fixtures/scenarios.json`
- [x] `tests/weather.test.ts`, `tests/http.test.ts`, `tests/e2e/forecast.spec.ts`
- [x] `scripts/verify-live.mjs`, `package.json` (`verify:live`)
- [x] `.claude/skills/verify-almanac/` (`features/forecast.md`, `scripts/drives/forecast.mjs`, Live target section)

**Change**

- [x] Fetch the forecast once per load with the URL from PROJECT.md section 6, and show it in the header and each column per [Behavior rules](#behavior-rules). Add `npm run verify:live -- <url>`.

**Result**

- [x] Each column shows its condition icon, words, and temperatures with the matching fill. The header shows the current temperature and condition.

**Unit**

- [x] `tests/weather.test.ts`: every code from 0 to 99 maps per PROJECT.md section 6. Codes 0 and 1 give clear. Codes 2, 3, 45, and 48 give cloudy. Codes 51 to 67, 80 to 82, and 95 to 99 give rain. Codes 71 to 77, 85, and 86 give snow. Every other code gives `undefined`. `parseForecast` reads both fixtures and rejects a body with a missing `daily.time`.
- [x] `tests/http.test.ts`: `getJson` returns `undefined` for a 500, for invalid JSON, for a network error, and after 8,000 ms of no answer with fake timers.
- [x] `npm run verify` exits 0.

**Live** (with `verify-almanac`, local production build, four profiles)

- [x] Scenario `christmas-week`. Pass when the columns show `Cloudy`, `Snow`, `Snow`, `Clear`, `Clear`, `Cloudy`, `Rain` with the fixture temperatures, each fill's computed color matches [Behavior rules](#behavior-rules), and the header reads `Sofia, <t>° and cloudy` with the fixture's current temperature.
- [x] Forecast `fail`. Pass when 7 columns show with no condition, exactly one `Forecast unavailable` line shows, and the header reads `Sofia`.
- [x] Forecast `hang`, then fast-forward 9 seconds. Pass when the columns show before the fast-forward and `Forecast unavailable` shows after it.

**Live** (after merge, against the live URL)

- [ ] `gh api repos/KrisGosp/almanac/commits/<merge sha>/status` reports `success` for the Vercel deploy, so the check does not run against an old deploy.
- [ ] `npm run verify:live -- <url>` exits 0. In Chromium and WebKit with the real APIs, it checks 7 columns, each with a condition word and two temperatures, a header that matches `Sofia, -?\d+° and (clear|cloudy|rain|snow)`, and no console errors. It saves a desktop and a phone screenshot per engine.

**Perf**

- [x] Script bytes per [the rule](#perf-rule-for-every-pr).
- [x] Rerun the PR2 column probe on `main`, then on the branch with the forecast stub. Fail above 1,000 ms. Fail if a load makes more than one Open-Meteo request.

## PR4: holiday labels

**Depends on**

- [x] PR3 merged.

**Files**

- [x] `src/domain/holidays.ts`, `src/ui/useHolidays.ts`, `src/ui/plan/DayColumn.tsx`, `src/ui/plan/PlanView.tsx`
- [x] `fixtures/nager/2026.json`, `fixtures/nager/2027.json`, `fixtures/scenarios.json`
- [x] `tests/holidays.test.ts`, `tests/e2e/holidays.spec.ts`, `scripts/verify-live.mjs`
- [x] `.claude/skills/verify-almanac/` (`features/holidays.md`, `scripts/drives/holidays.mjs`)

**Change**

- [x] Fetch Nager.Date for each year the week touches and label each holiday on its day per [Behavior rules](#behavior-rules). Extend `verify:live` with the holiday check.

**Result**

- [x] Christmas week shows `Christmas Eve`, `Christmas Day`, and `Second day of Christmas` on their columns.

**Unit**

- [x] `tests/holidays.test.ts`: `yearsOf` gives `[2026]` for the week of 21 December 2026 and `[2026, 2027]` for the week of 26 December 2026. With both fixtures, the week of 26 December 2026 gives `Second day of Christmas` on 26 December and `New Year's Day` on 1 January 2027. `holidayNames` gives two names for `2027-05-01`. `parseHolidays` rejects a body that is not an array.
- [x] `npm run verify` exits 0.

**Live** (with `verify-almanac`, local production build, four profiles)

- [x] Scenario `christmas-week`. Pass when exactly three labels show, on Thu 24, Fri 25, and Sat 26, with the Nager names.
- [x] Scenario `new-year-week`. Pass when `Second day of Christmas` shows on 26 and `New Year's Day` shows on 1, and the page made one request for 2026 and one for 2027.
- [x] Holidays `fail` for both years. Pass when no label shows and the forecast still shows.

**Live** (after merge, against the live URL)

- [ ] Check the deploy status as in PR3.
- [ ] `npm run verify:live -- <url>` exits 0. It now also fetches Nager.Date for the week's years and expects a label for every holiday in the week. When 24, 25, or 26 December 2026 is in the week, it names them in its output.

**Perf**

- [x] Script bytes per [the rule](#perf-rule-for-every-pr).
- [x] Metric: Nager.Date requests per load. Fail above the number of years in the week.

## PR5: saved data and tasks

**Depends on**

- [ ] PR4 merged.

**Files**

- [ ] `src/domain/data.ts`, `src/domain/tasks.ts`, `src/platform/storage.ts`, `src/ui/useAlmanac.ts`
- [ ] `src/ui/plan/DayColumn.tsx`, `src/ui/plan/TaskItem.tsx`, `src/ui/plan/AddTask.tsx`, `src/ui/plan/PlanView.tsx`
- [ ] `fixtures/scenarios.json` (saved-data presets)
- [ ] `tests/data.test.ts`, `tests/tasks.test.ts`, `tests/e2e/tasks.spec.ts`, `tests/e2e/saved.spec.ts`
- [ ] `.claude/skills/verify-almanac/` (`features/tasks.md`, `scripts/drives/tasks.mjs`, a way to preset localStorage)

**Change**

- [ ] Add the whole version 1 `AlmanacData` shape and the store per [Data shapes](#data-shapes), and the task rules per [Behavior rules](#behavior-rules).

**Result**

- [ ] You can add, tick, untick, delete, and move tasks, and they survive a reload and a browser restart.

**Unit**

- [ ] `tests/tasks.test.ts`: with today `2026-12-21`, an unfinished task on `2026-12-19` shows in today's column as carried over. A done task on `2026-12-19` shows nowhere. Ticking the carried-over task sets `day` to `2026-12-21`. Moving sets `day`. An empty title adds nothing.
- [ ] `tests/data.test.ts`: `parseData` accepts `emptyData` and a full example, and rejects a wrong version, a task with no id, and a non-object. `parseData(JSON.parse(JSON.stringify(x)))` equals `x`.
- [ ] `npm run verify` exits 0.

**Live** (with `verify-almanac`, local production build, four profiles)

- [ ] Scenario `christmas-week`. Add `Buy the tree` to Tue with the keyboard. Tick it, untick it, move it to Thu with `Move to day`, then delete it. Pass when each step shows in the page and in the parsed `almanac` key.
- [ ] Desktop Chrome and Desktop Safari: drag a task from Mon to Sat. Pass when it shows under Sat and its stored `day` is `2026-12-26`.
- [ ] Add three tasks, reload. Pass when all three show. Then close the browser and reopen it with the same persistent profile (`launchPersistentContext`). Pass when all three still show.
- [ ] Scenario `before-midnight` with an unfinished task on today. Fast-forward 1 minute. Pass when the task shows under the new `Today` with `Carried over`.
- [ ] Preset `almanac` to `{not json`. Load, add a task. Pass when `almanac.backup.<ms>` holds `{not json` and `almanac` holds the new task.
- [ ] Open two pages in one context. Add a task in each. Pass when both pages show both tasks and the key holds both.
- [ ] All three APIs `fail`. Pass when adding, ticking, and moving a task still work.

**Live** (after merge, against the live URL)

- [ ] Check the deploy status as in PR3, then run `npm run verify:live -- <url>`. Pass when it exits 0.
- [ ] Drive `tasks` with `--url <live url>`: add a task, reload. Pass when the task is still there. The drive deletes it afterwards.

**Perf**

- [ ] Script bytes per [the rule](#perf-rule-for-every-pr).
- [ ] Metric: time from Enter to the new task in the column, with 200 tasks preset, measured by an in-page timer over 20 adds. Baseline: `main` has no tasks, so record the first number. Fail if any add exceeds 100 ms.

## PR6: habits

**Depends on**

- [ ] PR5 merged.

**Files**

- [ ] `src/domain/habits.ts`
- [ ] `src/ui/habits/HabitsView.tsx`, `src/ui/habits/HabitsPanel.tsx`, `src/ui/habits/HabitGrid.tsx`
- [ ] `tests/habits.test.ts`, `tests/e2e/habits.spec.ts`
- [ ] `.claude/skills/verify-almanac/` (`features/habits.md`, `scripts/drives/habits.mjs`)

**Change**

- [ ] Add the Habits view and the Plan Habits panel per [Behavior rules](#behavior-rules).

**Result**

- [ ] You can add and delete a habit, tick any of the last 28 days, and see the streak.

**Unit**

- [ ] `tests/habits.test.ts`: with today `2026-12-21`, done days `19, 20, 21` give 3. Done days `19, 20` give 2. Done days `18, 19` give 0. No done days give 0. A streak that crosses a month end counts every day. Toggling a day twice leaves `doneDays` as it was.
- [ ] `npm run verify` exits 0.

**Live** (with `verify-almanac`, local production build, four profiles)

- [ ] Scenario `christmas-week`, Habits view. Add `Run`. Tick 19, 20, and 21 December. Pass when the streak reads `3 day streak` and the three cells have `aria-pressed="true"`.
- [ ] Untick 21 December. Pass when the streak reads `2 day streak`. Reload. Pass when the grid and the streak are unchanged.
- [ ] Plan view. Pass when the panel heading reads `Habits, last four weeks`, the grid matches the Habits view, and ticking a cell there updates the Habits view.
- [ ] Delete `Run`. Pass when it is gone from both views and from the stored data.

**Live** (after merge, against the live URL)

- [ ] Check the deploy status as in PR3, then run `npm run verify:live -- <url>`. Pass when it exits 0.

**Perf**

- [ ] Script bytes per [the rule](#perf-rule-for-every-pr).
- [ ] Metric: time from a cell click until its `aria-pressed` changes, with 10 habits preset, over 20 clicks. Baseline: `main` has no grid, so record the first number. Fail if any click exceeds 100 ms.

## PR7: focus timer

**Depends on**

- [ ] PR5 merged.

**Files**

- [ ] `src/domain/focus.ts`
- [ ] `src/ui/focus/FocusView.tsx`, `src/ui/focus/FocusPanel.tsx`, `src/ui/focus/useTimer.ts`
- [ ] `tests/focus.test.ts`, `tests/e2e/focus.spec.ts`
- [ ] `.claude/skills/verify-almanac/` (`features/focus.md`, `scripts/drives/focus.mjs`)

**Change**

- [ ] Add the Focus view and the Plan Focus panel per [Behavior rules](#behavior-rules).

**Result**

- [ ] You can run a 25-minute timer for a task, pause it, reset it, and finish the task, and the view counts today's sessions.

**Unit**

- [ ] `tests/focus.test.ts`: Start at 0, pause at 10 minutes, wait 1 hour, start again, check at 5 more minutes. Pass when remaining is 10 minutes. Serialize the running state, parse it back, and check 3 minutes later. Pass when remaining is 7 minutes. Completion at 25 minutes records one session of 25 minutes with the right `endedAtMs`, and applying completion twice still gives one session. Finish at 12 minutes 40 seconds records 12 minutes and ticks the task. Finish at 30 seconds records nothing and ticks the task. Reset records nothing. A session that ends at 23:50 on 20 December counts for 20 December, not 21.
- [ ] `npm run verify` exits 0.

**Live** (with `verify-almanac`, local production build, four profiles, mocked clock)

- [ ] Scenario `christmas-week` with a task `Send Christmas cards`. Focus view, choose it, `Start`. Fast-forward 6:18. Pass when the timer reads `18:42`. `Pause`, fast-forward 10:00. Pass when it still reads `18:42`.
- [ ] `Start`, fast-forward 2:00, reload. Pass when the timer reads `16:42` and runs.
- [ ] Hide the page (emulate `visibilitychange` to hidden), fast-forward 20:00, show it. Pass when the timer is idle at `25:00` and the summary reads `1 session today, 25 min`.
- [ ] `Start`, fast-forward 3:00, `Reset`. Pass when the timer reads `25:00` and the summary is unchanged.
- [ ] `Start`, fast-forward 12:40, `Finish task`. Pass when the task is ticked in the Plan view and the summary reads `2 sessions today, 37 min`.
- [ ] Plan view. Pass when the Focus panel shows the same timer and summary as the Focus view, and `Start` there starts it.
- [ ] Delete the chosen task while the timer runs. Pass when the timer goes idle with no task and no session is added.

**Live** (after merge, against the live URL)

- [ ] Check the deploy status as in PR3, then run `npm run verify:live -- <url>`. Pass when it exits 0.

**Perf**

- [ ] Script bytes per [the rule](#perf-rule-for-every-pr).
- [ ] Metric: largest gap between the shown time and `25:00` minus the real elapsed time, sampled every second for 60 seconds with the real clock in Desktop Chrome. Baseline: `main` has no timer, so record the first number. Fail above 1 second.

## PR8: quote of the day

**Depends on**

- [ ] PR6 merged.

**Files**

- [ ] `src/domain/quote.ts`, `src/ui/useQuote.ts`, `src/ui/habits/HabitsPanel.tsx`
- [ ] `fixtures/dummyjson/quotes.json`, `fixtures/scenarios.json`
- [ ] `tests/quote.test.ts`, `tests/e2e/quote.spec.ts`, `scripts/verify-live.mjs`
- [ ] `.claude/skills/verify-almanac/` (`features/quote.md`, `scripts/drives/quote.mjs`)

**Change**

- [ ] Fetch the quotes once per load and show the day's quote in the Plan Habits panel header per [Behavior rules](#behavior-rules).

**Result**

- [ ] The Plan view shows a quote and its author that stay the same all day and change the next day.

**Unit**

- [ ] `tests/quote.test.ts`: with the 5-quote fixture, 09:00 and 23:59 Sofia on 21 December give the same quote, 00:00 on 22 December gives the next one, and the index wraps after 5 days. An empty list gives `undefined`. `parseQuotes` rejects a body with no `quotes` array.
- [ ] `npm run verify` exits 0.

**Live** (with `verify-almanac`, local production build, four profiles)

- [ ] Scenario `christmas-week`. Pass when the quote and author equal the fixture quote that `quoteOfDay` picks for `2026-12-21`.
- [ ] Reload. Pass when the quote is unchanged. Scenario `before-midnight`, fast-forward 1 minute. Pass when the quote changes to the next fixture quote.
- [ ] Quotes `fail`. Pass when no quote line shows and the habits panel still shows.
- [ ] All three APIs `fail` together, then all three `hang`. Pass each time when tasks, habits, and the timer work, and the page shows 7 columns.

**Live** (after merge, against the live URL)

- [ ] Check the deploy status as in PR3.
- [ ] `npm run verify:live -- <url>` exits 0. It now also checks that a quote and an author show.
- [ ] Drive every feature in `verify-almanac` with `--url <live url>` and save desktop and phone screenshots of the Plan, Habits, and Focus views. This closes section 2 item 10.

**Perf**

- [ ] Script bytes per [the rule](#perf-rule-for-every-pr).
- [ ] Metric: gzipped bytes of the quote response per load. Baseline: 61,164 bytes, measured on 2026-12-16. Fail above 100,000 bytes or more than one request per load.
- [ ] Rerun the PR2 column probe with the quote route held. Fail above 1,000 ms.

## Kept out

- Out of scope in PROJECT.md: accounts, sync, any database or server storage, other locations or countries, other languages, and an installable app.
- The "Later" list in PROJECT.md section 4: quick add, notifications, recurring tasks, export, a time-of-day background, a month view, and city choice.
- Logged, not fixed: visual polish beyond the design, API rate limits and outages beyond the failure states, more tasks than fit a column, use from other time zones, and data older than 28 days.
- Also logged, not fixed: the generated week title and weather summary from the design, undo for deletes, one tab stop per habit cell instead of arrow-key navigation, a quote that changes mid-day if DummyJSON changes its list length, and a full localStorage quota.
- No CI workflow. Agents run `npm run verify`. Vercel builds on push.

## Unproven after the MVP

- Real phones and real desktop Safari are never tested. WebKit and device emulation stand in.
- Drag and drop on a touch screen is not tested. The day picker is the phone path.
- The timer's background accuracy is proven with a mocked clock and a 60-second real sample, not with a real tab left in the background for 25 minutes.
- The design match is proven by tokens and screenshots. No check compares pixels with the canvas.
- Two tabs writing in the same millisecond are not tested. Each write is one synchronous read and write, so the window is small but not zero.

## Needs the user

Nothing here blocks PR1.

1. After PR1 merges, connect Vercel (vercel.com/new, import KrisGosp/almanac, framework Next.js) and give the manager the production URL. PR2 and later after-merge boxes wait for it.
2. After PR8, use the page for a few days and tell the manager what feels wrong.
3. Optional calls the plan made for you. Say so if you want otherwise.
	- The Plan `h1` shows `Week of 21 December` instead of a generated title such as `Christmas week` with a weather summary.
	- The quote shows only in the Plan view, in the habits panel header, as in the design.
	- Adding and deleting habits happens only in the Habits view. The Plan panel only ticks cells.
	- A focus session that runs out records 25 minutes. `Finish task` records the whole minutes elapsed if at least 1.
