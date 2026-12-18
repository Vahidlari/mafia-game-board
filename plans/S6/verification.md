# S6 verification

## scripts/verify.sh S6 (run 2026-12-18, after fix round 1; base 6be8da8)
Exit 0. Real output (tail of the log):
```
ok: integrity (28 changed file(s) since 6be8da868e)
ok: toolchain (239 tests passed)
ok: screenshots (22 in plans/S6/shots)
ok: strings-static (84 files)
ok: strings-rendered (22 view renders)
ok: offline (84 source, 9 built files)
ok: rules-coverage (25 of 34 rules due)
ok: S6: every planned day-engine test passed
ok: S6: ENGINE_KEYS match the S3, S4 and S6 string tables
ok: S6: no role-id literal in src/engine/night/ or src/engine/day/
ok: S6: only endGame writes GameEnded
ok: S6 checks
PASS: S6
```

## Tests failing before the engine
`npx vitest run tests/engine` with the tests written and no S6 code: `Tests 123 failed | 45 passed (168)`, all 42
S6 tests among the failures. Fix round 1: `npx vitest run tests/engine/day`: `Tests 5 failed | 43 passed (48)`
(the sixth new test, an [R27] guard, already passed).

## Verifier
**Verifier:** PASS (re-review after fix round 1; no legal sequence found that sticks the day or breaks an R# rule;
no leaks; changed no repo file). First review: FAIL — the only defendant leaving the table left the day stuck in
the lottery (R22), and two lottery gaps (R23). Fixed in round 1. **UI review:** not applicable (no screen).

## [R#] day tests (for the human check)
```
[R30] introduction day: speaking only, votes refused, then night 1 with the action steps
[R27] P and Q in defense, Mayor unused, signals Q: Q is eliminated and no vote is held
[R27] P and Q in defense, Mayor signals cancel: nobody is eliminated that day
[R27] only P in defense: no Mayor call, the one-accused vote runs
[R27] the Mayor in defense with P: the call is marked no effect
[R27] the Mayor dead, role not public, two in defense: the call is still made
[R27] bought, used or dead Mayor: no effect; dead and public: no call; the vote waits for the call
[R27] a defendant who left cannot be signalled; with one living defendant left there is no call
[R26] seats 1–9, 4 eliminated, start seat 8: order 8, 9, 1, 2, 3, 5, 6, 7
[R26] S granted a challenge to P: Q\'s icon is disabled "this speaker already granted a challenge"
[R26] P took a challenge this round: his icon is disabled "challenge already taken this round"
[R26] S has 25 s left: the challenge pauses him at 25 s and he resumes from 25 s
[R26] pause, resume and extend change the running timer; a system timerElapsed before the end is refused
[R26] no challenge during defense; one long turn each
[R25] P silenced on the night before: his long turn is skipped and the console moves to the next speaker
[R25] P silenced: his challenge icon is disabled "silenced today"
[R25] P silenced and in defense: he counts as a voter in the accusation vote and his defense timer runs
[R33] speakingOrder follows a moved seat
[R26] a speaker who left the table grants no challenge; a player who left takes none
[R21] 9 alive: 5 hands send P to defense, 4 do not
[R21] 10 alive: 5 hands send P to defense
[R21] V raises for both P and Q: both counts include him
[R21] thresholds use living and eligible counts, never the counted hands
[R21] the accusation sheet lists every living player in seat order from the start seat
[R22] 9 alive, P alone in defense: 4 of 8 eligible eliminate P, 3 do not
[R22] P 4, Q 3 with 7 eligible: P is eliminated
[R22] P 3, Q 3, R 0 with 6 eligible: P and Q go to the death lottery
[R22] P 4, Q 2 with 7 eligible: the console warns 6 of 7 entered
[R22] nobody in defense: no elimination vote and the day ends without an elimination
[R22] defense turns run in seat order from the start seat; defendants are not eligible
[R23] P and Q tied, P calls card 2 and it is red: P is eliminated, Q stays
[R23] P, Q and R tied: exactly one is eliminated, for any shuffle
[R23] physical cards: God taps the eliminated player
[R24] open accusation vote: after the tally is posted, published shows each accused\'s counted votes
[R24] closed elimination vote: applying publishes only who was eliminated; the tally cannot be posted
[R24] defaults: accusation from the setting, one accused open, several closed; God can switch before the result
[R22] the only defendant leaves the table: no elimination vote, the day ends without an elimination
[R22] a defendant leaves during the elimination vote: only living defendants are counted
[R23] a tied player who left the table cannot be picked, and the night can then be called
[R23] app cards: once the app has shuffled, a physical tap is refused
[R1] 3 mafia, 4 citizens: mafia kill A, the Professional shoots citizen B: 3 against 2, the hint says mafia
[R1] 2 mafia, 3 citizens: a citizen voted out: 2 against 2, the hint says mafia
[R1] 1 mafia, 2 citizens: the last mafia voted out: the hint says citizens
[R1] 1 mafia, 2 citizens: mafia kill a citizen, the Professional kills the last mafia: citizens, checked first
[R1] the hint is set after night confirmation and after each Eliminated; no command but endGame writes GameEnded
```

**Human check:** pending (batched into the M2 check).

## Deviations from plan.md
- Named constants `DAY_POWER` (`roles.ts`) and `DAY_POWER_CAUSE` (`events.ts`) replace the literal `'mayor'`
  (check 3 forbids role names in `night/` and `day/`); same values.
- Day tiles carry a `chips` field for "silenced today".
- Refusal keys the plan did not name are listed in `build-notes.md`.

## Open points
- Rule question for the user: a tied player leaves the table during the death lottery. Today God may keep picking
  or call the night.
- Engine reading to confirm: when one of two defendants leaves during a closed vote, the one-accused threshold
  applies to the other and the vote stays closed.
- A speaker who leaves mid-turn keeps the long-turn timer until God starts the next speaker.
- For S7: R21 example 3 (a dizzy voter's hand) with counter-only votes.
- For S8: closed-vote counts, `day.mayor`, `MayorCalled.effective`, `redIndex`, `winHint` and every chip are
  God-only.
- Re-verifying S4 would fail `S4.sh` (renamed test, more engine keys), as planned.
