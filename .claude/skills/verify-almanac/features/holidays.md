# Holidays

Each of the 7 day columns lists the Bulgarian public holidays that fall on its day, one label each, with the English Nager.Date name. Two holidays with the same name on one day show one label. The page asks Nager.Date for each year the week touches, and not again once it has the answer. When a year fails or hangs, its days show no label until a retry succeeds, and the forecast and columns are unaffected. [Retry](retry.md) covers the retries.

## Sub-features

- `holidays-christmas` shows `Christmas Eve`, `Christmas Day` and `Second day of Christmas` on Thu 24, Fri 25 and Sat 26 in `christmas-week`, with exactly three labels and one request for 2026.
- `holidays-duplicate` answers with `nager/duplicate-2026.json`, which lists `Christmas Day` twice on Fri 25 and one long name twice on Sun 27. Each shows once.
- `holidays-new-year` shows `Second day of Christmas` on the first column and `New Year's Day` on the last in `new-year-week`, from one request for 2026 and one for 2027.
- `holidays-fail` shows no label and keeps the forecast lines and 7 columns in `new-year-week` when the requests for 2026 and 2027 both get a 500.
- `holidays-hang` shows no label and no `Forecast unavailable` line while Nager.Date never answers, also 9 seconds later.
- `holidays-live` shows a label for every holiday Nager.Date lists for the real week, on the deployed page.

## How to get to it (user POV)

- Open `/`. Labels appear in the Plan view under each day heading.
- Click `Habits` and back to `Plan`. The labels stay and the page makes no new request, unless the holidays failed.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.

- **Local.** Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature holidays`. Each profile opens `christmas-week`, `christmas-week` with `{"nager":"nager/duplicate-2026.json"}`, `new-year-week`, `new-year-week` with `{"nager":"fail"}`, then `christmas-week` with `{"nager":"hang"}`. The `observed` lines list the labels per column and the Nager.Date request URLs. The `fail` line also lists the status of each answer. PASS lines start `christmas-week`, `duplicate names`, `new-year-week`, `fail` and `hang`.
- **Live.** Run `drive.mjs --pr <label> --feature holidays --url <url>`. It fetches Nager.Date for the week's years from Node and checks that each column shows exactly those names, each once. `npm run verify:live -- <url>` runs the same check.
- **Proof.** `artifacts/verify/<label>/holidays-<profile>.png` shows the labelled columns. The files ending in `-duplicate` show the week with the duplicate names. `transcript-holidays.md` ends with `RESULT PASS`.

## Gotchas

- Labels are `.holiday` spans with no role, so the recipe reads them by class inside each column.
- 2027-05-01 has two holidays, so one column can carry two labels.
- A live run needs Nager.Date to answer. A missing label there can be an outage, so read `observed` first.
