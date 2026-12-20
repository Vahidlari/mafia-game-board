# S19 verifier — Day and night number in the views

**Verifier:** PASS

Base commit a4717ee (line 2 of `plans/ACTIVE`). I ran `scripts/verify.sh S19` myself on 2026-12-21 and got
`PASS: S19`: integrity (11 changed files), toolchain (343 tests passed), screenshots, strings-static,
strings-rendered, offline, rules-coverage (34 of 34), secrecy, and all 5 checks of `S19.sh` were ok. This matches
`plans/.gate-verify-S19.log`.

## Acceptance criteria (implementation plan, step S19)
- **The player and public views carry both numbers wherever they apply: met.** `tests/views/numbers.test.ts` covers
  each of the three first-night settings: intro (night 0, day 1, night 1, morning (1, 2), day 2, night 2), full
  (night 1, morning (1, 1), day 1, night 2) and introDay (day 1, night 1, morning (1, 2), day 2). Each check covers
  a mafia phone, a citizen phone and the public screen. Lobby, dealt and no game carry neither number. An ended game
  keeps its day number. Test 5 takes its expected values from the event log, not from the views code: it counts
  `DayStarted` and reads the last `NightStarted.n`. It runs over every prefix of every fixture game, for every player
  and the public screen. In `plans/S19/tests-red.txt`, all 7 new tests and the 3 changed tests fail before the `src/`
  change, so these tests would not pass if the behaviour were reverted. A mutation that uses `night.n` as the morning
  `dayNumber` would fail tests 1, 3 and 5.
- **Secrecy tests pass unchanged; no role or secret state is added: met, with the deviation that was approved.**
  The only edit to a secrecy test adds `nightNumber` to the exact night shape in `tests/views/secrecy.test.ts`. That
  is plan decision 3, given to the user for approval, and the user said "go ahead". Every other `[SECRECY:*]` test
  is untouched and passes. `phaseNumbers` (`src/views/shared.ts`) reads only `game.phase`, `game.night?.n` and
  `game.day?.n`, and sets the fields one by one.
- **Existing tests keep every assertion; exact shapes gain only the two fields: met.** The diff touches only the
  5 lines named in the plan: secrecy.test.ts lines 91, 101 and 102, game-secrecy lines 134 (now `=== 5`, plus its
  comment) and 138, and game-commands line 107. No title changed. `S19.sh` check 3 confirms that no removed line
  was lost and that no file's count of `expect(` went down.
- **No file under `src/client/` changed: met.** The integrity check passes, and `git status` lists only
  `src/views/{player,public,shared,types}.ts`, the 3 test files, the new `tests/views/numbers.test.ts`,
  `scripts/checks/S19.sh` and `plans/S19/`. All of these are owned paths or allowed. Nothing under `src/protocol/`
  changed, as the plan expected.

## Plan-specific checks
- Field names, the numbers each phase carries, `n` kept, intro night = 0: all match decisions 1, 2, 4 and 5.
  `god.ts`, `join.ts`, `step.ts`, `index.ts` and `tests/helpers` are unchanged.
- `S19.sh` implements all 5 planned checks. Check 5 goes further than planned and also catches new untracked files
  under `tests/helpers`. No other check script, npm script or gate file was changed or weakened.
- No Persian strings were added, and the plan lists none.

## Leak and rule review
- **At night:** the phone view is `{kind, audience, theme, phase, nightNumber}`. The number comes from
  `NightStarted.n`, which is `previous + 1` (or 0 for the intro night). Nothing changes it during a night: only
  `NightStarted` writes `night.n`. So it is the same for every player and cannot change while God calls roles.
  Test 6 walks every step of night 1 with inputs, and the manual intro night with `registerRole`, and the phone JSON
  stays identical throughout. The A3 protocol test (no phone frame during a whole night) still passes.
- **In the morning:** `dayNumber = day.n + 1`, the same `nextDay` the engine uses in `NightConfirmed`. Neither
  number depends on deaths, published items or any player. An Insomnia night (NightStarted and NightConfirmed in one
  tap) just moves the count forward, and the Insomnia card is public anyway.
- **Snapshot, reconnect, restart, undo:** all go through the same view functions, and the numbers depend only on the
  phase. The A6 restart-mid-night test checks that the reconnect snapshot is identical. Log text, errors and the God
  view are unchanged.
- I found no case where a client learns a role, whether an alive role is absent, or a night choice.

## Notes (do not block)
- The test title `[SECRECY:player] at night a player view is only the theme and the phase` is now slightly out of
  date. It was kept on purpose because `S8.sh` names it (plan "Reported" item 2).
- The architecture's "Audience filtering" line ("phase ... nothing more" at night) should now say "the phase and the
  night number". The plan leaves this to a `/tweak`, so it is still open.
- The implementer saw two intermittent failures in the build log, outside S19's code: an `[A5]` timer boundary
  case, and a socket `describe` block in game-secrecy that was skipped once. Neither happened in my run
  (343/343 passed).
