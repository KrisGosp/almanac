# PR4 report: holiday labels

**Goal.** Each Sofia week column shows the Bulgarian public holidays on its day, with the English Nager.Date names, fetched once per year the week touches. A failed or hung Nager.Date shows no label and leaves the forecast and columns alone. `npm run verify:live` checks the week's holidays.

This is a resumed session. An earlier one was killed with the work uncommitted. I read it against PR4 and kept it. Missing were `scripts/verify-live.mjs` and the `verify-almanac` holiday recipe and drive, which I wrote.

## Evidence

| Box | Result |
|---|---|
| Unit: `npm run verify` | exit 0. Vitest includes `tests/holidays.test.ts`. Playwright 76 passed, 8 skipped (stub and perf tests run in fewer profiles, as before). |
| Live, `christmas-week`, four profiles | `drive.mjs --pr pr4 --feature holidays`: exactly 3 labels on Thu 24, Fri 25, Sat 26 (`Christmas Eve`, `Christmas Day`, `Second day of Christmas`), one request for 2026. RESULT PASS. |
| Live, `new-year-week`, four profiles | `Second day of Christmas` on 26, `New Year's Day` on 1, one request for 2026 and one for 2027. |
| Live, both years `fail` (and `hang`) | No label, 7 forecast lines stay, no status line, no console errors. Hang checked after a 9 s clock jump. |
| `verify:live` rehearsal | Run against the local production build on the real clock and real APIs. All four profiles PASS the new check and it printed the three Christmas names. RESULT PASS. |
| Perf: bytes | 139,448 gzipped over 6 scripts. `main` (PR3 merge) was 139,136, so +312. Limit 164,136. |
| Perf: requests | Nager.Date requests per load 1, 1, 1, 1, 1, limit 1 (one year in the mocked week). |

The `verify:live` check fetches Nager.Date itself from Node and compares each column's `.holiday` labels with it. It imports nothing from `src/`.

## Files outside PR4's file list

Every file in `git diff --name-only main...HEAD` not named in PR4's list:

- `src/ui/global.css`: the `.holiday` label style (the plan lists no CSS file).
- `tests/support/stub-apis.mjs` and `tests/support/stub-apis.d.mts`: let a scenario give Nager.Date a response per year, so a test can fail one year and not the other.
- `tests/e2e/perf.spec.ts`: adds the Nager.Date requests-per-load metric and stubs Nager.Date so the probe stays offline.
- `.claude/skills/verify-almanac/SKILL.md`: its Live target section lists the checks `verify:live` runs, now with the holiday check.
- `docs/PLAN.md`: ticks PR4's boxes.
- `docs/reports/PR4.md`: this report.

## Not done

- The two after-merge Live boxes stay unticked: there is no production URL.
- Out of scope and untouched: forecast behaviour (no optional `nowCondition`, no retry), saved data, habits, timer, quote, Vercel. Issue-list items were not fixed.

## Decisions

- Failure handling is "no label": `getJson` already times out at 8 s and returns `undefined`, and `parseHolidays` rejects a bad body, so a failing year adds nothing. No status line, since the spec asks for silence.
- One request per year per page life: a module-level cache of promises, as the forecast does. A failed year is therefore not retried until reload (same as the forecast).
- Labels render in Nager.Date source order, so `2027-05-01` shows two labels.

## Needs the user

Nothing.
