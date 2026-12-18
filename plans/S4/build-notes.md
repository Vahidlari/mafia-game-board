# S4 build notes (implementer)

## Failing first
`npx vitest run tests/engine` with the S4 tests written and only the S3 engine present:
`Test Files  6 failed | 4 passed (10)` · `Tests  78 failed | 43 passed (121)`. Typical errors: `startNight refused:
{"key":"notYet"}` / `{"key":"wrongPhase"}`, `registerRole refused: {"key":"roleNotInGame","params":{"role":"simpleMafia"}}`,
missing exports (`advise`, `resolveNight`, `morningItems`, `nightScript` undefined). The 78 failing tests:
```
[A1] day and card commands are refused with notYet
[A1] fold equals step-by-step evolve over three nights and days
[A2] a role that reuses "save" under another id saves
[R10] Bodyguard dead, no Lecter save: the Godfather dies
[R10] Lecter saved the Bodyguard against a direct shot: lives, shield whole
[R10] Professional step chips: citizen, Lecter-saved, Godfather with Bodyguard, first direct shot
[R10] direct shot, broken shield, no save: the Bodyguard dies
[R10] direct shot, whole shield: the Bodyguard lives, the shield breaks
[R10] shot at the Godfather, Bodyguard alive and unsaved: Bodyguard dies, Godfather lives
[R10] shot at the Godfather, Lecter saved the Bodyguard: nobody dies
[R10] shot at the Godfather, Lecter saved the Godfather: Bodyguard dies, Godfather lives
[R11] Joker marked M on night 2: answer about M on night 3 is "mafia"
[R11] Joker marked citizen C tonight: answer "mafia"
[R11] Joker marks himself: answer "citizen", mafia-side mark spent
[R11] Joker marks the Godfather: answer "citizen", mafia-side mark spent
[R11] citizen mark spent: citizen-side tiles disabled "citizen mark already used"
[R11] the Godfather: answer "citizen"
[R11] unmarked Simple mafia: answer "mafia"
[R12] Bodyguard bought: a shot at the Godfather kills him unless Lecter saved him
[R12] Die-hard with a whole shield bought on night 2, shot on night 3 unsaved: he dies
[R12] Doctor bought on night 3: night 4's Doctor step is a fake wake "ability sold" and its input has no effect
[R12] Godfather bought on night 2: answer on night 2 is "citizen"
[R12] Godfather bought on night 2: answer on night 3 is "mafia"
[R12] Seller buys the Doctor on night 3, the Doctor saves C that night: C lives
[R12] Seller buys the Godfather on night 2: "citizen" that night, "mafia" on night 3
[R12] bought Godfather: no Bodyguard redirect
[R12] purchase used: the Seller's later step is a fake wake
[R13] sacrifice night: voided mafia-side inputs spend no use
[R13] sacrifice: Joker marked C, answer about C is "citizen"
[R13] sacrifice: Lecter saved M, the Professional shoots M, M dies
[R13] sacrifice: the Bodyguard still takes the shot at the Godfather
[R13] sacrifice: the mafia point at unsaved C, C lives
[R25] both silences used: the Psychiatrist step is a fake wake
[R25] the Psychiatrist step does not offer his own tile
[R28] Die-hard step chip: inquiries left
[R28] a bought eliminated Doctor is listed as Doctor
[R28] both inquiries used: the Die-hard step is a fake wake
[R28] inquiry on night 2 lists Godfather, Doctor, Professional, Simple citizen in fixed order, no names
[R28] the Die-hard asks and is killed that night: the list is still announced
[R29] Joker alive with both marks used: called as a fake wake
[R29] a fake wake's pause is between 5 and 9 seconds
[R29] dead Doctor listed by an inquiry: no Doctor step next night
[R29] dead Doctor, no inquiry: called as a fake wake
[R29] morning items in order: end, dead in seat order, silenced, bought, inquiry; out of order is refused
[R29] no Seller in the setup: no Seller step on any night
[R29] one pause per step, all 5000–9000 ms, same seed same pauses
[R2] 3 mafia and 4 citizens, the Sleepwalker sacrifices: 3 against 3 and winCheck says mafia
[R2] the Sleepwalker who sacrificed is in the next morning's dead list by id only, no role or cause
[R30] automatic dealing: the introduction night has one mafia step, no inputs, then day 1
[R30] full first night: night 1 has the action steps; manual adds the registration steps first
[R31] tapping a player as mafia registers Simple mafia even with none in the list
[R4] an override changes the confirmed effect and is logged with the original line
[R4] confirm is refused until every step is walked; inputs only on reached steps
[R4] mafia shoot the Detective: his answer that night stands and is recorded
[R4] mafia shoot the Doctor who saved himself: the Doctor lives
[R4] mafia shoot the Professional, he shoots an unsaved Dr. Lecter: both die
[R4] mafia shoot the Professional, he shoots the Godfather, no Bodyguard: both die
[R4] overrides: allowed outcomes per line; the answer line is refused
[R5] mafia step note: Godfather decides; dead or bought Godfather: mafia agree
[R5] mafia target C, Doctor saved C: C lives
[R5] mafia target C, Doctor saved D: C dies
[R5] no shot: nobody dies from the mafia
[R5] the mafia step offers no mafia-side player
[R6] broken shield, Doctor saved him: lives
[R6] broken shield, no save: the Die-hard dies
[R6] mafia step chips for the Die-hard: whole, broken
[R6] whole shield, Doctor saved him: lives, shield still whole
[R6] whole shield, no save: the Die-hard lives, the shield breaks, the morning shows nothing
[R7] Doctor saved mafia M, the Professional shoots M: M dies
[R7] P saved on night 1 is offered on night 2
[R7] self-save used: the Doctor's own tile is disabled "self-save already used"
[R8] Professional shoots Simple mafia M, Dr. Lecter saved someone else: M dies
[R8] Professional shoots citizen C whom the Doctor saved: C lives, the Professional dies
[R8] Professional shoots the Die-hard with a whole shield: unharmed, shield whole, the Professional dies
[R9] Dr. Lecter saved M, the Professional shoots M: M lives
[R9] Lecter's self-save used: his own tile is disabled "self-save already used"
[R9] the Dr. Lecter step offers only living mafia-side players
[UX14] every reason key the engine can return is in ENGINE_KEYS
```

