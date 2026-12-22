# PR8 report: quote of the day

**Goal.** The Plan view shows a quote of the day and its author that stay the same all day and change the next day.

Branch `pr8-quote`, worktree `../almanac-pr8`, off `main` at f1068c6. The bar passes at f9059ae. Later commits change only `docs/`. Every PR8 box in `docs/PLAN.md` is ticked except the three after-merge Live boxes, which wait for a live URL.

## What changed for the user

- The head of the Plan view's habits panel shows one line, for example `“The Roots Of Education Are Bitter, But The Fruit Is Sweet.” Aristotle`.
- The line stays the same all day, also after a reload. At midnight in Sofia an open page changes to the next quote without a new request.
- While the quotes load, and when they fail or never answer, no quote line shows. The rest of the page works.
- The Habits and Focus views do not show the quote.

## Evidence

I ran everything below on macOS at f9059ae, unless the row says otherwise.

| Box | Result |
|---|---|
| Unit `tests/quote.test.ts` | Pass. 00:00, 09:00 and 23:59 Sofia on 21 December give the same quote. 00:00 on 22 December gives the next one. The index wraps after 5 days. An empty list gives `undefined`. `parseQuotes` rejects a body with no `quotes` array and a list with a malformed item. |
| `npm run verify` | exit 0 with `PERF_MAIN_BYTES=142724`. Vitest 110 passed. Playwright 206 passed, 22 skipped (tests limited to some profiles). |
| Live, four profiles (`drive.mjs --pr pr8 --feature quote`) | `RESULT PASS`, 22 checks per profile, 88 PASS, 0 FAIL, no console errors. |
| `christmas-week` | `“The Roots Of Education Are Bitter, But The Fruit Is Sweet.” Aristotle`, fixture item 3. Day 20808 modulo 5 is 3. |
| Reload, then `before-midnight` plus 1 minute | Unchanged after the reload. After midnight the line is fixture item 4, by Muhammad Ali, with still one request. |
| Quotes `fail` | No quote line. The habits panel shows. The same holds for `hang`, before and after the 8 s timeout. |
| All three APIs `fail`, then `hang` | 7 columns, no holiday label, no quote line. A task can be added, ticked and moved. A habit can be added and ticked. The timer counts down to `24:58` and stays there when paused. The `hang` case ran once before the 8 s timeout and once after it. |

Local evidence, git-ignored, is in `../almanac-pr8/artifacts/verify/pr8/`: `transcript-quote.md`, and `quote-<profile>-plan.png`, `-habits.png` and `-focus.png` for `desktop-chrome`, `pixel-7`, `desktop-safari` and `iphone-14`.

### Perf

| Metric | Result | Limit |
|---|---|---|
| Script bytes, gzipped | 142,898 over 6 scripts. `main` at f1068c6, measured first in a throwaway worktree: 142,724. The change adds 174 bytes. | 167,724 |
| Quote response, gzipped | 61,977 bytes from the real API. Baseline 61,164. | 100,000 |
| Quote requests per load | 1 in each of 10 stubbed loads and in each of 4 loads with the real API | 1 |
| 7 columns visible, quote route held | median 92 ms, 5 loads: 79, 101, 89, 92, 116 | 1,000 ms |
| 7 columns visible, quote route answered | median 94 ms, 5 loads: 76, 105, 93, 94, 116 | 1,000 ms |

- No perf check needed a rerun.
- The machine was busy during the run, with a load average near 14. The held and answered medians differ by less than the spread, so holding the quotes makes no measurable difference. On the same machine `main` read a median of 52 ms at another time. I did not alternate the two sides, so I make no claim about a difference from `main`.
- The quote bytes are the response body compressed again with gzip, as the script rule does. They are not the bytes on the wire.
- The older perf tests in the same run also passed: 20 task adds at most 8.5 ms, 20 habit clicks at most 3 ms, and a timer gap of at most 0.016 s.

### Real APIs

`npm run verify:live -- http://127.0.0.1:3418` against the local build exited 0 in four profiles. It showed today's real quote, `“Risk Comes From Not Knowing What You'Re Doing.” Warren Buffett`. This is a rehearsal and does not count for the after-merge boxes.

## Conditions from MANAGER.md

| Condition | Result |
|---|---|
| All-APIs `hang` also checks holiday labels and the quote line | Pass in `quote.spec.ts` and the drive, for `fail` and `hang`. |
| Console errors | Only errors from requests that the scenario fails or hangs are ignored. That rule did not change. |
| Design tokens on the focus timer | New test in `focus.spec.ts` for the Focus view and the Plan panel. It passes in four profiles. |
| The token test can fail | With the timer font set to Instrument Sans it failed in all four profiles, in both views: `timerFont` was `"Instrument Sans"`. With the bar set to `var(--ink)` it failed in the same way: `barFill` was `rgb(27, 34, 53)`. Both edits are undone, and `src/ui/focus/focus.css` has no diff. |
| Session ending `2026-12-21T00:30:00+02:00` | Counts for 21 December and not for 20 December. The UTC date is 20 December, so a UTC implementation fails. |
| Screenshots of all three views, desktop and phone | Saved in all four profiles. I looked at four of the twelve: Plan on desktop and iPhone 14, Habits on desktop, Focus on iPhone 14. Nothing is cut off. |
| No `rmSync` on a persistent profile | PR8 opens no persistent profile. |

## Files outside PR8's file list

Every file in `git diff --name-only main...HEAD` that is not in PR8's list:

- `src/ui/habits/habits.css`: colour and wrapping of the quote line.
- `tests/e2e/focus.spec.ts`: the design token test (condition).
- `tests/focus.test.ts`: the 00:30 session test (condition).
- `tests/e2e/perf.spec.ts`: stubs the quotes, counts quote requests, and repeats the column probe with the quote route held (Perf box).
- `docs/PLAN.md`: ticks PR8's boxes.
- `docs/reports/PR8.md`: this report.

Two files are inside the listed `.claude/skills/verify-almanac/` folder but not named there:

- `scripts/drive.mjs`: `ctx.capture()` takes an optional suffix, so one drive can save three views. It also finishes CSS transitions first, because the first screenshots caught the view buttons halfway through a colour change. This applies to every feature's screenshots.
- `SKILL.md`: describes the suffix and the new `verify:live` checks.

## Choices

- **Fixture.** The five quotes are real DummyJSON items. The quote for 22 December is the longest in the real list, so the tests cover wrapping at 390 px.
- **No loading state.** `useQuote` returns a quote or nothing, because loading and failure look the same to the user. `useHolidays` works the same way.
- **Quote text.** The page shows the text as DummyJSON sends it, including capitals such as `You'Re`.

## Principles that changed a choice

- **Laziness Protocol.** `useQuote` returns `Quote | undefined`, with no status that nothing would read.
- **Boundary Discipline.** `parseQuotes` checks the response once. The hook and the panel do not check it again.
- **Prove It Works.** I reran the drive and the real-API check after the implementing agent reported them as passing.
- **Explain the Number.** The column times come with their spread and the machine's load, and the report claims no difference that they do not support.

## Process notes

- A subagent wrote the code and ran the token failure proof. I reviewed the diff and the proof output, and ran the checks above.
- Skipped in Claude Code: `/deslop` and `control-ui`. The `cursor-team-kit` plugin is not installed. The `verify-almanac` drive covers the browser checks.
- Skipped: the no-comments pass. The diff adds no code comments.

## Needs the user

Nothing blocks merge.
