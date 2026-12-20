# S11 build notes

## Tests first
Before any change under `src/`, `npx playwright test --project=chromium --grep @S11` on a fresh build of the
base: **16 failed, 1 passed**. The one that passed is `[SECRECY:player] no player page receives a view frame ...`:
S10 already shows the dark night and the roster, and the plan expects no player change.

## Differences from the plan
- The view-frame counter reads the protocol's `frame: 'view'`. The plan says `type`, which no frame has, so the
  count would always be zero.
- `HOLD_EVENTS` also holds `DeckShuffled` (the only event of a paper-card deal).
- The hint panel is headed by the chosen player's name (no new string).
- S11.sh check 9 also matches the word "white" in `god.css` comments (stricter than planned).

## Open points (not built, not in the plan)
- Paper cards, night 1: if God passes the registration steps without registering everyone, the morning's start
  seats are disabled with `refusal.registrationMismatch` and the morning has no registration tiles. The way back is
  the event log's undo. Needs a decision (S13 or a tweak).
- The event log's hold does not cover `NightCalled` (the first event of `callNight`); decision 6 leaves it to S13.

## Not verified
`scripts/verify.sh` was not run. There is no `plans/ACTIVE` in this worktree, so S11.sh check 3 reports
"plans/ACTIVE has no base commit". Check 4's `git diff` fails too (`bad revision`), so its `ok` only covers
untracked files. `git status` in the worktree shows no change in any frozen folder or earlier fixture.

## Fix round 1 (screen review, `ui-review.md` items 1 to 9)
No new Persian string. Item 10 is left open, as told. No plan decision conflicts with a finding.

- 1: dead names 64 px display face, the line below 30 px.
- 2: table names, seats and tags 20 px, on a dark backing over the sun and minaret.
- 3: inquiry heading starts below the arch curve; the role name is 26 px Vazirmatn under the emblem. With four or
  five items the "night is over" card becomes one line and the others share a row, so the screen does not scroll.
- 4: night step: four tile columns, 56 px tiles, a one-flow who-wakes block, smaller asides.
- 5: overview and log: the list scrolls, the close button stays pinned.
- 6: the overview button is beside "Next" / "confirm night".
- 7: the ribbon shows `god.resolve.title` on the resolution; tappable lines have a flip icon.
- 8: finished step dots have their own colour.
- 9: log rows carry the step (`god.ribbon.step`) or, for older nights, the night (`god.phase.night`).

New tests: `tests/e2e/s11-screens.spec.ts` (four, `@S11`), each seen failing first in Chromium. `S11.sh` does not
list their titles by name; its e2e run covers them.

Open: the fit (item 4) is for 12 players at 390x844. In an iPhone's Safari with toolbars (390x664), with more
players, or with many greyed tiles carrying reasons, the step still scrolls.

Run: typecheck and lint clean; `scripts/checks/S11.sh` all ok; full `npm run e2e` 166 passed (Chromium and
WebKit). Shots in `plans/S11/shots/` regenerated. `scripts/verify.sh` not run.
