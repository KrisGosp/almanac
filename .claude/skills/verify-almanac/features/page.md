# Page

The page opens at `/` in English. Its header (the banner) shows the brand `Almanac`, the document title is `Almanac`, and `<html>` declares `lang="en"`.

## Sub-features

- `page-brand` shows the brand `Almanac` in the banner.
- `page-title` sets the document title to `Almanac`.
- `page-lang` sets `lang="en"` on `<html>`.
- `page-clean-console` loads with no console errors, including no failed `/favicon.ico` request.

## How to get to it (user POV)

- Open the site root `/` in a browser.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.

- **Open the page.** Visit `/` and wait for the banner. Then wait up to 20 s for the header weather (`Sofia, <t>°`) or the line `Forecast unavailable`. The drive fails if neither shows. Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature page`. Locally the page opens with the `christmas-week` scenario clock and API stubs. With `--url` it uses the real clock and APIs. Each profile logs `action: open <url>/` and `PASS HTTP 200`.
- **Brand.** Read the text `Almanac` inside the banner landmark. The transcript shows `"brand":["Almanac"]` and `PASS banner shows the brand Almanac`.
- **Title and language.** Read `document.title` and `html[lang]`. The transcript shows `PASS title is Almanac` and `PASS html lang="en"`.
- **Console.** Drive collects `console` errors and `pageerror` events during the load. Each `console` error ends with its URL. The transcript shows `"consoleErrors":[]` and `PASS no console errors`.
- **Proof.** `artifacts/verify/<label>/page-<profile>.png` shows the header, `page-<profile>.aria.txt` holds `banner` with the text `Almanac`, and `transcript-page.md` ends with `RESULT PASS`.

## Gotchas

- `src/app/icon.svg` gives the page an icon link, so browsers do not fall back to `/favicon.ico`, which the app does not serve.
- The `h1` is the current view's title, not `Almanac`. The server HTML has no `h1`, because the dates render only in the browser.
- Unknown routes show Next's built-in 404 page. That is not part of this feature.
