# S18 verification

## scripts/verify.sh S18 (final run 2026-12-22 after fix round 2, under `caffeinate -d -i -u`; base 0a38fe5)
Exit 0 (the log ends with `PASS: S18`). Real output (the ok and PASS lines of `plans/.gate-verify-S18.log`):
```
ok: integrity (42 changed file(s) since 0a38fe5)
ok: toolchain (385 tests passed)
ok: screenshots (241 in plans/S18/shots)
ok: strings-static (290 files)
ok: strings-rendered (241 view renders)
ok: offline (290 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S18: e2e titles 1-8 passed in Chromium and WebKit; every earlier reduced-motion, thump, UX1, R23, R16 and held-card case that ran passed
ok: S18: fa.json, God's console, the recap, net, engine, views, protocol, server, content, assets, fixtures, helpers, review and scripts untouched
ok: S18: every earlier e2e title is still there and no earlier e2e file changed
ok: S18: no infinite loop, each animation 100 ms to 4 s, no added transition but none, logical properties only, prefixed keyframes, no Persian outside fa.json
ok: S18: the 30 reduced-motion shots and the six base images exist
ok: S18: the reduced-motion laptop shots stay inside 1280x720 with text 20 px or more; no low contrast in them, in the elimination shots, or in any shot not listed under Open for /tweak
ok: S18: each reduced-motion shot shows the texts of its full-motion twin; no pre-end shot shows a role name
ok: S18: no Intl, toLocaleString, dialog, .animate() or setInterval() in the theme files; both shells call useSettle
ok: S18 checks
PASS: S18
```

## Extra regression run (coordinator, after fix round 2, Chromium and WebKit)
`npx playwright test tests/e2e/theme-c.spec.ts tests/e2e/theme-c-day.spec.ts tests/e2e/recap.spec.ts tests/e2e/history.spec.ts`: exit 0, **62 passed** (2.9 min).
It was run because fix round 2 edited `src/client/themes/c/tokens.css` after the gate's earlier-e2e subset had last covered those specs. `git status` was the same before and after.

## Tests failing before the code
`plans/S18/tests-red.txt`: both browsers, 40 failed and 2 passed before any S18 code. Test 7 was strengthened (the drawer's last-move card needs exactly one card back in A and B, none in C) so it was red first. Fix rounds added red runs for the laptop reload test (fails in all three themes with `useSettle` removed from `PublicApp.tsx`), test 2 (B, midday spark rule emptied) and test 3 (C, lottery faces out of the reduced-motion block). `build-notes.md` says which tests were not red first for their own reason (test 6 and tests 4 and 5 in theme B: red only for a missing hook or a wrong locator). After the code: vitest 385/385, the `@S18` e2e cases pass in Chromium and WebKit with the earlier reduced-motion, thump, UX1, R23, R16 and held-card cases.

## Verifier and UI review
**Verifier:** PASS (round 3). Round 1 PASS with two test gaps (the laptop reload test could not tell whether `useSettle` works; two tests never red for their own reason), round 2 FAIL (the new contrast allowlist also covered two theme-C God shots and compared names only), round 3 PASS (`plans/S18/verifier.md`).
**UI review:** round 1 FAIL (theme B out names 3.4:1; the contrast measure skipped text below the phone's first screen; no elimination shot), round 2 PASS, round 3 PASS with one gap (the changed God rows in theme C lie below the shot frame, so only the contrast data covers them) (`plans/S18/ui-review.md`).
Fix rounds: 1 (UI F1, F2, F3, F8; verifier F1 to F4), 2 (theme-C contrast strict and fixed in `themes/c/tokens.css` only; allowlist compares numbers, read only to the next heading, only A and B shots; B out-avatar brightness 0.9). Same implementer both rounds.

**Human check:** pending. S18 is `H(S18)`: the M6 game-night rehearsal on real devices (the README «Game night checklist») is for the user. The M4 and M5 device checks (S13, S14, S19 to S22; S16) are also still deferred, not done; see `plans/S14/verification.md` and `plans/S16/verification.md`. Asked of the user on 2026-12-22 at the close of the range.

## Changed after approval
- Fix round 1 added the contrast measure over the whole page for every shot (all themes) and wrote `contrast-a.json`, `contrast-b.json` and `contrast-c.json`. Theme-C, `-rm` and elimination shots must be clean with no list. Older theme A and B shots that fail are listed under "Open for /tweak" in `build-notes.md` (36 shots); the check fails if any listed number gets worse. This goes beyond plan decision 7, which asked only for every theme-C shot and every `-rm` shot.
- New shots `public-tv-day-eliminated{,-a,-c}` and their `-rm` twins (241 images instead of 235), because no shot showed the elimination moment.
- Theme C `--muted` is `#5c5242` (the approved ux-spec says `#7c7262`, about 3.7:1 on the paper); out photos in A and B are greyed instead of faded; B's out names stay at full ink; A's out badge is 20 px. The `--muted` change needs the user's approval.
- `src/client/themes/c/tokens.css` now also restyles God's console in theme C (out rows of the end roster and the disabled add button dashed instead of faded; the day «بیرون» tag in ink) because God's page loads only that file of theme C. `src/client/god/` is untouched.

## Open points for /tweak
- Phone text under 15 px on all three themes («صندلی n» 12 to 12.5 px, «وصله» 13 px, B's list seat numbers, «بیرون», the «شهروند» tag); older than S18.
- B's phone end screen shows "out" only by a near-black avatar; add the «بیرون» tag or a strike-through (row ۳ is out yet tagged «برنده»).
- C's flip back has no «محرمانه» stamp (unlike C's role-card back); no still shows any card back (add a mid-flip shot per theme).
- The star over the midday subtitle (`public-tv-midday.png`); the empty folder tab in C's eliminated and day-outcome shots (S16 N2); the faint lamp glow in A's night; the dome showing through B's morning strip.
- Scrolled God shots in C (`god-phone-end-recap-roster-c`, `god-phone-add-history-bottom-c`) so the changed rows can be seen.
- A's reference «شهروند» tag is 1.79:1 (a B class seems to style theme A) and the other 35 listed A and B shots under "Open for /tweak". The notes' remark that their first screens "were passing before" is not backed by an earlier measure (A and B were not measured before S18).
- `scripts/checks/S18.sh` ignores the exit code of its node blocks (S17.sh has the same pattern); a crash prints nothing and nothing reads as "ok". Add `|| echo "check crashed"` to each block.
- After an undo back into an outcome, the scene replays (at most 400 ms, triggered by God); a fix needs a core step.
- The S16 and S17 open points remain (see their `verification.md`).
