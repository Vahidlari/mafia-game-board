# S7 verification

## scripts/verify.sh S7 (run 2026-12-18; base b33edcd)
Exit 0. Real output (tail of the log):
```
ok: integrity (33 changed file(s) since b33edcd205)
ok: toolchain (281 tests passed)
ok: screenshots (22 in plans/S7/shots)
ok: strings-static (88 files)
ok: strings-rendered (22 view renders)
ok: offline (88 source, 9 built files)
ok: rules-coverage (33 of 34 rules due)
ok: S7: every planned last-move card test passed
ok: S7: ENGINE_KEYS match the S3, S4, S6 and S7 string tables
ok: S7: no role-id literal in src/engine/night/, day/ or cards/
ok: S7: only endGame writes GameEnded
ok: S7: no randomness in src/engine/cards/
ok: S7 checks
PASS: S7
```

## Tests failing before the engine
`npx vitest run tests/engine` before any S7 engine code: `Tests 42 failed | 172 passed (214)`; 40 of the 41 new
card tests failed. The one that passed, `[R3] with the hint, God ends the game: no card is drawn`, is already
covered by the game-over guard.

## Verifier
**Verifier:** PASS (all decisions built; R3 and R13–R21 tests follow the rule examples; no existing test weakened;
no leaks; changed no repo file). **UI review:** not applicable (no screen).

## [R#] card tests (for the human check)
```
[R17] the drawer on day 2 chose P: the accusation vote of day 3 does not offer P
[R17] the drawer on day 2 chose P and P died that night: on day 3 the card has no effect
[R18] the drawer on day 2 chose P: day 3\'s accusation sends nobody, P alone is in defense and the one-accused vote follows
[R18] the drawer on day 2 chose P: day 3\'s accusation sends Q, P and Q are both in defense
[R19] P dizzy on day 3 with 9 voting: P\'s hand for Q is left out of Q\'s count; the sheet marks P uncounted and the threshold stays
[R19] the Mayor is dizzy on day 3: his power does nothing and is spent
[R21] 9 alive and voter V dizzy: P\'s 5 hands include V\'s, God enters the 4 counted, P does not go to defense
[R3] 3 mafia, 4 citizens: a citizen voted out (3 against 3): the hint says mafia and no card is drawn yet
[R3] with the hint, God ends the game: no card is drawn
[R3] with the hint, God continues: the drawer draws; a right Beautiful Mind guess brings him back, 3 against 4, the hint is gone
[R16] deck of Insomnia and Final Shot: after one is drawn, the next draw can only be the other
[R16] every enabled card drawn: a player voted out draws nothing
[R16] the Mayor eliminates a defendant: that player draws a card
[R16] a player who dies at night draws no card
[R16] a full game draws each enabled card at most once; with the deck off no card is ever drawn
[R16] the night waits for the day\'s card: drawn, its choice entered, Beautiful Mind published
[R16] repeated card commands are refused; a choice may change until publishing
[R16] the lottery\'s eliminated player draws; undoing a right Beautiful Mind publish puts the drawer back out
[R20] citizen drawer D names P as the Detective and P is: on publishing, D is alive again and P\'s role is public
[R20] mafia drawer: only citizen-side roles are offered
[R20] D names P as Simple citizen and P is one: D returns and P is shown as Simple citizen
[R20] D names P as the Doctor and P is Simple mafia: D stays out and no role is shown
[R20] P revealed as the Doctor and later dead: the next night has no Doctor step
[R13] Final Shot active and the Sleepwalker sacrifices himself: the drawer shoots citizen C and C lives
[R14] Final Shot active: the night opens with the drawer\'s step and the mafia step offers no shot
[R14] Final Shot at Simple mafia M with Dr. Lecter saving M: M dies
[R14] Final Shot at citizen C with the Doctor saving C: C lives
[R14] Final Shot at the Die-hard, shield whole, no Doctor save: he lives and his shield breaks
[R14] Final Shot at the Godfather with the Bodyguard alive: the Godfather dies, no redirect
[R15] Insomnia active: ending the day goes to the next day without a night script and every use is unchanged
[R15] Insomnia active: the Sleepwalker still has his use the next day
[R19] the Doctor is dizzy: he saves citizen C, the mafia shoot C, C dies
[R19] the Doctor is dizzy and saves himself: no effect, his self-save is spent
[R19] the Detective is dizzy: asked about Simple mafia M, the answer is a fixed "citizen" with a note that it is not real
[R19] the Professional is dizzy: he shoots citizen C and nobody dies, the Professional included
[R19] the Sleepwalker is dizzy: he sacrifices himself, the mafia act normally, he lives and his use is spent
[R19] the Die-hard with a whole shield is dizzy: the mafia shoot him, he lives and his shield breaks
[R19] a dizzy player\'s step is marked dizzy; the Joker\'s, Psychiatrist\'s, Seller\'s and Die-hard\'s choices are spent with no effect
[R19] dizziness covers that night and the next day only, and nothing published names it
[R19] the card step\'s choice changed after later steps: the dizzy step and its effects follow
```

**Human check:** pending (batched into the M2 check).

## Deviations from plan.md
- Eight existing tests (not two) needed the day's card finished before the night; titles and assertions unchanged.
- The implementer was interrupted by a usage limit and resumed; the verifier found nothing left unfinished.

## Open points
- Beautiful Mind: if the guessed player leaves the table before publishing, the drawer still returns and the
  absent player's role becomes public. Decide whether R20 means this.
- If God moves the Dizziness choice onto the Detective after a real "mafia" answer, the line reads `saysMafia`
  with the "not real" note.
- R19 example 6 and R21 example 3 assume per-voter hands (D11 has counters only); R20 names two moments.
- For S8: `lastMoves`, `dizzyUntil`, the step-0 input, `VoteSheet.uncounted`, `MayorCalled.spent` and the card
  step in `NightStarted.script` are God-only.
- Re-verifying S6 would fail `S6.sh` (renamed test, 20 new keys), as planned.
