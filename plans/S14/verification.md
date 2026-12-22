# S14 verification

## scripts/verify.sh S14 (final run 2026-12-21 after fix round 3, under `caffeinate -d -i -u`; base 5b84e15)
Exit 0 (the log ends with `PASS: S14`). Real output (the ok and PASS lines of `plans/.gate-verify-S14.log`):
```
ok: integrity (44 changed file(s) since 5b84e15)
ok: toolchain (349 tests passed)
ok: screenshots (98 in plans/S14/shots)
ok: strings-static (206 files)
ok: strings-rendered (99 view renders)
ok: offline (206 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S14: e2e titles passed in Chromium and WebKit
ok: S14: strings used exist in fa.json; data-latin is name or address
ok: S14: fa.json matches the plan rows; earlier keys unchanged
ok: S14: net module, God, themes A and C, TimerRing, engine, views, protocol, server, content, assets and earlier fixtures untouched
ok: S14: the phone and laptop day, card and end shots exist
ok: S14: no role name where none belongs; the end shots name every role; the dawn names the day
ok: S14: the player and public code read dayNumber and nightNumber only
ok: S14: logical CSS only, no Intl digits, no browser dialogs
ok: S14 checks
PASS: S14
```

Earlier runs: the first run failed on one check only, `FAIL: src/client/shared/phaseTitle.ts:6: Persian text outside the
string file` (strings-static); the text was in a doc comment and was replaced by an English comment (fix round 1; no check
changed). Fix rounds 2 and 3 answered the UI review; the gate passed after each.

## Tests failing before the code
Builder, at the base: 15 of the 18 `@S14` tests failed; the 3 that passed (two secrecy guards, R34) failed again after a
positive assertion was added to each (`plans/S14/tests-red.txt`). Fix rounds 2 and 3 added the ended-after-night test and the
no-buzz test, and a red run for them against the old code (a reconstruction; see `tests-red.txt`). After the code, all 20
`@S14` titles pass in Chromium and WebKit (40/40).

## Verifier
**Verifier:** PASS (round 3; rounds 1 and 2 also PASS; details in `plans/S14/verifier.md`: only owned paths changed, no test
or check weakened, the 59 new Persian keys are the plan table's, no role reaches a player or public client that may not see
it, the clients draw the end scene only when the server sends `ended`).
**UI review:** round 1 FAIL (11 findings), round 2 FAIL (N1 badge, N2 speaking highlight), round 3 PASS
(`plans/S14/ui-review.md`; fix round 3 used the stronger setting).

**Human check:** pending. The M4 device session (the trial dress rehearsal, at least 8 people or several phones, about an
evening, with the checklist in `plans/S14/plan.md`, "M4 device session") and the reading of the 59 new Persian keys are for
the user. S15 does not start until this says done or waived.

**Deferred 2026-12-21:** the user is remote, has no access to the Mac, and told the coordinator to continue with S15 so the
implementation can proceed (S15 started with this check still pending). This is a deferral, not a waiver and not done: the
check is to be asked for again at later steps and before the M4 milestone is called finished.

**Reviewed by recording 2026-12-21:** the user watched the S21 review clips (`build/mafia-review.zip`, copied to their Dropbox) and
said they agree with the coordinator's observations: some pages looked cut off (the verifier's product issues a to d in
`plans/S21/verifier.md`: the laptop's published last-move card cut off at 1280×720 in theme B, the eliminated phone's old day
number, the stale «نوبتِ سارا» banner, God's midday sheet missing from God's clip). This is not the real-device check: the M4
device check stays deferred. The user's exact list of cut-off pages is not recorded yet.

## Changed after approval (see plan.md and build-notes.md)
- S10's test «at night the phone shows only the dark screen» now expects exactly «شب معارفه» (plan decision 2), still with no
  button, input or image.
- Fix rounds 2 and 3 (UI review): the end scene routes `ended` before night in both apps (a game ended right after the night
  call now shows every role); `useBuzz` buzzes only when the own timer vanishes at its end; a compact outcome row (arch panel
  when alone); the badge inside the portrait; the highlight on the player whose running timer it is; a backdrop for the end
  scene; bigger TV text. The TV published-card body now cuts the leading «name:» in code (no new key); the test `[R16]` checks
  the heading and body exactly.

## Open points
- `/tweak`, cosmetic (UI review round 3): R3-1 minaret line through the dawn roster; R3-2 a sparkle on «کوتاه» in the midday
  scene; R3-3 ~200 px of empty stage under the outcome and tally panels; R3-4 a double gap between the name chips and the
  sentence.
- `/tweak`: a second no-buzz run that pauses below 450 ms of the end (the current test pauses ~30 s before it).
- Round-1 risks: test 16 learns the mafia from God's record; test 12 checks one phone; the `simpleSix` fixture was not built;
  the own paused turn says «نوبتت نگه داشته شده…» on a manual pause too (the player view has no `challenged`).
- A pause that arrives within network latency of the end can still buzz (unavoidable).
- The citizens' end backdrop draws a dome span that CSS hides (harmless).
- The build notes say "99 images"; there are 98 PNGs (99 is the view-render count).
- The architecture's "Audience filtering" line (S19, S20) is still to be edited by `/tweak`.
- The WebKit e2e tests need the Mac's display awake.

**Waived 2026-12-22:** asked again at the close of S18, the user chose "Waive both" for the M4 and M5 device checks. No device session was done; the human check is waived, not done. The pages cut off in the M4 recording (known issues a to d) are still open for `/tweak` or an "M4 review fixes" step. (M4 check; see `plans/S14/verification.md`)
