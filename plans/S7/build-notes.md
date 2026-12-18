# S7 build notes (implementer)

## Failing first
`npx vitest run tests/engine` with the S7 tests, the fixtures and the two plan-named S6 updates written, before any
S7 engine code: `Test Files  6 failed | 14 passed (20)` · `Tests  42 failed | 172 passed (214)`. 40 of the 41 new
card tests failed, plus the two updated S6 tests (`[UX1] with a hint, play goes on; …`, `[A1] fold equals step-by-step
evolve over a full day: …`). Errors: `drawCard refused: {"key":"notYet"}` (36), the renamed `[A1]` `expected [
'drawCard', 'setCardChoice', …(1) ] to deeply equal []`, `expected undefined to deeply equal []` (`lastMoves`), and
two refusal mismatches. The one new test that passed before the code: `[R3] with the hint, God ends the game: no card
is drawn` (S6's `gameOver` guard already refuses `drawCard` after the end; kept as a guard).

## After the build (2026-12-18, this Mac)
- `npm run test` → `Test Files  31 passed (31)` · `Tests  281 passed (281)` (JUnit at `reports/vitest.xml`).
- `npm run typecheck` → exit 0. `npm run lint` → exit 0.
- `bash scripts/checks/S7.sh` →
  ```
  ok: S7: every planned last-move card test passed
  ok: S7: ENGINE_KEYS match the S3, S4, S6 and S7 string tables
  ok: S7: no role-id literal in src/engine/night/, day/ or cards/
  ok: S7: only endGame writes GameEnded
  ok: S7: no randomness in src/engine/cards/
  ok: S7 checks
  ```
- `bash scripts/checks/S6.sh` now fails (21): the renamed `[A1] card commands are refused with notYet` and the 20 S7
  keys, exactly as the plan's risk 3 reported. Past gate files are not changed.
- `scripts/verify.sh S7` was not run (left to the verifier; it runs the armed `screenshots` check: run it alone).

## Files
- New: `src/engine/cards/{data,deck,effects,decide}.ts`; `tests/engine/cards/{deck,night,day,mind}.test.ts`;
  `tests/fixtures/cards.ts` (`outByVote`, `draw`, `choose`, `publish`, `finishCard`, `passNight`, `drawer`);
  `scripts/checks/S7.sh`.
- Changed: `types.ts` (`CardChoice`, `LastMove`, `Game.lastMoves`, `card` script step, `NightRecord.insomnia`),
  `events.ts` (`CardChoiceSet`, `CardPublished{returns?, reveals?}`, `NightStarted.insomnia?`, `MayorCalled.spent?`),
  `commands.ts` (`NOT_YET_COMMANDS = []`, guard kept in `decide.ts`), `decide.ts` (card commands to `planCards`),
  `evolve.ts` (card events, `dizzyUntil`, spent Mayor power, Insomnia flag; the "not implemented" default is gone),
  `keys.ts`, `index.ts`, `night/{script,advise,resolve,decide,morning}.ts`, `day/{hooks,mayor,vote,decide}.ts`.
- Tests: `core.test.ts` (the old `[A1] card commands are refused with notYet` removed; its renamed successor is in
  `cards/deck.test.ts`), `fixtures/night.ts` (`card` slot).

## Deviation from the plan: eight more existing tests needed `finishCard`
The plan named two S6 tests that end a day in an elimination before the night. Six more do the same (S6 `win.test.ts`
three `[R1]` tests; S4 tests that `inject` an `Eliminated{vote}`: `[R9] the Dr. Lecter step offers only living
mafia-side players`, `[R10] Bodyguard dead, no Lecter save: the Godfather dies`, `[R28] inquiry on night 2 lists …`,
`[R5] mafia step note: …`, `[A1] fold equals step-by-step evolve over three nights and days`). With every card on by
default, decision 4 refuses their `callNight` with `cardPending`. Each got the plan's treatment, `finishCard(g)` before
the night; titles and assertions are unchanged and all pass. (The fixture deck order with seed 1 is Dizziness, Red
Carpet, Final Shot, …; `finishCard` enters no night input, so the card step changes no outcome.)

## Implementation choices inside the plan (no game rule guessed)
- **`CARD_DATA.effect`** (`notAccused`, `toDefense`, `guess`, `noNight`, `dizzy`, `shot`) is added to the planned
  `{when, choice}` so the night code can tell Final Shot from Dizziness without card-id literals. `cardFor(state,
  'greenPath' | 'redCarpet')` keeps the plan's signature.
- **Refusal order.** `drawCard`: `wrongPhase`, `badCommand`, `unknownPlayer`, `noDrawer`, `notATarget`, `cardDrawn`,
  `deckEmpty`. `setCardChoice`: `wrongPhase`, `noCard`, `cardPublished`, `noChoiceNeeded`, `badCommand` (wrong shape:
  a role on a target card, no or unknown role on a guess), `notATarget`, `roleNotOffered`. `publishCard`: `wrongPhase`,
  `noCard`, `cardPublished`, `choiceFirst`.
- **Publishing** is optional for every card except Beautiful Mind (decision 4); any published card sets
  `published.card` (name only; a Dizziness choice is never in `published`).
- **Beautiful Mind**: a guess whose target leaves the table after the guess is still checked on publishing (the
  role then becomes public for a dead player, which drops his night step per R29). Not a new rule; noted for review.
- **Dizzy Mayor**: `dizzy` is set only when the Mayor could otherwise act (alive, not bought, unused, not in
  defense); then the chips are `mayorCall` + `mayorDizzy` (no `mayorNoEffect`). A dizzy pass spends nothing.
- **Dizzy Detective**: the recorded answer is "citizen"; if God later moves the dizziness, the recorded gesture stands
  (same rule as S4 decision 6). The line for a dizzy step uses the recorded answer with reason `dizzyAnswer`.
- **Final Shot night, mafia step**: offers no tile and shows only `noMafiaShot` (not `godfatherDecides`/`mafiaAgree`),
  Sleepwalker night or not.
- **`VoteSheet.uncounted`**: living dizzy voters in seat order from the start seat; on an elimination vote only the
  eligible ones (same list that lowers the expected sum).
- **Dizziness is not voided by a Sleepwalker sacrifice**: R13 lists the mafia shot, Final Shot, Lecter and Joker only.

## Edge sequences tested (beyond the plan's titles)
`[R16] repeated card commands are refused; a choice may change until publishing` (double draw, double publish, choice
after publish, changed guess, wrong-shape choices, no card yet), `[R16] the lottery's eliminated player draws; undoing
a right Beautiful Mind publish puts the drawer back out`, `[R19] the card step's choice changed after later steps: the
dizzy step and its effects follow` (dizziness moved, set to "no action", not overridable, bad inputs). Removed players:
a Green Path or Red Carpet player who died or left has no effect; a player leaving by day draws nothing; the drawer's
offer lists living players only.

## For S8 (God-only, from the plan)
`lastMoves` and their choices (each draw also to its drawer; the card name and effect to the public only after
`CardPublished`), `dizzyUntil`, the step-0 input, `VoteSheet.uncounted`, `MayorCalled.spent`, every chip.
