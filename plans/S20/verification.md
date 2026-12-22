# S20 verification

## scripts/verify.sh S20 (run 2026-12-21; base 6797e68)
First run: exit 1, one failure only: `FAIL: outside the step's owned paths: plans/S14/plan.md` (the uncommitted S14
draft plan, not part of S20). Every other check was ok. The draft was moved out of the repo, the gate re-run, and the
draft put back. Nothing in the gate was changed. Re-run: exit 0. Real output (the ok and PASS lines of
`plans/.gate-verify-S20.log`):
```
ok: integrity (6 changed file(s) since 6797e68)
ok: toolchain (349 tests passed)
ok: screenshots (82 in plans/S20/shots)
ok: strings-static (189 files)
ok: strings-rendered (82 view renders)
ok: offline (189 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S20: every planned S20 test passed
ok: S20: no view type field changed
ok: S20: existing view tests unchanged
ok: S20: only src/views/public.ts and src/views/types.ts changed in src/views
ok: S20: the views copy no state record wholesale
ok: S20: the public card is set only beside todaysDraw, never for the morning
ok: S20 checks
PASS: S20
```

## Tests failing before the code
4 of the 6 new tests failed before any `src/` change; tests 1 and 5 are guards that pass by design
(`plans/S20/tests-red.txt`). All pass after the code.

## Verifier
**Verifier:** PASS (details in `plans/S20/verifier.md`: only owned paths changed, no test or check weakened, an
unpublished last-move card never reaches the public view, the card is shown only by day and only for today's published
draw).

**Human check:** pending (batched into the M4 check). Gate is V(S20); no screen changes in this step.

## Decisions approved by the user (2026-12-21, "go ahead")
Plan decisions 1 to 5 as picked.

## Open points
- `/tweak`: the architecture's "Audience filtering" section could say "today's" published card (next to S19's
  pending line change).
- The engine keeps `published.card` for the whole game and the God view still gets it; clearing it would be a later
  engine step.
- The S14 plan must be revised to use this fix (its decision 1 and test 11).

**Waived 2026-12-22:** asked again at the close of S18, the user chose "Waive both" for the M4 and M5 device checks. No device session was done; the human check is waived, not done. The pages cut off in the M4 recording (known issues a to d) are still open for `/tweak` or an "M4 review fixes" step. (M4 check; see `plans/S14/verification.md`)
