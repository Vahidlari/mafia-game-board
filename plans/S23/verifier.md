# S23 verifier, round 1 (verifier report, written by the coordinator)

**Verifier: PASS.** No leak, no weakened test, no file touched outside the owned paths. The verifier did not run `verify.sh`, the review or the shots; it relied on `plans/.gate-verify-S23.log` (`PASS: S23`) and ran vitest on the three reveal test files plus `tests/protocol/game-schemas.test.ts`: 4 files, 18 tests passed.

## Criteria
1. **Engine.** `src/engine/decide.ts:101-107` checks the reveal before the `gameOver` guard: a payload that is not an empty object gets `badCommand`, the reveal before the end `wrongPhase`, a second one `gameOver`, otherwise one `RecapRevealed`. `evolve.ts:338` sets `revealed` only when the game has ended. Engine tests cover every prefix of the `end` and `endRecap` games (more than 300 states) and folding the log without the reveal. Undo order is right (`room.ts:222`); protocol test 15 undoes the reveal first, then the end (which removes the history file); test 16 covers the restart.
2. **Secrecy.** `player.ts:39` and `public.ts:76` choose `fullRecap` only inside the `game.ended` branch; `view.ended` is still `{winner}`, so `revealed` never reaches a phone or the laptop. Views tests assert no `revealed` key, no recap before `GameEnded`, exactly the room recap before the reveal, exactly God's recap after it, and an empty leak check on every prefix of `end`, `endRecap` and `endLong`. The Dizziness card has `choice: 'none'` (`cards/data.ts:19`). Protocol tests 13 and 14 check every recorded phone and laptop frame. `tests-red.txt:108-121` shows all four secrecy tests failing on a deliberate leak. The e2e test shows the room recap coming back after the undo hold.
3. **Deviations, all accepted.** `game-schemas.test.ts:13`: only `toBe(38)` to `toBe(39)`, as strict as before (`S23.sh` check 6 allows exactly that diff). The theme-C phone note uses bold `--accent-dim` because `--danger` measured 3.57:1 on `--surface`. The `god.css` fixes are scoped to `.end`, `.page:has(> .end)` and `.end ~ .god-actions`; the `recap.css` fixes to `.recap--phone > header` and the note and role sizes on `.recap--god`.
4. **Text.** `rules.md` changes only R16, R19 and R34, matching the plan word for word. One architecture row. `fa.json` gains one key, `god.end.reveal` = «همه‌چی رو به همه نشون بده». No Persian outside `fa.json`.
5. **Owned paths:** all respected (apart from the new `scripts/checks/S23.sh` and `plans/S23/`).
6. **Tests 9 and 17 not red first: acceptable.** Test 9 pins behaviour that decision 3 keeps from S17. Test 17's accepted empty payload was red.

## Findings
1. **Low**, `docs/design/rules.md:684-686`: R34's third bullet still says the public screen "never receives a dizzy player... or a night input", with no "while the game runs"; after the reveal it does receive the Dizziness pick. The new bullet at :678 is more specific. A one-line rules fix. (Sent to the implementer as fix round 1.)
2. **Low**, `src/client/god/god.css:1763-1797` and `src/client/themes/recap/recap.css:105-117`: these change how S17's God end screen looks (out rows dashed instead of faded, larger roster text) and the size of God's recap notes. The plan did not name this; its whole-page 15 px check forced it. The user should know.
3. **Info**, `src/engine/decide.ts:103`: the engine's own payload-key check is never reached by a test, because the strict schema refuses first. Acceptable as defence in depth.
4. **Info**, `src/client/god/End.tsx:57`: nothing stops a double tap; a fast second tap gets a `gameOver` refusal and no state changes.

No leak or rule risk found. As before (S17 and the R19 example), the dizzy Detective's missing night-7 line is visible to the room before the reveal; the rules accept that.
