# S4 verification

## scripts/verify.sh S4 (run 2026-12-18, after fix round 1, merged into main; base ece3527)
Exit 0. Real output (tail of the log):
```
ok: integrity (23 changed file(s) since ece3527341)
ok: toolchain (191 tests passed)
ok: screenshots (22 in plans/S4/shots)
ok: strings-static (78 files)
ok: strings-rendered (22 view renders)
ok: offline (78 source, 9 built files)
ok: rules-coverage (18 of 34 rules due)
ok: S4: every planned night-engine test passed
ok: S4: ENGINE_KEYS match the S3 and S4 string tables
ok: S4: no role-id literal in src/engine/night/
ok: S4 checks
PASS: S4
```

## Tests failing before the engine
`npx vitest run tests/engine` with only the tests written: `Tests 78 failed | 43 passed (121)`; names in
`build-notes.md`. Fix round 1: the 5 new tests in `tests/engine/night/revalidate.test.ts` failed first
(`Tests 5 failed (5)`).

## Verifier
**Verifier:** PASS (re-review after fix round 1; all six acceptance criteria hold; no leaks; changed no repo file).
First review: FAIL — a mafia shot, spent Joker mark or second Lecter self-save entered on a Sleepwalker night still
applied after the sacrifice was withdrawn, and the recorded Detective answer could differ from the one already
given. Fixed in round 1. **UI review:** not applicable (no screen).

