# Almanac

One page that holds a week of tasks, the forecast and public holidays of a city you choose for each day, a habit tracker, and a focus timer. See `docs/PROJECT.md` for the goal and `docs/PLAN.md` for the plan.

## Setup

Node 24 or later.

```
npm ci
npx playwright install chromium webkit
```

## Commands

| Command | Runs |
|---------|------|
| `npm run dev` | Next dev server |
| `npm test` | Vitest, including the layer-boundary test |
| `npm run e2e` | Playwright in four profiles (Desktop Chrome, Pixel 7, Desktop Safari, iPhone 14) against `next build && next start` on port 3417. Fails if the port is taken. |
| `npm run verify` | `eslint .`, `tsc --noEmit`, `npm test`, `npm run build`, `npm run e2e` |
| `npm run verify:live -- <url>` | `scripts/verify-live.mjs` against a deployed page with the real clock and APIs, in Chromium and WebKit. Exits 1 if any check fails. Screenshots go to `artifacts/verify-live/`. |

`tests/e2e/perf.spec.ts` sums the gzipped script bytes that `/` loads in Desktop Chrome and fails above 190,000. To compare a branch with `main`, measure `main` first and pass its total, for example `PERF_MAIN_BYTES=136439 npm run e2e`. The spec then also fails above that total plus 25,000. It also loads `/` 5 times with the real clock and fails if the median time from navigation start to 7 visible day columns is above 1,000 ms, or if any load asks Open-Meteo more than once. Both tests answer `https://api.open-meteo.com/**` with the values of `fixtures/open-meteo/2026-12-21.json` on the 7 days that start today in Sofia, so they never call the real API. They use no mocked clock because that would fake `performance.now`. A separate test counts the holiday requests with the mocked clock of `new-year-week`. It fails unless each load asks Nager.Date once for 2026 and once for 2027.

## Layout

| Folder | Holds | May import |
|--------|-------|------------|
| `src/domain/` | pure logic and types | `domain` |
| `src/platform/` | browser edges such as fetch and localStorage | `platform` |
| `src/ui/` | React client components and hooks | `ui`, `platform`, `domain`, packages |
| `src/app/` | Next route and layout | `app`, `ui`, packages |

`eslint.config.mjs` enforces the table, and fails on any file in `src/` outside these folders. `tests/architecture.test.ts` proves it.

## Verify in a browser

To drive the built page in the four profiles and save screenshots, follow `.claude/skills/verify-almanac/SKILL.md`.
