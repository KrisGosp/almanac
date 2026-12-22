# PR1 report: foundation

The goal was to lay the foundation of Almanac so every later PR can be verified. PR1 is open at https://github.com/KrisGosp/almanac/pull/1 and is not merged. All 14 PR1 boxes in `docs/PLAN.md` are ticked. No other PR's boxes changed.

| Item | Value |
|------|-------|
| Branch | `pr1-foundation` |
| PR | #1 |
| Head commit (verified) | `b52fef8` |
| Evidence files | `/Users/krisgospodinov/code/almanac/artifacts/verify/pr1/` (git-ignored) |

The commit that adds this report sits on top of `b52fef8` and changes only `docs/reports/PR1.md`.

## What you get

- A local page with `lang="en"`, the title `Almanac`, and one `h1` reading `Almanac`.
- Four layers under `src/`. `eslint.config.mjs` enforces the import table from the plan, and `tests/architecture.test.ts` proves it.
- `npm run verify` runs lint, `tsc --noEmit`, Vitest, `next build`, and Playwright in four profiles.
- The `verify-almanac` skill in `.claude/skills/`, with runnable Launch, Doctor, Drive, and Cleanup scripts. Each feature adds `features/<name>.md` and `scripts/drives/<name>.mjs`.

## Evidence (measured at `b52fef8`)

| Box | Result |
|-----|--------|
| Result | All four profiles observed `{"status":200,"lang":"en","title":"Almanac","h1":["Almanac"]}` |
| Unit: `npm run verify` from a fresh `npm ci` | exit 0. Vitest 17/17. Playwright 5 passed and 3 skipped (perf runs in Desktop Chrome only) |
| Unit: architecture test | 10 forbidden imports and globals give the exact rule id. 4 allowed cases give no error. Dropping `fetch` from the banned globals fails only the `calls-fetch` row |
| Live | Launch `ready`, Doctor `healthy`, Drive `RESULT PASS` with `"consoleErrors":[]` in every profile. After Cleanup, `lsof -iTCP:3418` is empty and all 9 evidence files remain |
| Perf | 136,439 gzipped bytes over 5 scripts, limit 190,000. Same value in 5 runs |

The evidence folder holds `transcript-page.md` plus a screenshot (`page-<profile>.png`) and an ARIA snapshot (`page-<profile>.aria.txt`) per profile.

The perf number is bounded by the Next and React runtime. The page renders on the server and ships no client code, since no chunk contains the string `Almanac`. Latinizator's near-empty page measured 137,219 bytes on the same toolchain.

## Choices

- Next and `eslint-config-next` are at 16.5.2. A trial install passed lint, `tsc`, and `next build`, so the plan's upgrade condition held.
- `drive.mjs` loads `scripts/drives/<name>.mjs` by name and lists the files when the name is unknown. A table inside `drive.mjs` was rejected, because PR6 and PR7 would both edit it.
- `drive.mjs` imports the four profiles from `playwright.config.ts`. That relies on Node type stripping, which `engines.node >=24` covers.
- `perf.spec.ts` reads an optional `PERF_MAIN_BYTES`. With it set, the spec also fails above that value plus 25,000, so later PRs run the plan's perf rule as one command.
- `domain` also bans `sessionStorage`, as the plan's lint section lists.
- The no-comments pass deleted 9 comments. `startProcessGroup` and `stopProcessGroup` now sit together in `state.mjs`, so the detached spawn that the negative-pid kill needs is visible in code.

## Throughput checkpoint

| Item | Outcome |
|------|---------|
| Blocking first steps | `npm install` and the 16.5.2 trial, then a page that builds |
| Independent workstreams | n/a, about 20 small files coupled through `package.json` and `.next/` |
| Shared mutable state | `.next/` is written by `npm run e2e` and by Launch, so they ran one after the other |
| Smallest safe decomposition | one `opus high` worker, then my own review and reruns, then a Comment Sicko pass |

## Principles that shaped this

- Prove It Works. I reran `npm ci` and `npm run verify` and the whole skill myself, looked at the iPhone 14 screenshot, and reran Drive after the last commit so the transcript names `b52fef8`.
- Test Behavior, Not Implementation. The architecture test asserts the rule ids that ESLint reports on real probe files. A break check showed it fails when a rule is removed.
- Sequence Work into Verifiable Units. Seven commits: app and lint, the boundary test, browser tests, the skill, the README, the box ticks, the comment pass. Each was green before the next.
- Laziness Protocol. One profile list, no `--url` mode before PR3, and recipes picked by file name instead of a registry.
- Explain the Number. I named the limiter of the perf number and checked it against Latinizator's.

## Not done here

- No push to `main`, no merge, no Vercel. The manager merges.
- `/deslop` ran by hand from its skill file. It found nothing to remove.

## Needs the user

Nothing blocks PR1. After it merges, connect Vercel (vercel.com/new, import KrisGosp/almanac, framework Next.js) and give the manager the production URL, as `docs/PLAN.md` says.
