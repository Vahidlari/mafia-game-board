# S17 verification

## scripts/verify.sh S17 (final run 2026-12-22 after fix round 3, under `caffeinate -d -i -u`; base 6bbdb48)
Exit 0 (the log ends with `PASS: S17`). Real output (the ok and PASS lines of `plans/.gate-verify-S17.log`):
```
ok: integrity (65 changed file(s) since 6bbdb48)
ok: toolchain (385 tests passed)
ok: screenshots (208 in plans/S17/shots)
ok: strings-static (288 files)
ok: strings-rendered (208 view renders)
ok: offline (288 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S17: e2e titles 23-32 passed in Chromium and WebKit; every earlier UX1 and secrecy case of S14-S16 that ran passed
ok: S17: vitest titles 1-22 and the two fix-round history tests passed
ok: S17: strings used exist; data-latin is name or address; base keys unchanged; new keys are exactly the table, text for text
ok: S17: engine (but recap.ts), protocol, server (but store and room.ts), shared client, content, assets, helpers, other fixtures and review untouched
ok: S17: every earlier e2e title is still there and no earlier e2e file changed
ok: S17: the S17 shots (with the add-player sheet counts) and the six base images exist
ok: S17: the laptop recap pages and end scenes stay inside 1280x720, text 20 px or more, at most 6 lines a column, the hint clear
ok: S17: every recap page of both games in every theme fits, with no row past its column and no column over the footer
ok: S17: every visible text in the theme-C S17 shots is at least 4.5:1
ok: S17: the recap shots show night, day and role names; God's history shows its title and the month; no pre-end shot shows a role name
ok: S17: no Intl, locale strings, physical CSS or dialogs in the client; recap set only inside the ended branch
ok: S17 checks
PASS: S17
```

## Tests failing before the code
`plans/S17/tests-red.txt`: 20 of the 22 planned vitest tests and all 14 e2e cases failed before any S17 code; tests 12 and 13 are guards, shown failing on a
deliberate leak (13,650 and 1,208 problems); e2e 31 and 32 fail at their positive control after the end. Fix rounds added red runs for the two history tests,
test 20's exact-line clause and (section 7) the night contrast and the winners' line checks. After the code vitest is 385/385 and the e2e `@S17` cases (28) and
the earlier UX1 and secrecy cases (18) pass in Chromium and WebKit.

## Verifier and UI review
**Verifier:** PASS (round 4; round 1 PASS, round 2 PASS, round 3 FAIL for a night contrast regression, fixed in fix round 3; `plans/S17/verifier.md`).
**UI review:** round 1 FAIL (history rows too small, theme C role tags unreadable, no «n بازی» shot, and more), round 2 FAIL (theme C text below 4.5:1), round 3 PASS,
round 4 PASS on the fix-round-3 changes (`plans/S17/ui-review.md`). Fix rounds: 1 (UI findings 1 to 9, two test gaps), 2 (UI round 2, verifier risks A to C),
3 (a fresh implementer-core at the stronger setting: the night regression, God night shots in the contrast measure, the winners' line box).

**Human check:** pending (batched into the M6 check, S18). The M4 and M5 device checks (S13, S14, S19 to S22; S16) are still deferred, not done; see
`plans/S14/verification.md` and `plans/S16/verification.md`.

## Changed after approval
- Saves are recorded as `save` and `sacrifice` and the Mayor's elimination cause as `power`, not role ids, because the frozen leak helper rejects role ids; the
  Persian rows are unchanged (`rows.ts` maps them).
- End-scene tags on the laptop grew to 20 px (B `.b-end__roster .b-tag` from 17 px, A `.a-end__roster .a-tag--over` from 18 px) to meet the 20 px rule; B's hint
  sits in the top corner because its roster reaches the bottom edge.
- Theme C: darker text ink (`--accent-dim`) and avatar initials on every theme C screen, and at night in God's console `--muted` is the night ink; found
  by the contrast measure (older texts at 3.65 to 3.93:1 and 2.01:1).
- The contrast measure and the per-column and winners' line measures are new checks (7b, 7c) beyond the plan's nine; nothing was loosened.
- `fa.json` holds the plan's table, 54 rows plus 12 month names (66 keys; the plan's 55 rows include the month row).

## Open points (for `/tweak`, or the user)
- **User decision (plan decision 3):** after the end, phones and the laptop drop the dizzy player's acts, so a role that acts every night (the Detective, night 7
  of `endRecap`) is missing that night and readers can infer who the Dizziness card hit; the recap also names every drawn card even if God never published it
  (plan Reported 1: R34 has no end clause yet). Options: accept, or show a neutral line such as «X امشب کاری نکرد», or change R19.
- UI round 3: no image of the hardest last page (`endLong` page 14); in theme C the «بیرون» stamp covers an out player's initial (`public-tv-end-c.png`,
  `player-phone-roster-c.png`; A got the fix); `public-tv-lobby-avatars-c.png` line «یا این آدرس رو توی مرورگر گوشی بزنید:» probably below 4.5:1 (the contrast
  check covers only the S17 shots; run it on every C shot).
- UI round 4: theme C's night show-role tiles are the brightest thing on the night screen; the night step bar shows only the active segment (not known whether it
  predates S17); no God night shot for theme A.
- Sleepwalker nights: Dr. Lecter's save and the Joker's mark on a sacrifice night appear as normal acts, with no "no effect" note even for God.
- The contrast measure ignores gradients, `::before`/`::after` layers and `pointer-events:none` overlays and does not log skipped texts.
- The S16 open points (fuse spark end N1, empty outcome tab, Markazi zero, tally rows, word-spacing, `theme-c-day.spec.ts` line 1) and the earlier M4 points stand.
