# S26 verification

## scripts/verify.sh S26 (coordinator's run 2026-12-22 on the final code; base b1a9cc7)
Exit 0. The ok and PASS lines of `plans/.gate-verify-S26.log`:
```
ok: integrity (13 changed file(s) since b1a9cc7937)
ok: toolchain (423 tests passed)
ok: screenshots (279 in plans/S26/shots)
ok: strings-static (293 files)
ok: strings-rendered (279 view renders)
ok: offline (293 source, 14 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S26: e2e titles 1-7 and every earlier case that ran passed in Chromium and WebKit
ok: S26: fa.json holds the two new keys and the one changed value; the rest equals the base
ok: S26: the frozen paths equal the base; earlier tests unchanged but for the three planned files, with every title and expect line kept
ok: S26: God's confirm button: 62 px, inside 390x844, label inside, name on one line, 20 px or more, contrast 4.5:1 or more, no sideways scroll
ok: S26 checks
PASS: S26
```
Red first: `plans/S26/tests-red.txt`.

## Stop hook
A later run by the Stop hook reported a failure whose output stops after `ok: secrecy`, before the S26 checks.
`scripts/gate.mjs` gives `verify.sh` 570 s, and the S26 run takes longer than that here, so the likely cause is the
time limit. The check script it left running finished its browser tests: 94 passed. No source file changed after the
passing run above. The gate was not changed.

## Verifier and UI review
**Verifier:** PASS (round 1). One LOW: the red run of the first new spec stops at a missing string, so it does not by
itself prove the fast-mode change; the edited `god-day` and `god-night` tests do go red on it.
**UI review:** PASS. Open points for `/tweak`, all LOW:
- `god.night.pause` still says press «بعدی», but on a Sleepwalker night the button shows the confirm label after a tap.
- Theme C (and A): the selected night tile's name is dull on its background (about 3.3:1 in C, older styling).
- Long tile names break inside the word on the night screens (older).
- No shot scrolls to the changed fast-mode hint.

**Human check:** pending (batched into the M6 check). Gate is V(S26). The user reads the three strings (approved with
the plan) and tries the mafia step on devices or in the review recording. The S18 rehearsal (H(S18)) stays deferred.

## Deviations
- The new tests were corrected after the code was written, so the red run was made on restored base source.