## [R#] night tests (for the human check)
```
[R11] unmarked Simple mafia: answer "mafia"
[R11] the Godfather: answer "citizen"
[R11] Joker marked citizen C tonight: answer "mafia"
[R11] Joker marked M on night 2: answer about M on night 3 is "mafia"
[R11] Joker marks the Godfather: answer "citizen", mafia-side mark spent
[R11] citizen mark spent: citizen-side tiles disabled "citizen mark already used"
[R11] Joker marks himself: answer "citizen", mafia-side mark spent
[R12] Seller buys the Doctor on night 3, the Doctor saves C that night: C lives
[R12] Doctor bought on night 3: night 4\'s Doctor step is a fake wake "ability sold" and its input has no effect
[R12] Godfather bought on night 2: answer on night 3 is "mafia"
[R12] Godfather bought on night 2: answer on night 2 is "citizen"
[R12] Seller buys the Godfather on night 2: "citizen" that night, "mafia" on night 3
[R12] Die-hard with a whole shield bought on night 2, shot on night 3 unsaved: he dies
[R12] Bodyguard bought: a shot at the Godfather kills him unless Lecter saved him
[R12] bought Godfather: no Bodyguard redirect
[R12] purchase used: the Seller\'s later step is a fake wake
[R4] mafia shoot the Professional, he shoots the Godfather, no Bodyguard: both die
[R4] mafia shoot the Doctor who saved himself: the Doctor lives
[R4] mafia shoot the Professional, he shoots an unsaved Dr. Lecter: both die
[R4] mafia shoot the Detective: his answer that night stands and is recorded
[R5] mafia target C, Doctor saved C: C lives
[R5] mafia target C, Doctor saved D: C dies
[R5] no shot: nobody dies from the mafia
[R5] the mafia step offers no mafia-side player
[R6] whole shield, no save: the Die-hard lives, the shield breaks, the morning shows nothing
[R6] broken shield, no save: the Die-hard dies
[R6] whole shield, Doctor saved him: lives, shield still whole
[R6] broken shield, Doctor saved him: lives
[R7] self-save used: the Doctor\'s own tile is disabled "self-save already used"
[R7] P saved on night 1 is offered on night 2
[R7] Doctor saved mafia M, the Professional shoots M: M dies
[R8] Professional shoots citizen C whom the Doctor saved: C lives, the Professional dies
[R8] Professional shoots the Die-hard with a whole shield: unharmed, shield whole, the Professional dies
[R8] Professional shoots Simple mafia M, Dr. Lecter saved someone else: M dies
[R9] Dr. Lecter saved M, the Professional shoots M: M lives
[R9] Lecter\'s self-save used: his own tile is disabled "self-save already used"
[R9] the Dr. Lecter step offers only living mafia-side players
[R10] shot at the Godfather, Bodyguard alive and unsaved: Bodyguard dies, Godfather lives
[R10] shot at the Godfather, Lecter saved the Bodyguard: nobody dies
[R10] shot at the Godfather, Lecter saved the Godfather: Bodyguard dies, Godfather lives
[R10] direct shot, whole shield: the Bodyguard lives, the shield breaks
[R10] direct shot, broken shield, no save: the Bodyguard dies
[R10] Bodyguard dead, no Lecter save: the Godfather dies
[R10] Lecter saved the Bodyguard against a direct shot: lives, shield whole
[R13] sacrifice: the mafia point at unsaved C, C lives
[R13] sacrifice: Lecter saved M, the Professional shoots M, M dies
[R13] sacrifice: Joker marked C, answer about C is "citizen"
[R13] sacrifice: the Bodyguard still takes the shot at the Godfather
[R13] sacrifice night: voided mafia-side inputs spend no use
[R5] sacrifice taken back after the mafia pointed at a mafia-side player: the stale target is not shot
[R11] citizen mark spent, a citizen marked on a sacrifice night that is taken back: no second citizen mark
[R9] self-save spent, a self-save set on a sacrifice night that is taken back: no second self-save
[R11] the Joker\'s mark changed after the Detective\'s answer: the answer is recorded as given
[R13] sacrifice set after the Detective\'s answer: the answer is recorded as given
[R2] the Sleepwalker who sacrificed is in the next morning\'s dead list by id only, no role or cause
[R2] 3 mafia and 4 citizens, the Sleepwalker sacrifices: 3 against 3 and winCheck says mafia
[R25] the Psychiatrist step does not offer his own tile
[R25] both silences used: the Psychiatrist step is a fake wake
[R28] inquiry on night 2 lists Godfather, Doctor, Professional, Simple citizen in fixed order, no names
[R28] a bought eliminated Doctor is listed as Doctor
[R28] the Die-hard asks and is killed that night: the list is still announced
[R28] both inquiries used: the Die-hard step is a fake wake
[R28] Die-hard step chip: inquiries left
[R29] Joker alive with both marks used: called as a fake wake
[R29] dead Doctor, no inquiry: called as a fake wake
[R29] dead Doctor listed by an inquiry: no Doctor step next night
[R29] no Seller in the setup: no Seller step on any night
[R29] a fake wake\'s pause is between 5 and 9 seconds
[R29] one pause per step, all 5000–9000 ms, same seed same pauses
[R29] morning items in order: end, dead in seat order, silenced, bought, inquiry; out of order is refused
[R4] an override changes the confirmed effect and is logged with the original line
[R4] confirm is refused until every step is walked; inputs only on reached steps
[R4] overrides: allowed outcomes per line; the answer line is refused
[R5] mafia step note: Godfather decides; dead or bought Godfather: mafia agree
[R6] mafia step chips for the Die-hard: whole, broken
[R10] Professional step chips: citizen, Lecter-saved, Godfather with Bodyguard, first direct shot
[R30] full first night: night 1 has the action steps; manual adds the registration steps first
[R31] tapping a player as mafia registers Simple mafia even with none in the list
```

**Human check:** pending (batched into the M2 check).

## Open points
- Overriding a silence, purchase or inquiry to off cancels the effect but the role's use stays spent.
- If the Joker's mark changes after the Detective's answer, the use is spent by the final mark while the record
  keeps the answer as given.
- On the Detective step, the tile chip still shows the live answer after the Joker's mark changes (God only).
- An override is keyed by line, so it survives an input change and may then apply to a line with another reason
  than the `original` stored in `OutcomeOverridden`.
- For S8: `NightStarted.script`, `NightConfirmed.lines`, `uses`, `shieldBroken` and `bought` must stay God-only.
- For the architecture: `Choice` gained `answer?`; `OutcomeOverridden` carries the original line; `NightCalled` vs
  `NightStarted` (decision 7).
- R2 and R25 day numbering in `rules.md` needs rewording (decision 1). R13 example 5 (Final Shot) is S7's test.
- Re-verifying S3 would fail `S3.sh` because S4 renamed its `[A1] … notYet` test, as planned.
