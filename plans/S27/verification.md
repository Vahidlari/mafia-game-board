# S27 verification

## scripts/verify.sh S27 (coordinator's run 2026-12-23 on the final code, under `caffeinate -d -i -u`; base 0b9586f)
Exit 0. The ok and PASS lines of `plans/.gate-verify-S27.log`:
```
ok: integrity (9 changed file(s) since 0b9586f25c)
ok: toolchain (423 tests passed)
ok: screenshots (285 in plans/S27/shots)
ok: strings-static (293 files)
ok: strings-rendered (285 view renders)
ok: offline (293 source, 14 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S27: e2e titles 1-6 and every earlier case that ran passed in Chromium and WebKit
ok: S27: fa.json holds the three new keys, god.profile.rename is gone; the rest equals the base
ok: S27: the frozen paths and every earlier e2e file equal the base
ok: S27: the two sheets: inside 390x844, no sideways scroll, names on one line in their tiles, buttons 56 px or more, text 15 px or more, contrast 4.5:1 or more
ok: S27 checks
PASS: S27
```
Red first: `plans/S27/tests-red.txt`.

## Verifier and UI review
**Verifier:** PASS (round 1; three LOW, none needing a fix). No leak found.
**UI review:** PASS. Open points for `/tweak`, all LOW:
- Add-player sheet with many saved profiles: the new-name field and «بی‌خیال» scroll off screen with no hint.
- Theme C: the name placeholder in the edit panel looks pale.
- Themes A and C: the name in the player sheet sits a few px above the avatar's centre.
- No shot combines a 12-letter name with a games count.

**Human check:** pending (batched into the M6 check). Gate is V(S27). The user reads the three new strings (approved with
the plan) and tries both sheets on devices or in the review recording. The S18 rehearsal (H(S18)) stays deferred.

## Deviations
- Test 5 was narrowed to `button[data-player]` after the red run: its first red failure was a selector mistake.
- Code and strings were saved before the red run had finished, so tests-first was not strictly kept.
