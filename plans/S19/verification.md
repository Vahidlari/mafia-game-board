# S19 verification

## scripts/verify.sh S19 (run 2026-12-21; base a4717ee)
Exit 0. Real output (the ok and PASS lines of `plans/.gate-verify-S19.log`):
```
ok: integrity (11 changed file(s) since a4717ee)
ok: toolchain (343 tests passed)
ok: screenshots (82 in plans/S19/shots)
ok: strings-static (189 files)
ok: strings-rendered (82 view renders)
ok: offline (189 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S19: every planned S19 test and the three changed existing ones passed
ok: S19: PlayerView and PublicView gain exactly dayNumber and nightNumber; other view types unchanged
ok: S19: no existing view or protocol test lost an assertion
ok: S19: the views copy no state record wholesale
ok: S19: God, join and step views and tests/helpers untouched
ok: S19 checks
PASS: S19
```

## Tests failing before the code
10 tests failed before any `src/` change (7 new, 3 changed exact-shape tests), each for a missing number
(`plans/S19/tests-red.txt`). All pass after the code.

## Verifier
**Verifier:** PASS (details in `plans/S19/verifier.md`: only owned paths changed, no test or check weakened, the
night number is the same for every player and fixed for the whole night, no role or choice reaches a player or
public view).

**Human check:** pending (batched into the M4 check). Gate is V(S19); no screen changes in this step.

## Decisions approved by the user (2026-12-21, "go ahead")
Plan decisions 1 to 5 as picked, including decision 3: the night number is allowed in the phone's night view.

## Open points
- `/tweak`: the architecture's "Audience filtering" line should read "the phase and the night number".
- The S8 test title `at night a player view is only the theme and the phase` is slightly out of date; kept because
  `scripts/checks/S8.sh` names it word for word.
- Intermittent older tests seen by the implementer, not in S19 code: `[A5] restart mid-timer` (`game-commands.test.ts`,
  `TimerElapsed` exactly 1000 ms after the end time) and one run with a failed file and no named test
  (`plans/S19/build-log.txt`).
- S14 must use `dayNumber` for «صبح روز n», not the public screen's existing `n`; the introduction night is
  `nightNumber: 0` («شب معارفه»).

**Waived 2026-12-22:** asked again at the close of S18, the user chose "Waive both" for the M4 and M5 device checks. No device session was done; the human check is waived, not done. The pages cut off in the M4 recording (known issues a to d) are still open for `/tweak` or an "M4 review fixes" step. (M4 check; see `plans/S14/verification.md`)
