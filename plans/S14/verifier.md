# S14 verifier

Written by the coordinator from the verifier agent's report (the verifier is read-only). Round 1, judged against the
gate log `plans/.gate-verify-S14.log` (PASS), `tests-red.txt`, the diff from `5b84e15`, the code and the shots; no
browser was run by the verifier.

**Verifier:** PASS

- Gates: integrity, toolchain (349), screenshots (98), strings-static, strings-rendered, offline, rules-coverage
  (34/34), secrecy and all 8 S14.sh checks ok. Red run: 15 of 18 failed first; the 3 that passed (two secrecy guards,
  R34) failed again after a positive check was added to each.
- Owned paths: all changes under the owned paths, `plans/S14/` and `scripts/checks/S14.sh`; nothing in `shared/net`,
  `god/`, themes A and C, `TimerRing`, engine, views, protocol, server, content, assets or earlier fixture JSONs.
- Strings: `fa.json` has exactly the plan table's 59 new keys, text for text; no earlier key changed; no Persian
  literal in new src files.
- No weakened test: the one changed earlier test is the S10 night test (`toBe('')` to `toBe(t('phase.introNight'))`,
  still exact, still 0 buttons, inputs, images), within decision 2. `dayTen.json` byte-identical.
- Tests 1 to 18: titles match the plan and each checks what its rule's example says. Decisions 2 to 9 match in code.
- Secrecy: phone screens draw roles only from `me.ownRole` and `roster[].publicRole`; `LastMove` only from `view.card`
  (drawer only); the laptop `Day` tags roles from `publicRole`; `Tally` empty for a closed vote; `Lottery` never gets
  `redIndex`; `PublishedCard` only `view.card`; the midday guess uses only public state and does not depend on a Mayor;
  `End` draws only when `view.ended`. No leak found.

Risks and deviations (none blocks):
1. **Game ended at night shows no end scene.** `PublicApp.tsx` and `PlayerApp.tsx` check night before ended; if God
   calls the night after the winning elimination and then ends the game, the laptop stays dark and phones show only
   «بازی تموم شد» with no roles (breaks UX1/R34 for that path; shows less, not more). Fix: route ended before night.
2. `useBuzz.ts` can buzz early if the own timer is paused or extended within 0.5 s of its end.
3. Test scope: test 16 learns the mafia from God's record and checks it against the phones' own roles; test 12 checks
   one phone; the `simpleSix` fixture was not built (build notes).
4. The own paused turn says «نوبتت نگه داشته شده…» on a manual pause too (the player view has no `challenged`).
5. The M4 device session is human and not checked.

---

# Round 2 (after fix round 2)

Written by the coordinator from the verifier agent's report (read-only; no browser run; judged on the gate log,
`reports/e2e.xml` (40 tests, 0 failures), the diff from `5b84e15`, code and tests).

**Verifier:** PASS (round 2)

- Gate log covers the fix-round-2 tree; e2e 40/40 including the two new titles `[R34] a game ended right after the night
  call …` and `[UX4] pausing or extending the own timer near its end does not buzz`.
- Risk 1 fixed and covered: `PublicApp.tsx` and `PlayerApp.tsx` route `ended` before night; the new test fails without it.
- Risk 2 fixed by code reading (`useBuzz.ts` buzzes only at `endsAt` or when the timer vanishes within 0.5 s of its end);
  weaknesses: no red run for the two round-2 tests, the no-buzz test has about 100 ms margin and its 900 ms threshold is loose
  (a threshold under 500 ms would catch the old bug for certain).
- No test or check weakened; owned paths respected; no new Persian literal or fa.json key; no leak (the clients draw `End`
  only when `view.ended` is sent; the backdrop depends only on `view.ended.winner`).
- Still open, by choice: round-1 risks 3, 4, 5; a pause arriving within network latency of the end can still buzz; the dome
  span is drawn then hidden by CSS in the citizens' end backdrop (harmless).

---

# Round 3 (after fix round 3)

Written by the coordinator from the verifier agent's report (read-only; judged on the gate log, `reports/e2e.xml` (40 tests,
0 failures), the diff from `5b84e15`, code, tests and `tests-red.txt`).

**Verifier:** PASS (round 3)

- The gate covers the round-3 tree (no file newer than the gate log).
- `[R16]` drawer test: as strong as before and stricter (it asserts the content line starts with «name»:, the heading exactly
  the card name, and `[data-published-text]` exactly `publish_fa` without the prefix); only the dropped `name:` is no longer
  asserted, which is the intended change.
- The tightened no-buzz test (5 s turn, polled every 20 ms, extend below 450 ms) and the red-run evidence are credible; the
  "old code" is a reconstruction. Gap: only the extend happens near the end; the pause comes ~30 s before. A regression that
  buzzes on a pause near the end only would still pass (current code is correct). Fix would be a second run that pauses
  below 450 ms.
- New `[R26]` highlight assertions: good (exactly the running timer's owner is lit; nobody once paused).
- Nothing weakened; paths, strings, fixtures clean; `fa.json` unchanged in round 3 (59 keys); all six cards' `publish_fa`
  start with `name_fa + ":"`, so the prefix cut loses nothing (a line without the prefix is shown in full).
- Plan deviation, small: plan line 96 says the TV panel shows `cardPublic`; it now shows that line minus its leading «name:»
  (UI review N6; recorded in the build notes).
- No leaks: the highlight uses only `view.timer.playerId`; the card body only `cardPublic(view.card)`; player-side code
  unchanged in round 3.
- Doc inaccuracy: build notes say "99 images"; there are 98 PNGs in `plans/S14/shots` (99 is the view-render count).
- Still open, by choice: round-1 risks 3, 4, 5 and the pause-near-end test gap.
