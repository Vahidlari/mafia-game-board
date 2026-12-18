# S6 build notes (implementer)

## Failing first
`npx vitest run tests/engine` with the S6 tests and the updated S3/S4 tests written, before any S6 engine code:
`Test Files  11 failed | 5 passed (16)` · `Tests  123 failed | 45 passed (168)`. Every one of the 42 S6 tests failed.
Typical errors (count): `callNight refused: {"key":"notYet"}` (88, the S4 tests through the `night()` fixture),
`eliminate refused: {"key":"notYet"}` (15), `startSpeaker refused: {"key":"notYet"}` (6), `thresholds is not a
function` (5), `openVote refused: {"key":"notYet"}` (2), `speakingOrder is not a function` (1), the two `day`
records `expected { n: 1, startSeat: 3 } to deeply equal { n: 1, startSeat: 3, …(7) }`, and the renamed `[A1]`
`expected [ 'startSpeaker', …(18) ] to deeply equal [ 'drawCard', 'setCardChoice', …(1) ]`.

## After the build (2026-12-18, this Mac)
- `npm run typecheck` → exit 0. `npm run lint` → exit 0.
- `npm run test` → `Test Files  27 passed (27)` · `Tests  233 passed (233)` (JUnit at `reports/vitest.xml`).
- `bash scripts/checks/S6.sh` →
  ```
  ok: S6: every planned day-engine test passed
  ok: S6: ENGINE_KEYS match the S3, S4 and S6 string tables
  ok: S6: no role-id literal in src/engine/night/ or src/engine/day/
  ok: S6: only endGame writes GameEnded
  ok: S6 checks
  ```
  The first run of `S6.sh` failed check 3 (`src/engine/day/decide.ts:106 names role mayor`, the elimination cause
  `'mayor'`); fixed by the `DAY_POWER_CAUSE` constant below, not by changing the check.
- `scripts/verify.sh S6` was not run (left to the verifier; it runs the armed `screenshots` check: run it alone).

## Files
- New: `src/engine/day/{hooks,order,vote,mayor,timer,decide}.ts`, `tests/engine/day/{win,votes,speaking,mayor,flow}.test.ts`,
  `tests/fixtures/day.ts`, `scripts/checks/S6.sh`.
- Changed: `types.ts` (`DayRecord`, `DayStage`, `DayOutcome`, `DayVote`, `MayorChoice`, `LotteryPick`, `Published`),
  `events.ts`, `commands.ts` (`NOT_YET_COMMANDS` = the three card commands), `decide.ts` (`gameOver` guard, `startDay`
  from dealing with `introDay`, day commands to `planDay`), `evolve.ts` (every day event, `winHint`, `GameEnded`),
  `night/decide.ts` (`nightStarted` shared with `callNight`; `startNight` only from dealing with a full first night),
  `night/abilities.ts` (`USE_KEYS` entry for the day power), `roles.ts` (`DAY_POWER`), `keys.ts`, `index.ts`.
- Tests updated, titles kept: `core.test.ts` (`[A1]` rename per plan), `intro.test.ts` and
  `night/script-morning.test.ts` (`wrongPhase` for `startNight` with `introDay`; the full `DayRecord` in the two exact
  `day` assertions; two S4 tests that started a night from the day now use `callNight`), `fixtures/night.ts`
  (`night()` calls `callNight`; `cast()` takes an optional start seat).

## Implementation choices inside the plan (no game rule guessed)
- **Role-id literals.** The plan's `USE_KEYS.mayor = ['mayor']` and the cause `'mayor'` would put the role id
  `mayor` (also the action kind and an elimination cause) as a literal in `night/` and `day/`, which check 3 forbids.
  `roles.ts` exports `DAY_POWER: ActionKind = 'mayor'` and `events.ts` exports `DAY_POWER_CAUSE = 'mayor'`;
  `USE_KEYS` reads `[DAY_POWER]: [DAY_POWER]` (same key `mayor`), `day/mayor.ts` finds the holder by
  `action.kind === DAY_POWER`, and the Mayor's elimination uses `DAY_POWER_CAUSE`.
