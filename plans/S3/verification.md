# S3 verification

## scripts/verify.sh S3 (run 2026-12-18)
First run, real output (tail):
```
FAIL: outside the step's owned paths: .claude/skills/build-range/SKILL.md
FAIL: outside the step's owned paths: CLAUDE.md
ok: toolchain (95 tests passed)
ok: screenshots (22 in plans/S3/shots)
ok: strings-static (68 files)
ok: strings-rendered (22 view renders)
ok: offline (68 source, 9 built files)
ok: rules-coverage (4 of 34 rules due)
ok: S3: every planned engine test passed
ok: S3: ENGINE_KEYS match the plan's string table
ok: S3: no globalThis, console, Math.random, Date, require or dynamic import in src/engine/
ok: S3: eslint.config.js changed only in the engine purity list
ok: S3 checks
FAIL: S3
```
The only failure was `integrity`: commit `a7f29f2` (the user's own `/build-range` skill, made after the S3 plan
commit `2219117`) touched `CLAUDE.md` and `.claude/skills/`. With the user's approval, line 2 of `plans/ACTIVE`
was moved to `a7f29f2`; `node scripts/checks/global/integrity.mjs S3` then printed
`ok: integrity (26 changed file(s) since a7f29f2091)`. **The full `verify.sh S3` was not rerun after that**
(user: no need); every other check above passed in the first run and no file changed afterwards except
`plans/ACTIVE`.

## Tests failing before the engine
`npx vitest run tests/engine` before `src/engine/` existed: 7 files failed on the missing
`../../src/engine/index.ts` import, no test ran. Once the engine existed, the only failure left was
`[A8] lint: globalThis.Date and console in the engine fail` (expected [] to include 'no-restricted-globals'),
fixed by the `eslint.config.js` change of decision 1.

## Verifier
**Verifier:** PASS (independent run: `npm test -- tests/engine` 7 files / 46 tests passed, `S3.sh` ok, `tsc --noEmit`
clean, rules-coverage ok; all 7 acceptance criteria met; `roles.ts` compared row by row with rules.md; no
leakage in S3; changed no tracked file). **UI review:** not applicable (no screen).

## [R30] to [R33] tests (for the human check)
- R30 (`tests/engine/intro.test.ts`): automatic dealing: one mafia step, no inputs, then day 1; manual with
  Doctor, Detective, Godfather: mafia, then Godfather, Doctor, Detective; manual intro night calls every dealt
  special role in night order, Mayor last; after the introduction night nobody has died and no use is spent; the
  introduction night starts only from dealing, and day 1 only from it.
- R31 (`tests/engine/dealing.test.ts`): automatic dealing gives every seated player exactly one role; manual 3 of
  4 mafia gives "mafia: 3 of 4" and day 1 is refused; Doctor tapped twice is reported; the registered role is the
  player's role; a correction after day 1 is a `RoleRegistered` event; untapped players are Simple citizens,
  tapped mafia without a special role are Simple mafia; registration refusals.
- R32 (`tests/engine/setup.test.ts`): 8 players with 4 mafia refused; 12 with 4 mafia accepted; 12 with 2 mafia
  accepted with warning; Bodyguard without Godfather warns; 21 players refused; refused: no mafia, 5 players,
  special role twice, more roles than players, Detective before Joker; warnings: Joker without Detective,
  Dr. Lecter without Professional; 6 and 20 players accepted; 3 or 5 mafia in 12 no warning; confirm dropped by
  lobby/settings change; `changeSettings` bad shape.
- R33 (`tests/engine/seating.test.ts`): tapping C, A, F, B, E, D seats C 1 and D 6; moving B from seat 4 to 2
  shifts the seats between.

**Human check:** done (user, 2026-12-18: "go ahead" after being shown the test names above; no test name was
reported as wrong).

## Open points for later steps (from verifier and implementer, shown to the user)
- Mafia-step tap when no Simple mafia is in the role list: engine refuses `simpleMafia` as `roleNotInGame`, so
  "mafia: n of m" cannot build during the mafia step. S4 or S9 must allow "tapped as mafia" or the UI must skip it.
- R31 example 2 ("next step is disabled") is read as "day 1 refused while registration mismatches".
- `startDay` from the introduction night is not guarded against an unwalked script.
- S4 must keep the intro-step input refusals tested (the `notYet` tests in `intro.test.ts` are to be updated,
  not deleted). "No use is spent" is weak alone; the no-`NightConfirmed`/`Eliminated` assertion carries it.
- `SetupConfirmed` payload shares its `roleList` array with state (harmless: `evolve` copies).
- Architecture `ack{refused{key}}` has a closed list of six keys vs `{key, params}` in the schema: S8 must widen it.
- S8's views must never forward raw events, `night.steps` or registration notes to players or the public screen.
- S6 should check `speakingOrder` follows a moved seat (R33 example 2 is tested only through seat order here).

## Deviations from plan.md
- `confirmed` holds `{ warnings, playerCount }` (plan sketched `{ warnings }`).
- `startNight` is refused `notYet` for first-night `full` / `introDay` (decision 4; S4 and S6 own those).
- Extra `badCommand` refusals: empty name, name over 12 characters (UX9), repeated player id, bad avatar.
- Both `RolesDealt` and `DeckShuffled` move the game to the dealt phase (manual dealing emits only `DeckShuffled`).
- Extra tests beyond the plan list (refusal edge cases, full intro call order, settings shape, one `[A1]`
  envelope test).
- `plans/ACTIVE` base moved to `a7f29f2` (see above).
