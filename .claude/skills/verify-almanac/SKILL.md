---
name: verify-almanac
description: Launch the Almanac Next.js page as a local production build, drive it in the four Playwright profiles (Desktop Chrome, Pixel 7, Desktop Safari, iPhone 14), and save screenshots, ARIA snapshots and a transcript as proof. Use to prove an Almanac change works in the real page, for a PR's Live box, or when asked to run or screenshot the app.
---

# Verify Almanac

Almanac is one web page at `/`. This skill runs the production build on a port the run owns, drives it in real Chromium and WebKit, and writes evidence under `artifacts/verify/<pr>/` (git-ignored).

All commands run from the repo root. Run every step in order, and run Cleanup even when a step fails.

Prerequisites, once per checkout: `npm ci` and `npx playwright install chromium webkit`.

## Launch

```
node .claude/skills/verify-almanac/scripts/launch.mjs [--port 3418]
```

- Refuses with exit 1 if this run already has a live server recorded, or if anything holds the port. It never reuses a server it did not start. Pick another `--port` instead of stopping someone else's process.
- Runs `next build`, then starts `next start --hostname 127.0.0.1 --port <port>` detached, with output in `.verify/server.log`.
- Records `{ pid, port, url, head, buildId, log, startedAt }` in `.verify/server.json`.
- Ready when it prints `ready: http://127.0.0.1:<port> pid <pid> build <id> head <sha>`. It waits for `GET /` to return 200 with `<title>Almanac</title>`, not just an open port. The dates render only in the browser, so the server HTML has no `h1`. Exit 1 with the log path if not ready in 60 s.
- Port 3417 belongs to `npm run e2e`. The default 3418 keeps the two apart, but see Gotchas.

## Doctor

```
node .claude/skills/verify-almanac/scripts/doctor.mjs
```

Read-only. Exit 0 only when all four hold. Run it after Launch and whenever anything looks off.

- `process alive`: the recorded pid exists.
- `port owned by our process`: the only listener on the port is the recorded pid.
- `serving the recorded build`: `.next/BUILD_ID` still equals the launched build. A `next build` since Launch makes this fail, so relaunch after rebuilding.
- `GET / returns the page`: HTTP 200 with `<title>Almanac</title>`.

On `unhealthy`, run Cleanup, then Launch.

## Drive

```
node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature <name> [--url <url>]
```

- `--pr` names the evidence folder, for example `pr1`. Required. Letters, digits, `.`, `_` and `-` only.
- `--feature` names a recipe file, `scripts/drives/<name>.mjs`. One file per feature. Run `ls .claude/skills/verify-almanac/scripts/drives/` to see them. An unknown name exits 1 and lists the files.
- Without `--url`, drives the server that Launch recorded, and exits 1 if there is none.
- `--url <url>` drives that URL instead, for example the live deploy. It needs no Launch, and the transcript's head and build lines say they are not recorded. Recipes see `ctx.live = true` and use the real clock and the real APIs.
- Takes the profiles from `playwright.config.ts`, so it runs the same four as `npm run e2e`: `Desktop Chrome` and `Pixel 7` in Chromium, `Desktop Safari` and `iPhone 14` in WebKit. Each profile gets a fresh browser.
- Collects `console` errors and `pageerror` events from every page the recipe opens and adds a `no console errors` check. Each `console` error ends with the URL it came from, when the browser gives one. An error from an API request that the scenario fails or hangs on purpose does not count.
- Exit 0 only when every check passes in every profile. A failure prints `FAIL <check>` next to the observed values.

### Recipe contract

A recipe is `scripts/drives/<name>.mjs` with a default export `async (ctx) => checks`.

- `ctx.open({ scenario, overrides } = {})` returns a fresh page in a new context of the profile's browser, with the profile's device settings and a 5 s default timeout. With a `scenario` from `fixtures/scenarios.json`, it installs that scenario's clock and API stubs (`tests/support/stub-apis.mjs`), and `overrides` replaces single API responses, for example `{ openMeteo: "fail" }`. `saved` presets localStorage. It is a name from the `saved` map in `fixtures/scenarios.json`, a data object, or `{ raw: "<text>", key }`. Data goes under the key of its version, `almanac` for the MVP's version 1 and `almanac.v2` for version 2. Raw text goes under `almanac` unless `key` is given. `saved` also works without a `scenario`, so a live recipe can start with saved data in its fresh context. `sameContextAs: page` opens a second page in that page's context, and `profileDir` opens a persistent profile. `ctx.profile` is the profile name. The recipe opens `ctx.url + "/"` itself.
- `ctx.url` is the recorded server URL, or the `--url` value. `ctx.live` is `true` with `--url`. A live recipe opens with no scenario.
- `ctx.outDir` is the absolute path of the evidence folder, `artifacts/verify/<pr>/`. A recipe can keep its own files there, for example a persistent profile.
- `ctx.log(line)` writes to the console and the transcript. Log `- action: ...` before each user action and `- observed: <json>` after reading state.
- `ctx.capture(suffix)` saves the screenshot and ARIA snapshot of the page opened last, at the moment that proves the feature. It finishes running CSS transitions first. The suffix is optional and goes at the end of the file name, so a recipe can save several views, for example `ctx.capture("habits")`. A second call with the same suffix, or a second call with none, overwrites the first. If the recipe never calls it, Drive captures after the recipe returns.
- `checks` is an array of `[name, ok]` pairs. A thrown error becomes one failed check.
- Find elements by role and accessible name, and attributes such as `html[lang]`, never by position.

