# S28 verification

## scripts/verify.sh S28 (final run 2026-12-22, under `caffeinate -d -i -u`; base b44ffda)
Exit 0 (the log ends with `PASS: S28`). Real output (the ok and PASS lines of `plans/.gate-verify-S28.log`):
```
ok: integrity (8 changed file(s) since b44ffda)
ok: toolchain (410 tests passed)
ok: screenshots (271 in plans/S28/shots)
ok: strings-static (293 files)
ok: strings-rendered (271 view renders)
ok: offline (293 source, 14 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S28: planned and base vitest titles passed
ok: S28: terminal.test.ts: no removed line
ok: S28: pairing.test.ts and connection.test.ts unchanged
ok: S28: content/terminal.json diff
ok: S28: game: labels in order, addresses built from the players' address
ok: S28: game: GET / serves its page
ok: S28: game: GET /screen serves its page
ok: S28: game: GET /god serves its page
ok: S28: netcheck: labels in order, addresses built from the players' address
ok: S28: netcheck: GET / serves its page
ok: S28: netcheck: GET /screen serves its page
ok: S28: netcheck: GET /god serves its page
ok: S28: README Start and checklist
ok: S28 checks
PASS: S28
```

## Tests failing before the code
`plans/S28/tests-red.txt`: new terminal tests 1 to 3 and the pinned key-list test failed before the change; test 4 (the `g` key reprint) passed before it, as the plan says, because it pins existing behaviour. After the code: vitest 410/410, all 97 protocol tests pass. The real `npm run start` and netcheck output is in `plans/S28/build-notes.md`.

## Verifier
**Verifier:** PASS (round 1; `plans/S28/verifier.md`). No UI review: the step changes no screen. The verifier ran the real server in a pseudo-terminal and saw the three labelled groups.

**Human check:** pending (batched into the M6 check). Gate is V(S28). The user runs `npm run start` once and reads the terminal. The S18 game-night rehearsal (H(S18)) is deferred, not done; M4 and M5 were waived on 2026-12-22.

## Changed after approval
- None beyond the approved picks. One detail differs from the plan's sketch: the QR renderer ends each code with a blank-looking row, so the real terminal shows two empty lines before the shared screen group (the same row God's code already had).
- Before this step, the two uncommitted files of another session's start-seat tweak were committed at the user's request (`5154773`, not run through the gate) and its leftover `plans/ACTIVE` marker (`tweak`, base 843cb71) was deleted with the user's yes.

## Open points for /tweak
- `README.md:18` says phones may scan the players' code in the terminal, while `README.md:26` says to show the terminal only to God; add one clause in Start that players use the lobby QR code on the shared screen.
- `docs/plan/implementation-plan.md:181` (D8) still says terminal lines are Persian; the terminal text has been English since the S1 human check.
- Two blank-looking rows before the shared screen group (cosmetic).
- The architecture (A10) and the ux-spec promise a new God code for each game, but the server makes one only at start and on `g` (plan Reported).
- The start-seat tweak (`5154773`) was committed without a gate run; its e2e test `[R26] a player who is out cannot be picked as the start seat` has not been run by the coordinator.
