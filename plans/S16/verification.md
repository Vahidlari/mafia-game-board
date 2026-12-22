# S16 verification

## scripts/verify.sh S16 (final run 2026-12-21 after fix round 2, under `caffeinate -d -i -u`; base d5d4ffc)
Exit 0 (the log ends with `PASS: S16`). Real output (the ok and PASS lines of `plans/.gate-verify-S16.log`):
```
ok: integrity (53 changed file(s) since d5d4ffc)
ok: toolchain (361 tests passed)
ok: screenshots (185 in plans/S16/shots)
ok: strings-static (270 files)
ok: strings-rendered (185 view renders)
ok: offline (270 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S16: e2e titles 1-16 passed in Chromium and WebKit; every S15, S22 and god-lobby UX13 case that ran passed
ok: S16: strings used exist in fa.json; data-latin is name or address
ok: S16: fa.json: the base keys are unchanged; the new keys are exactly the approved rows
ok: S16: shared, themes A and B, God (but themes.ts), the other player and public files, engine, views, protocol, server, content, assets and fixtures untouched
ok: S16: every earlier e2e title is still there
ok: S16: only god-lobby.spec.ts and theme-a.spec.ts changed among the earlier e2e files, and only their lines about C
ok: S16: theme C imports only the three allowed theme B parts and nothing from A; only the shells import theme C
ok: S16: theme C renders every data hook of theme B; its screens say data-layout="c"
ok: S16: theme C's css: every rule and keyframe is c-, nothing loops, nothing over 4 s, reduced motion, the 180 ms thump, no transition on the fuse
ok: S16: the theme C shots exist
ok: S16: no role name where none belongs; the end shots name every role; the dawn names the day; the role card holds the stamp
ok: S16: logical CSS only, no Intl digits, no browser dialogs, no n read in theme C
ok: S16: every public theme-C shot keeps the roster inside 1280x720, clear of the stage; the small-text, stamp, speaker and highlight measures hold; the phones do not overflow
ok: S16 checks
PASS: S16
```

## Tests failing before the code
`plans/S16/tests-red.txt`: 34 of 34 `@S16` runs (17 titles × Chromium and WebKit) failed before any theme C code, each for the right reason (no C
layout, no `.c-fuse__bar`, «پرونده» greyed in the picker). After the code they pass (vitest 361/361; `reports/e2e-s16-a.xml` 66 tests, 0 failures).

## Verifier and UI review
**Verifier:** PASS (round 2; round 1 FAIL for one test gap in e2e test 10 `[R26]`, fixed; `plans/S16/verifier.md`).
**UI review:** round 1 FAIL (the join screen's tiles had no CSS; B's look inside C's guide; 10 more findings), round 2 PASS (`plans/S16/ui-review.md`).
Fix rounds: round 1 (gate: Persian comments in `themes/c/`, one spec title), round 2 (UI findings 1 to 12, the verifier's blocking test).

**Human check:** deferred 2026-12-21 (not done, not waived; the user said "It's ok. I will check them later. Resume with the next steps"; the M5 device session: one short game in A and one in C on real phones and the laptop). Gate is H(S16): the user chose to carry on with the next steps before this check; it stays open. The M4 device check (S14 and earlier) is still deferred, not done; see `plans/S14/verification.md`.

## Changed after approval
- Plan Reported 4 said C leaves out the old R26 hint `player.turn.hint`; it stays on C's phone turn screen because `S16.sh` check 7 requires every
  data hook of B (build-notes "Fix round 2"). «بعد از تو» is left out (`PlayerView` has no queue).
- Owned paths were widened at the user's approval (decisions 1 and 11): `PlayerApp.tsx`, `PublicApp.tsx`, `god/themes.ts`, `tests/review/game.spec.ts`;
  gate changes `scripts/review/run.mjs` and `page.mjs` (theme `c`, default `b,a,c`).
- Two old e2e tests flip «پرونده» from greyed to enabled, titles kept (decision 12): `god-lobby.spec.ts` `[UX13] … @S9` and `theme-a.spec.ts` test 1 `@S15`.
- `npm run review` was run by the implementer before the fix rounds (283 s; b 43.8 MB, a 47.7 MB, c 43.7 MB, zip 130.8 MB); the coordinator re-runs it
  after this commit so the recording shows the final theme C.

## Open points (for `/tweak` or the M5 check)
- UI N1 (Medium): the fuse's spark is at the fixed end and the burn runs opposite to the mockup (anchor the bar at the inline-end; `c.css`).
- UI N2 to N5: empty folder tab on the outcome; Markazi «۰» looks like a hollow circle at timer size (check on the devices; Vazirmatn 700 as an
  alternative); the tally rows are spread out; `word-spacing: -0.06em` makes word and ZWNJ gaps look alike (use -0.03em).
- `tests/e2e/theme-c-day.spec.ts` line 1 still says "Theme A through the day (S15)" (the build notes wrongly say it was fixed).
- The hint «چالش رو با صدای بلند بده؛ خدا ثبتش می‌کنه.» shows during the speaker's own long turn in A, B and C (R26 wording, S22 Reported 7).
- The two old e2e titles about «پرونده» greyed are now false (`god-lobby.spec.ts` @S9, `theme-a.spec.ts` @S15).
- Themes A and B still wrap the roster past 720 px with 13 or more players (S16 does not own them); no `public-tv-last10` roster in `layout-b.json`.
- The phone turn screen shows no «بعد از تو» line (needs a queue in `PlayerView`); the `MarkSheet` and the earlier S14, S15 and S22 tweaks still stand.

**Waived 2026-12-22:** asked again at the close of S18, the user chose "Waive both" for the M4 and M5 device checks. No device session was done; the human check is waived, not done. The pages cut off in the M4 recording (known issues a to d) are still open for `/tweak` or an "M4 review fixes" step. (M5 check, S16)