To add a feature, write `features/<name>.md` (see [features/README.md](features/README.md)) and `scripts/drives/<name>.mjs`, then run Drive with `--feature <name>`. Use `/pstack:maintain-verification-skill` for this.

## Live target

```
npm run verify:live -- <url>
```

- Opens `<url>/` in Chromium (Desktop Chrome, Pixel 7) and WebKit (Desktop Safari, iPhone 14) with the real clock and the real APIs. It routes nothing and imports nothing from `src/`. It collects errors with `consoleErrors` from `tests/support/stub-apis.mjs`, as Drive does, so each `console` error ends with its URL.
- Waits up to 20 s for the header weather to settle, then prints each observed value with `PASS` or `FAIL`. Today's checks: 7 columns in `This week`, a forecast line on every column, a header that matches `Sofia, <t>° and <condition>`, one label for every holiday name that Nager.Date lists on a day of the week (the script fetches Nager.Date itself and prints the Christmas names when they fall in the week), a quote and its author in the Plan view, exactly one quote request per load with a body of at most 100,000 gzipped bytes, and no console or page errors. Later PRs append theirs to the `checks` list in `scripts/verify-live.mjs`.
- Saves a desktop and a phone screenshot per engine to `artifacts/verify-live/` (git-ignored).
- Ends with `RESULT PASS` and exit 0, or `RESULT FAIL` and exit 1. A missing or invalid URL exits 1 with the usage line.
- To rehearse it before a deploy, run Launch, then `npm run verify:live -- http://127.0.0.1:3418`, then Cleanup. The page then calls the real Open-Meteo, Nager.Date and DummyJSON.

After a merge, check the deploy before you trust the run, so it does not test an old deploy.

```
gh api repos/KrisGosp/almanac/commits/<merge sha>/status
```

Pass when `state` is `success` for the Vercel deploy. Then run `npm run verify:live -- <production url>` and quote its observed lines. `drive.mjs --pr <label> --feature <name> --url <url>` does the per-feature version.

## Evidence

Drive writes to `artifacts/verify/<pr>/`:

- `transcript-<feature>.md`: url, git head, build id, then per profile each action, the observed values as JSON, each check as `PASS` or `FAIL`, and a final `RESULT PASS` or `RESULT FAIL`.
- `<feature>-<profile>.png`: full-page screenshot, with `<profile>` as `desktop-chrome`, `pixel-7`, `desktop-safari` or `iphone-14`.
- `<feature>-<profile>.aria.txt`: ARIA snapshot of the page.
- `<feature>-<profile>-<suffix>.png` and `.aria.txt`: the same pair for each `ctx.capture(suffix)`, for example `quote-pixel-7-habits.png`. The `evidence` line of each profile in the transcript lists the files that the run saved.

Proof standards:

- Drive the built page through a real browser, the way a user reaches it. No test-only routes, no setting component state directly.
- Record the action and the resulting state, not only the final screen.
- Console errors and uncaught page errors count as failures.
- Mock only where a production boundary already isolates the system.
- The PR body quotes the transcript's observed values, so a reviewer does not need the local files.

## Cleanup

```
node .claude/skills/verify-almanac/scripts/cleanup.mjs
```

- Stops only the recorded pid, and only while it still listens on the recorded port, together with its process group (`taskkill /PID <pid> /T /F` on Windows). Never kills by process name.
- Waits until the port is free, then deletes `.verify/server.json`. Exit 1 if the port is still taken, without touching anything else.
- Leaves `artifacts/verify/` alone. Evidence survives Cleanup.
- Safe to run twice. With no server recorded it prints `nothing to clean`.

## Gotchas

- `npm run e2e` and Launch both run `next build` into `.next/`. Never run them at the same time, and relaunch after any build so Doctor's build check passes.
- `.verify/` and `artifacts/` are git-ignored. Do not commit them.
