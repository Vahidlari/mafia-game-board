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
