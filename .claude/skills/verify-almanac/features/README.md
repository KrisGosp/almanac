# Almanac verification map

This folder is the maintained source for verifying what an Almanac user sees. It holds one file per feature: `features/<name>.md` is the recipe in words, and `scripts/drives/<name>.mjs` runs it. Run `ls .claude/skills/verify-almanac/features/` to see which exist, then read the one that matches the change.

## Baseline preconditions

- Run Launch from [SKILL.md](../SKILL.md). The page is at the `url` that Launch prints, `http://127.0.0.1:3418` by default.
- Doctor reports `healthy`.
- Never drive an instance this run did not launch, except a deployed URL passed with `--url`.
- Each profile starts in a fresh browser with no stored data.

## Driving conventions

- Drive every feature in all four profiles: `Desktop Chrome`, `Pixel 7`, `Desktop Safari`, `iPhone 14`.
- Prefer ARIA roles and accessible names over CSS selectors or DOM position.
- Treat quoted strings as exact. Compare them character for character.
- Run browser actions through `drive.mjs --pr <label> --feature <name>`.

## Proof and skip reporting

- Proof is the transcript plus a screenshot and an ARIA snapshot per profile, under `artifacts/verify/<pr>/`.
- Any console error or uncaught page error fails the feature.
- Report a profile that could not run with the command and the error. Do not count it as verified through another profile.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior, then exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with drive.mjs` starts with `Preconditions:` and uses labeled bullets that pair each user action with the command and the transcript lines that prove it.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

Keep implementation details out of the map. Name only user paths, stable handles, required state, commands, and observable proof.
