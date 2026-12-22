# S25 verification

## scripts/verify.sh S25 (final run 2026-12-22 after the post-review fix; base ce70250)
Exit 0. The ok and PASS lines of `plans/.gate-verify-S25.log`:
```
ok: integrity (26 changed file(s) since ce70250f02)
ok: toolchain (423 tests passed)
ok: screenshots (275 in plans/S25/shots)
ok: strings-static (293 files)
ok: strings-rendered (275 view renders)
ok: offline (293 source, 14 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S25: e2e titles 14-17 and every earlier case that ran passed in Chromium and WebKit
ok: S25: vitest titles 1-13 and every vitest title of the base commit passed
ok: S25: fa.json holds exactly the two new keys; the rest equals the base
ok: S25: base fixtures unchanged; the builders give every committed fixture, cardPick and cardPickLeft included
ok: S25: the frozen paths equal the base; earlier tests unchanged but for the two planned bodies, with every expect line kept
ok: S25: God's card list: order, boxes inside 390x844, 56 px or higher, text 15 px or more, contrast 4.5:1 or more, no sideways scroll
ok: S25 checks
PASS: S25
```
Red first: `plans/S25/tests-red.txt`.

## Verifier and UI review
**Verifier:** PASS (one round; rules and secrecy review, no leak found). It found one MINOR defect by reading: the picked
target stayed selected after an undo. Fixed after the review (`Over.tsx` keys `LastMove` by the drawn card; title 15
covers it, failing run at the end of `tests-red.txt`) and the full check rerun. The fix was not sent back to the verifier.
**UI review:** PASS. Open points for `/tweak`:
- MEDIUM, appears older than S25: on God's day header the «منو» button is cut at the left edge (theme A; tight in B and C).
- MEDIUM, appears older than S25: theme B, the dots of «ت» in the top narrator line are clipped by the scroll edge.
- LOW: the card list sits upper-middle with empty space below; the prompt is right-aligned under a centred line.

**Human check:** pending (batched into the M6 check). Gate is V(S25). The user reads the two new Persian strings (approved
with the plan) and tries the panel on devices or in the review recording. After updating, reload God's page once. The S18
game-night rehearsal (H(S18)) stays deferred.

## Deviations
- E2e titles 14-17 were written after the God panel; the old panel was put back for one run to see 14-16 fail.
- The implementer widened the gap between card art and name after viewing the shots.
- The implementer's wait loop on its own log could not end (it looked for `real`; zsh prints `total`); the coordinator
  stopped it. The check above was run afterwards by the coordinator.
