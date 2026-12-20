# S11 verification

## scripts/verify.sh S11 (run 2026-12-20 after fix round 1, under `caffeinate -d -i -u`; base 18328a0)
Exit 0. Real output (tail of the log):
```
ok: integrity (43 changed file(s) since 18328a0)
ok: toolchain (322 tests passed)
ok: screenshots (66 in plans/S11/shots)
ok: strings-static (173 files)
ok: strings-rendered (66 view renders)
ok: offline (173 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S11: e2e titles passed in Chromium and WebKit
ok: S11: strings used exist in fa.json; data-latin is name or address
ok: S11: fa.json matches the plan rows; earlier keys unchanged
ok: S11: net module, themes a and c, engine, views, protocol, server, content and earlier fixtures untouched
ok: S11: the night and morning shots exist
ok: S11: no role name where none belongs; the night step shows roles
ok: S11: no command sent from player, public or theme B code
ok: S11: logical CSS only, no Intl digits, no browser dialogs
ok: S11: no endless animation in theme B; no white in god.css
ok: S11 checks
PASS: S11
```

Earlier run, on the first build (a04f75d): PASS.

## Tests failing before the code
Builder, Chromium, before any `src/` change: 16 failed, 1 passed (player secrecy, already true from S10).
Fix round 1: 4 new tests in `tests/e2e/s11-screens.spec.ts`, seen failing first in Chromium.

## Verifier
**Verifier:** PASS (first build, and again on the fix round: no weakened test or check, no role leak on laptop or
phones, nothing outside the step's paths).
**UI review:** round 1 FAIL (10 findings, `ui-review.md`); after fix round 1 PASS (items 1 to 9 fixed, item 10 open).

**Human check:** done (batched into the M3 device session; the user said on 2026-12-20 "M2/3 are done", no per-device notes given).

## Deviations from plan.md
- The builder's differences are in `build-notes.md` (the frame counter in the test reads `frame`, not `type`).
- Fix round 1: the night step uses four tile columns and smaller tiles; the overview button sits beside "Next";
  event log rows carry the step or night number.
- The plans were built in parallel worktrees; S11 was merged first.

## Open points
- The laptop's dawn screen shows no day number: it needs a `src/views` change, outside S11 (review item 10).
- At 390x664 (iPhone Safari with toolbars), with more than 12 players, or with many greyed tiles, the night step
  still scrolls.
- With paper cards, skipping registration on night 1 leaves the morning start seats disabled; only undo gets back.
- Undoing "night called" needs no hold.
- Night step: the who-wakes line runs name and role together; on option steps the "no action" tile is squeezed
  into one of four columns. Laptop: the minaret line shows faintly through the dark band.
- Event log: step numbers could let someone glancing at God's phone tell which role made a recorded choice.
  Proposal: number only the "moved to next step" rows.
- `scripts/checks/S11.sh` does not list the 4 fix-round test titles; test 3 checks only one greyed Joker tile.
- The WebKit e2e tests need the Mac's display awake.
