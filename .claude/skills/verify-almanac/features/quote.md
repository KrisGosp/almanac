# Quote

The Plan view shows the quote of the day and its author in the head of the habits panel, after the heading `Habits, last four weeks`. The line reads `“<quote>” <author>`. It stays the same all day and changes at midnight in Sofia. The page asks DummyJSON for the quotes, and not again once it has them. While the quotes load, and when they fail or hang, no quote line shows and the rest of the page works. [Retry](retry.md) covers what follows a failure. The Habits and Focus views never show the quote.

## Sub-features

- `quote-christmas` shows `“The Roots Of Education Are Bitter, But The Fruit Is Sweet.” Aristotle` on `christmas-week`, from one request.
- `quote-views` opens the Habits, Focus and Plan views and saves a screenshot of each. The Habits view has no quote line, the Plan view shows the same line again, and the page makes no new request.
- `quote-reload` reloads the page. The line is unchanged.
- `quote-midnight` opens `before-midnight` and fast-forwards 1 minute. The line changes to the long quote by `Muhammad Ali` with no new request, and the page gets no wider.
- `quote-fail` shows no quote line while the habits panel shows.
- `quote-hang` shows the same as `quote-fail` while DummyJSON never answers, also 9 seconds later.
- `quote-all-fail` fails all three APIs. The page shows 7 columns, no holiday label and no quote line. A task can be added, ticked and moved, a habit can be added and ticked, and the timer counts down and pauses.
- `quote-all-hang` hangs all three APIs and checks the same things twice, before the 8 second timeout and after it.
- `quote-live` shows a quote and an author on the deployed page, and the same line after a reload. It writes nothing.

## How to get to it (user POV)

- Open `/`. The quote is in the Plan view, in the habits panel under the week.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or a deployed URL is passed with `--url`.
- The first page opens with two tasks, one habit, one session and a running timer, so the three screenshots show real content.

- **Local.** Run `node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature quote`. Each profile runs the sub-features in order. PASS lines start `christmas-week`, `views`, `reload`, `midnight`, `quotes fail`, `quotes hang`, `all fail`, `all hang` and `all hang, after 9 seconds`. The `observed` lines list the quote line, the column count, the holiday labels, the status line and the quote request URLs.
- **Live.** Run `drive.mjs --pr <label> --feature quote --url <url>`. PASS lines start `live`. `npm run verify:live -- <url>` also checks the size of the quote response.
- **Proof.** `artifacts/verify/<label>/quote-<profile>-plan.png`, `quote-<profile>-habits.png` and `quote-<profile>-focus.png` show the three views, with the quote in the Plan one. `transcript-quote.md` ends with `RESULT PASS`.

## Gotchas

- The line is a `.habits-quote` paragraph with no accessible name, so the recipe reads it by class.
- The expected lines are items 3 and 4 of `fixtures/dummyjson/quotes.json`, counted from 0. 2026-12-21 is day 20808 since 1970-01-01, and 20808 modulo 5 is 3. A fixture with another length or order moves them.
- The `all fail` and `all hang` runs pause the mocked clock and move it 2 seconds at a time. A larger step would pass the 8 second timeout, and the first `all hang` round would no longer test a hanging API. The check `the first round ran before the timeout` catches that.
- A live run needs DummyJSON to answer. A missing line there can be an outage, so read the error first.
