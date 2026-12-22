# PR2 report: the week

The goal was the week view: the header, the Plan, Habits and Focus buttons, the Plan h1 and subtitle, and 7 dated day columns from today by Sofia time, with today outlined and labelled Today. It had to use design A's fonts, colours and layout, with the reduced-motion rule and the look checks. PR2 is open at https://github.com/KrisGosp/almanac/pull/2 and is not merged. 19 of PR2's 20 boxes in `docs/PLAN.md` are ticked. The after-merge Live box is left open for the manager.

| Item | Value |
|------|-------|
| Branch | `pr2-week`, from `1a0d9b4` |
| PR | #2 |
| Head commit (verified) | `d35d45c` |
| Evidence files | `/Users/krisgospodinov/code/almanac/artifacts/verify/pr2/` and `artifacts/verify/pr2-url/` (git-ignored) |

Two commits sit on top of `d35d45c`. One ticks the boxes in `docs/PLAN.md` and the other adds this report. Neither changes code.

## What you get

- The Plan view shows `Week of 21 December`, then `Monday 21 December.`, then 7 white columns. The first column has the ink inset outline, a yellow `Today` tag, then `Mon` and `21`.
- The columns roll over at Sofia midnight without a reload.
- The Habits and Focus views show only their h1, and the panels render nothing, as the plan says.
- The header shows `Sofia`. That is the no-forecast state from Page text, and PR3 adds the temperature.
- Every interactive element has a 2 px ink focus ring. With reduced motion on, nothing transitions or animates.

## Evidence (measured at `d35d45c`, rerun by me after the worker's run)

| Box | Result |
|-----|--------|
| Unit: dates | Vitest 23/23. `sofiaDate` gives `2026-12-21` for 22:30Z and `2026-12-20` for 21:30Z. `weekFrom` gives literal arrays across 30 Nov and across New Year. The week from 2026-10-22 across the clock change has 7 distinct dates |
| Unit: `npm run verify` | exit 0. Playwright: 36 passed, 8 skipped. The stub-apis test runs in one desktop profile per engine, and the perf tests run in Desktop Chrome only |
| Live: christmas-week | All 4 profiles observed `{"h1":["Week of 21 December"],"headings":["Today Mon 21","Tue 22","Wed 23","Thu 24","Fri 25","Sat 26","Sun 27"],"current":[0],"outlined":[0],"subtitle":1}` |
| Live: before-midnight | All 4 profiles observed `Today Mon 21`. After `fastForward("01:00")` they observed `{"h1":["Week of 22 December"],"headings":["Today Tue 22",…,"Mon 28"],"reloaded":false}` |
| Live: views | Mouse, then keyboard: Habits, Focus and Plan each observed `{"h1":[<view>],"pressed":[<button>]}` in all 4 profiles |
| Live: look.spec.ts | passes in all 4 profiles: phone at 390 px, keyboard walk with focus rings, reduced motion, tokens at 1280 px |
| Console | `"consoleErrors":[]` in every profile of the `week` and `page` drives. `RESULT PASS` for both |
| Cleanup | `stopped pid 84319; port 3418 is free`. `lsof -iTCP:3418 -sTCP:LISTEN` is empty afterwards |
| Perf: script bytes | 137,617 gzipped over 6 scripts. `main` (`1a0d9b4`), measured first, has 136,439. Limit 161,439 |
| Perf: columns visible | 141, 48, 53, 63, 44 ms after navigation start. Median 53 ms, limit 1,000 ms. Inside `npm run verify` the median was 75 ms |

The `--url` mode is ready for the after-merge box. Against the local server it observed `"headings":["Today Wed 16",…,"Tue 22"]` and `"expectedFirst":"Today Wed 16"` in all 4 profiles, with `RESULT PASS`. The drive works out the expected first column with its own `Intl` call and imports nothing from `src`.

The added script bytes (1,178) are the client components. The server HTML has no columns, so the columns time covers loading the JS, hydrating, and the first client render. The 141 ms first load is a cold start (inferred).

## Choices