## After the build (2026-12-18, this worktree)
- `npx vitest run tests/engine` → 10 files, 121 tests passed. `npx vitest run` → 20 files, 170 passed.
- `npm run typecheck` clean; `npm run lint` clean; `bash scripts/checks/S4.sh` → `ok: S4 checks`.
- `S4.sh` shown to fail on a renamed test case and on a role-id literal placed in `src/engine/night/`.
- Two hand mutations (sacrifice no longer voids mafia steps; Lecter save on the Bodyguard ignored) each made
  night tests fail (4 and 1); restored.
- `scripts/verify.sh S4` not run (orchestrator runs it; it builds and starts Chromium).

## Choices inside the plan's latitude (for the verifier and the user)
- **Spent uses follow the inputs, not the overrides.** Overriding `silence:` / `purchase:` / `inquiry:` to
  `none` cancels the effect, but the Psychiatrist's / Seller's / Die-hard's use is still spent (he chose).
  Decision 6 does not say; if the user wants a refund, it is a small change in `resolve.ts` `effectsOf`.
- The Bodyguard covers the player whose role has the `finalSay` passive while he is active (alive, not
  bought), so decision 4 holds through the passive, without a role id.
- Professional step, Godfather tile: `bodyguardTakesShot` unless Dr. Lecter saved the Bodyguard tonight (then
  no chip: the shot changes nothing); `lecterSavedTarget` on a directly saved mafia tile; `bodyguardShieldWhole`
  only while the shield is whole and no Lecter save.
- Detective step: every tile carries its answer chip (plus `jokerFlipped` when a real Joker mark flips it);
  the chosen target's answer chip is also a step note, and `answer` is set.
- Full first night with automatic dealing: action steps only (no `introMafia`); manual: `introScript` then the
  action steps (Dr. Lecter is a special role, so he is on the registration part too).
- The mafia team step is present while the deal list's mafia outnumber the dead mafia-side players (works
  before manual registration on a full night 1).
- Overrides are allowed before every step is walked; only `confirmNight` waits for the walk.
- `startDay` from the morning also checks `registrationIssues` (empty for automatic dealing).
- Intro night keeps `fakeWakePausesMs: []` (S3 test); every later night draws one pause per step.

## Fix round 1 (2026-12-18, verifier FAIL: stale inputs after the Sleepwalker input changes; answer recomputed)
**Failing first** — `npx vitest run tests/engine/night/revalidate.test.ts` before the fix, `Tests  5 failed (5)`:
```
× [R5] sacrifice taken back after the mafia pointed at a mafia-side player: the stale target is not shot
    AssertionError: expected [ 'p5' ] to deeply equal []
× [R11] citizen mark spent, a citizen marked on a sacrifice night that is taken back: no second citizen mark
    AssertionError: expected { markCitizen: 2 } to deeply equal { markCitizen: 1 }
× [R9] self-save spent, a self-save set on a sacrifice night that is taken back: no second self-save
    AssertionError: expected { Object (key, subject, ...) } to match object { outcome: { key: 'dies' }, …(1) }
× [R11] the Joker's mark changed after the Detective's answer: the answer is recorded as given
    AssertionError: expected 'citizen' to be 'mafia'
× [R13] sacrifice set after the Detective's answer: the answer is recorded as given
    AssertionError: expected { key: 'saysCitizen' } to deeply equal { key: 'saysMafia' }
```
**Fix (re-check at resolve, not clearing):**
- `advise.ts`: new `validInputAt(state, i, roles)`: a stored input counts only while its target is still offered
  and not greyed on that step now (same rule `setNightInput` applies). `offeredTiles` is split into a chip-free
  `offers` (no input read except fake-wake status, so no recursion) plus chips. `realTargets`, `advise` and
  `resolveNight` read inputs through `validInputAt`. A stale input counts as no input: no line, no spent use.
  The stored input stays in the log (nothing deleted); if God turns the sacrifice on again it counts again.
- `types.ts` `Choice` gains `answer?: 'mafia' | 'citizen'`; `setNightInput` on an `ask` step records the answer
  computed at that moment in `NightInputSet`; `resolveNight` and `advise().answer` use the recorded answer, so a
  later change of the Joker's mark or the Sleepwalker's input never rewrites what God already gave (decision 6).
  A new Detective input (another gesture) records a new answer. Schema delta for the architecture:
  `NightInputSet.choice.answer`.
- `scripts/checks/S4.sh` check 1 lists the five new titles.
**Choice for the user (not a game-rule guess, but noted):** with a recorded answer, the Joker's mark changed after
the answer still spends the Joker's use per the final input, while the answer line keeps what was said.
**After:** `npx vitest run tests/engine` → 11 files, 126 passed; `npx vitest run` → 22 files, 191 passed;
`npm run typecheck` and `npm run lint` clean; `bash scripts/checks/S4.sh` → `ok: S4 checks`. The verifier's probe
(`npx tsx …/probe.ts`) now prints `A deaths [] []` and `B joker uses { markCitizen: 1 }` (npx fetched `tsx`
into its cache to run it; nothing added to the project). `scripts/verify.sh S4` not run (as instructed).
