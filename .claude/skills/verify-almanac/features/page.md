# Page

The page opens at `/` in English. It shows the heading `Almanac`, uses `Almanac` as its document title, and declares `lang="en"`.

## Sub-features

- `page-heading` shows exactly one `h1` reading `Almanac`.
- `page-title` sets the document title to `Almanac`.
- `page-lang` sets `lang="en"` on `<html>`.
- `page-clean-console` loads with no console errors, including no failed `/favicon.ico` request.

## How to get to it (user POV)

- Open the site root `/` in a browser.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`.

- **Open the page.** Visit `/` and wait for the network to go idle. Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature page`. Each profile logs `action: open <url>/` and `PASS HTTP 200`.
- **Heading.** Read the level-1 headings by role. The transcript shows `"h1":["Almanac"]` and `PASS one h1 reading Almanac`.
- **Title and language.** Read `document.title` and `html[lang]`. The transcript shows `PASS title is Almanac` and `PASS html lang="en"`.
- **Console.** Drive collects `console` errors and `pageerror` events during the load. The transcript shows `"consoleErrors":[]` and `PASS no console errors`.
- **Proof.** `artifacts/verify/<label>/page-<profile>.png` shows the heading, `page-<profile>.aria.txt` holds `heading "Almanac" [level=1]`, and `transcript-page.md` ends with `RESULT PASS`.

## Gotchas

- `src/app/icon.svg` gives the page an icon link, so browsers do not fall back to `/favicon.ico`, which the app does not serve.
- Unknown routes show Next's built-in 404 page. That is not part of this feature.
