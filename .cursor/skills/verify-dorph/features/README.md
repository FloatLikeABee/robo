# Dorph verification map

This directory is the maintained source for verifying the user-facing behavior of Dorph AI and DorphNotes. Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch with `.cursor/skills/verify-dorph/verify-dorph.sh launch`.
- The UI is `http://127.0.0.1:13031` and the API is `http://127.0.0.1:19090`.
- Data is a new directory at `.robo-dev/verify-dorph/data`, created by that launch. It is not `dorph/data`.
- `verify-dorph.sh doctor` prints `verify-dorph: ok` and `login ok user=...`.
- Drive only the instance those lines describe. Never drive `localhost:3031` or port `9090`.
- A second launch must not start another copy. One verification instance at a time.

## Driving conventions

- Start every recipe from the baseline state unless its preconditions say otherwise.
- Prefer ARIA roles and accessible names over CSS selectors or DOM position.
- Treat every command as literal. Keep quoted names unchanged.
- Sign in through the login form on `127.0.0.1:13031` before a page that requires a session.
- Open DorphNotes routes directly (`/dorphdata/...`). The chat header opens the same app inside an iframe the browser harness cannot read.
- Keep the UI in English.
- Restore nothing by editing the user's database. `verify-dorph.sh stop` deletes the verification data dir. Do not remove proof artifacts during cleanup.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes an accessibility snapshot and a screenshot with Dorph AI or DorphNotes visible.
- Mutation proof includes a reload of the same route that still shows the saved value.
- Record the feature id and entry point used with every artifact.
- Report an unreachable path with the attempted action and the unmet precondition.
- Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with verify-dorph` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact browser action and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

## Features

- [Sign in](./sign-in.md) covers the login form, a bad password, and landing in chat.
- [Chat](./chat.md) covers the composer and the DorphNotes header entry. Sending a message is a live model call and is not the isolated proof.
- [Stick notes](./stick-notes.md) covers create, reload, search, empty search, and cancel on `/dorphdata/case-tasks`.
- [Timelines](./timelines.md) covers the new-timeline dialog, a local save, and the generate action that calls the model.
- [Stories](./stories.md) covers the new-story dialog. Generate calls the model.

These routes are in the product nav and are not mapped yet. Do not mark them verified by visiting a nearby page:

- Research at `/dorphdata/research`
- Study Notes at `/dorphdata/event-logs` (embeds Event Logs; that app is outside this skill)
- Contents & Data at `/dorphdata/contents-data` (this is where `/dorphdata` redirects)
- Documents at `/dorphdata/documents`
