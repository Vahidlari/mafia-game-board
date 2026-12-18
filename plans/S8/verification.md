# S8 verification

## scripts/verify.sh S8 (run 2026-12-18; base 7391052)
Exit 0. Real output (tail of the log):
```
ok: integrity (51 changed file(s) since 7391052dc8)
ok: toolchain (322 tests passed)
ok: screenshots (22 in plans/S8/shots)
ok: strings-static (105 files)
ok: strings-rendered (22 view renders)
ok: offline (105 source, 9 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S8: every planned S8 test passed
ok: S8: SERVER_KEYS match the S8 string table
ok: S8: src/views/ copies no state record wholesale
ok: S8: no console output outside the terminal module
ok: S8: the seven fixture games exist
ok: S8: secrecy is armed
ok: S8 checks
PASS: S8
```

## Tests failing before the code
Before any S8 code the new tests gave `Test Files 5 failed | 1 passed (6)`, `Tests 21 failed | 4 passed | 9
skipped (34)` (the 4 that passed are two engine-only tests and two unchanged S1 terminal tests).

## Verifier
**Verifier:** PASS (6 S8 test files rerun, 41 tests; own socket probes and about 6,800 random God commands: no role
leak, no corrupted game file, no stuck room; nothing weakened; changed nothing in the repo). **UI review:** not
applicable (no screen).

## [R#] and [SECRECY:*] tests (for the human check)
```
[SECRECY:player] across every fixture state, no player view holds a role but its own or a public one, nor a secret key
[SECRECY:public] across every fixture state, no public view holds a role, a side or a secret key before the end
[SECRECY:player] the leak detector flags a projection that spreads the full player record
[SECRECY:player] at night a player view is only the theme and the phase
[SECRECY:public] night deaths, the silenced, the bought and the inquiry list stay hidden until God publishes each
[R34] P is mafia: his roster shows the other mafia exactly like everyone else
[R34] D is dizzy: the public view equals the same state without dizziness
[R34] the inquiry listed the Doctor and a Simple citizen: no role is attached to any name on the public roster
[R1] a reached win leaves every player and public view unchanged until God taps End game
[SECRECY:player] God closes the game mid-day: every phone goes to the join view and no frame holds a role
[SECRECY:public] God closes the game mid-night: the public screen goes to the no-game view and no frame holds a role or a winner
[SECRECY:player] automatic dealing, every role, dizziness, purchase, inquiry, end: every phone frame passes the role, side and key checks
[SECRECY:public] automatic dealing, every role, dizziness, purchase, inquiry, end: every public frame passes the checks
[R31] automatic dealing: each phone's frames hold exactly its own role and the public socket none
[R34] P is eliminated: his reconnect snapshot holds no more roles than a living player's
[R34] God taps End game: the public screen and every phone get every player's role
[SECRECY:player] manual dealing with a right Beautiful Mind guess: every phone frame passes the checks
[SECRECY:public] manual dealing with a right Beautiful Mind guess: every public frame passes the checks
[R31] manual registration complete: P\'s phone shows the role God registered once the introduction night ends
[R3] with the hint, God taps End game: no card is drawn and the public screen shows the end
```

**Human check:** pending (batched into the M2 check).

## Deviations from plan.md
- `content/terminal.json` added to S8's owned paths with the user's approval (decision 1).
- `RefusalKey` is now `string` (`src/client/shared/store.ts`, not S8's, would not compile otherwise).
- The terminal test's key list gained the four new S8 keys.

## Open points (from the verifier, none fails an S8 criterion)
- After dealing, any phone on the LAN can claim an unclaimed player and receive that role without God's approval
  (decision 8 as approved).
- The gateway does not catch errors while handling a message: an error thrown inside the engine would stop the
  server (never triggered in the fuzz).
- A photo upload is read in full (up to 8 MB) before the token is checked; a refused or unsaved avatar change still
  answers 200.
- Undo removes the newest command even if a phone made it; undo after End game cannot take back roles already seen.
- A join token that never reaches the phone leaves the player claimed until God releases him.
- For S9: build the close-game control (`plan.md`, "For S9").
- Re-verifying S5 would fail `S5.sh` check 3 (`content/terminal.json` changed, as approved).