- **Tile chips.** `dayTiles` also carries tile-level `chips` (`silencedSkip` while speaking, `silentDefense` for a
  silenced defendant in defense); `challenge.chips` holds `challengeAfterSpoke`. Outside speaking, or before the first
  speaker, the challenge icon is disabled `wrongStage`.
- **Refusal keys chosen where the plan names none:** `startSpeaker` outside speaking/defense → `wrongStage`;
  `startChallenge` on a dead player, `pickLottery` on a player not tied or already picked, `callMayor` eliminating a
  non-defendant, `eliminate` on a dead player → `notATarget`; re-shuffling after a pick, a card number before the
  shuffle, `callMayor` when not due or already made → `wrongStage`; `eliminate` with a cause other than `other` →
  `badCommand`.
- **Counts.** `setVoteCounts` merges into the vote's counts (sending the whole sheet equals replacing); refused after
  the vote is applied. Counts after a posted tally are allowed (God may re-post); re-opening is refused once posted.
- **Published.** `VoteOpened` clears `published.tally`; `DayStarted` keeps only `morning` (and `card`, S7's).
- **Mayor.** `mayorCall` is computed in the `defense` stage only (where the call is made); `MayorCalled` with an
  effective `cancel` publishes `mayorCancel` and ends the day's votes; an effective elimination publishes
  `mayorEliminated` and `Eliminated{mayor}` follows. A non-effective call or a pass leaves the stage at defense.
- **Timers.** Timer commands need only a timer (no phase check): `NightCalled`, `DayStarted` and `GameEnded` clear it.
  `extendTimer` refuses `ms` that is not a positive integer with `badCommand`.

## For S7 / S8 (from the plan, unchanged)
- Hooks in `day/hooks.ts` return empty sets; S7 fills them (Green Path, Red Carpet, Dizziness).
- God-only: `day.vote.counts` of a closed vote, `day.mayor`, `day.lottery.redIndex`, `winHint`, every chip. Public
  boundary: `published` (tally only after `postTally`, outcome, lottery picks without `redIndex`).
- `scripts/checks/S4.sh` would now fail check 1 (renamed `[A1]`) and check 2 (S6 keys), as the plan reports.

## Fix round 1 (verifier FAIL: players removed with `eliminate{other}` after being listed)
Failing first: six new tests written; `npx vitest run tests/engine/day` → `Tests  5 failed | 43 passed (48)`. Failed:
`[R22] the only defendant leaves the table: …`, `[R22] a defendant leaves during the elimination vote: …`, `[R23] a
tied player who left the table cannot be picked, …`, `[R23] app cards: once the app has shuffled, a physical tap is
refused`, `[R26] a speaker who left the table grants no challenge; …`. `[R27] a defendant who left cannot be
signalled; …` passed already (defense order and the Mayor call already filter living players); kept as a guard.
Fixes:
- `voteSheet` counts only living accused: none left → outcome `nobody` (+ `noDefense`), one left → the one-accused
  rule. `openVote{elimination}` with no living defendant → `wrongStage` (the day ends; God calls the night).
  `setVoteCounts` for an accused who left → `notATarget`.
- `pickLottery`: a tied player who left → `notATarget`; a physical tap (no `card`) after the app shuffled → `wrongStage`.
- `callNight` during the lottery is refused only while every tied player is alive. **Open rule question for the user:**
  if a tied player leaves the table mid-lottery, does the lottery continue among the rest (one red card among fewer
  players) or end? The engine does not decide; God may continue picks or call the night.
- A speaker who left grants no challenge (`wrongStage`, icon disabled the same).
After: typecheck and lint exit 0; `npm run test` → `Test Files  27 passed (27)` · `Tests  239 passed (239)`;
`scripts/checks/S6.sh` (now listing the six new titles) → `ok: S6 checks`.