- **Date text only on the client.** `useNow` uses `useSyncExternalStore` with a server snapshot of `null`, so the page that is prerendered at build time holds no date. This avoids the hydration mismatch that the manager's issue list warned about. Because the server HTML no longer has an `h1`, Launch and Doctor now wait for `<title>Almanac</title>`.
- **Today tag above the weekday** (condition 1). Every column keeps its weekday and date. The heading reads `Today Mon 21` for a screen reader too.
- **390 px in every profile** (condition 2), set with `page.setViewportSize` in the phone test.
- **Console filter** (condition 3). `consoleErrors(page)` in `tests/support/stub-apis.mjs` skips a console error only when its `location().url` is a request that `stubApis` answered with `fail` or `hang`. Page errors and aborted external requests always count. The specs and `drive.mjs` both use it. `stub-apis.spec.ts` proves both halves. A deliberate 500 from Open-Meteo stays out of the list. A request to `example.com` lands in it as `aborted external request: https://example.com/`.
- **Recipe contract.** A recipe is now `async (ctx) => checks`, and `ctx.open({ scenario, overrides })` gives a fresh page with the clock and stubs in place. One `week` run covers three scenarios and writes one transcript. Later PRs can fail each API through `overrides`.
- **WebKit Tab** (measured). WebKit on macOS skips buttons on Tab unless keyboard navigation is on in System Settings. `AppleKeyboardUIMode` is unset on this Mac, and real Safari behaves the same way. Option+Tab reaches every element. So `tests/support/keyboard.mjs` presses `Alt+Tab` for WebKit on macOS and `Tab` everywhere else. On Linux, WebKit gets plain Tab.
- **Fonts.** In Next 16.5.2, `next/font` keeps the real family names. The h1 computes to `"Bricolage Grotesque"` and the body to `"Instrument Sans"`, and one face of each is `loaded`. The tokens test also rejects a match on the `Fallback` face.
- **A transition on the view buttons** (150 ms colour change). It gives the reduced-motion check real motion to stop.

Each new test was checked by breaking what it guards, then reverting the break (the worker's runs):

| Break | Result |
|-------|--------|
| Remove the reduced-motion rule | Reduced-motion test fails in 4 profiles with `button 0.15s, 0.15s / 0s` |
| Set the focus ring to 1 px | Keyboard test fails with `outlineWidth: 1` |
| `.views { min-width: 420px }` | Phone test fails with `Received: 444` |
| Remove the console filter | Stub test fails with `the server responded with a status of 500` |
| Use UTC instead of Sofia | Both `sofiaDate` tests fail |

## Throughput checkpoint

| Item | Outcome |
|------|---------|
| Blocking first steps | Baseline perf on `main`, then the domain dates and the Launch title change, so every commit stays green |
| Independent workstreams | n/a. The UI, the specs and the drive all depend on the same headings and the same stub module |
| Shared mutable state | `.next/` and ports 3417 and 3418. `npm run verify` and Launch ran one after the other, never at once |
| Smallest safe decomposition | One `opus xhigh` worker with a fixed design, then my own review and rerun of every box |

## Principles that shaped this

- **Foundational Thinking.** I settled the shapes before any code: the `SofiaDate` brand, one `useNow` that is `null` before hydration, and `ctx.open({ scenario })` as the one way a drive gets a stubbed page. The null snapshot is what keeps the build-time date out of the HTML.
- **Laziness Protocol.** The API branch of `stubApis` is a 3-host table and not a framework. There is one `dayParts` formatter. I didn't start a Comment Sicko agent because the diff adds no comments.
- **Test Behavior, Not Implementation.** The specs assert headings, `aria-current`, computed styles and console output, with literal expected strings. The live drive works out today with its own `Intl` call and does not import `src`. Each new test failed when its behavior was broken.
- **Prove It Works.** I reran `npm run verify`, the whole skill, and the perf box at `d35d45c` myself, and looked at the Desktop Chrome and iPhone 14 screenshots.
- **Experience First.** Today keeps its weekday, and its heading reads naturally to a screen reader.
- **Sequence Work into Verifiable Units.** Ten commits, each checked before the next.

## Look at when done

- On today's column the `Today` tag pushes `Mon 21` about 33 px below the other dates.
- On a phone, the design's `min-height: 400px` and the 140 px column basis give two columns per row, 4 rows, and a full-width Sunday. Each empty column is tall. That follows the design.
- The h1 wraps to two lines at 390 px.

## Not done here

- The after-merge Live box. There is no live URL yet. After merge, run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr pr2-live --feature week --url <live url>`.
- No merge, no push to `main`, no Vercel.

## Needs the user

Nothing blocks PR2. The after-merge box still needs the Vercel production URL. Connect Vercel at vercel.com/new: import KrisGosp/almanac and pick framework Next.js.
