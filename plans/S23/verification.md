# S23 verification

## scripts/verify.sh S23 (final run 2026-12-22 after fix round 1, under `caffeinate -d -i -u`; base 8633e6a)
Exit 0 (the log ends with `PASS: S23`). Real output (the ok and PASS lines of `plans/.gate-verify-S23.log`):
```
ok: integrity (31 changed file(s) since 8633e6a)
ok: toolchain (402 tests passed)
ok: screenshots (253 in plans/S23/shots)
ok: strings-static (290 files)
ok: strings-rendered (253 view renders)
ok: offline (290 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S23: e2e title 18 passed in Chromium and WebKit in every theme; every S17 case and earlier UX1 and secrecy case that ran passed
ok: S23: vitest titles 1-17 and every vitest title of the base commit passed
ok: S23: one new string, god.end.reveal, with the table text; every other key unchanged; strings used exist; data-latin is name or address
ok: S23: engine night/day/cards and recap.ts, server but room.ts, client but god, fa.json and the recap rows and CSS, content, assets, helpers, review and docs but rules.md and the one architecture ro
ok: S23: rules.md changed only in R16, R19 and R34, each naming S23 in its Change from spec line
ok: S23: every earlier e2e title is still there; no earlier e2e or vitest file changed but the command count
ok: S23: the 12 S23 shots and the six base images exist
ok: S23: the revealed laptop pages fit 1280x720 with text 20 px or more and 1 to 6 lines a column; no S23 phone text under 15 px
ok: S23: every S23 shot in every theme is at least 4.5:1
ok: S23: the revealed room states show the pick and the void row, the S17 ones neither; the button shows before the reveal only; no pre-end shot shows a role name
ok: S23: fullRecap only on the revealed side of the ended branch; changed client files clean; theme-C colour rules scoped; no Persian outside fa.json
ok: S23 checks
PASS: S23
```

## Tests failing before the code
`plans/S23/tests-red.txt`: the planned engine, views, protocol and e2e tests were shown failing before any S23 code; the four secrecy tests were also shown failing on a deliberate leak (`tests-red.txt:108-121`) and passing again once it was reverted. Two tests were not cleanly red first, accepted by the verifier: test 9 pins behaviour that decision 3 keeps from S17, and test 17's payload part passed before the code (its accept-empty part was red). After the code: vitest 402/402; the `@S23` e2e cases (6) pass in Chromium and WebKit in every theme with the S17 and earlier UX1 and secrecy cases.

## Verifier and UI review
**Verifier:** PASS (round 1; `plans/S23/verifier.md`). One Low (R34's third bullet contradicted the new reveal text) was fixed in fix round 1 by a one-line edit inside R34; the gate was re-run in full after it.
**UI review:** PASS (round 1; `plans/S23/ui-review.md`), six Low or Info points left for `/tweak`.

**Human check:** pending (batched into the M6 check). Gate is V(S23). The S18 game-night rehearsal (H(S18)) is deferred, not done; see `plans/S18/verification.md`. The M4 and M5 device checks were waived on 2026-12-22.

## Changed after approval
- Owned paths widened at the user's approval on 2026-12-22 by `src/client/themes/recap/rows.ts`, `src/client/themes/recap/recap.css` and `docs/architecture/architecture.md` (plan decisions 1 and 2). Decision 3 as picked: before the reveal phones keep naming every drawn card as S17 does, and R16 is reworded to allow it.
- One line changed in an earlier test: `tests/protocol/game-schemas.test.ts` pins the engine command count, 38 to 39, because the step adds a command. `S23.sh` check 6 allows exactly that diff and nothing else.
- Theme C's phone no-effect note uses bold `--accent-dim` (the laptop keeps `--danger`), because `--danger` measured 3.57:1 on the phone background.
- Older text the whole-page 15 px and 4.5:1 checks caught was fixed, scoped to God's end screen and the phone recap header (`god.css`, `recap.css`): out rows in A and B are dashed instead of faded, the roster text is larger, the header is slightly larger.
- R34's third bullet now begins "Until God reveals the recap after the end, ..." (fix round 1).

## Open points for /tweak
- One tap on the pinned bottom button reveals the secrets to every screen and undo cannot make people un-see it; consider moving the button out of the sticky slot or a short pause after scrolling.
- Theme C phone: the no-effect note (bold dark ink) is close to the colour of the role beside it; add a cue beyond weight (italic, a leading mark, or a darker red such as about `#8a1c16`).
- In the dizzy Detective's row the role wraps just before the note, so it reads «کارآگاه گیج بود؛ اثری نداشت»; put the note on its own line or add a separator.
- Out names in A and B are now at full brightness; the dashed border and «بیرون» pill carry "out" alone (optionally `--text-dim` at 4.5:1).
- No shot shows a Mayor call on the revealed laptop (pages with day 2 and day 6).
- The revealed laptop note is about 20 px, the smallest text on the page.
- Double tap on the reveal button: a fast second tap gets a `gameOver` refusal (no state change).
- The engine's own payload-key check in `decide.ts:103` is never reached by a test (the strict schema refuses first).
- The open points of S16, S17 and S18 remain (see their `verification.md`).
