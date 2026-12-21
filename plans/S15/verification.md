# S15 verification

## scripts/verify.sh S15 (final run 2026-12-21 after fix round 3, under `caffeinate -d -i -u`; base 910b3d7)
Exit 0 (the log ends with `PASS: S15`). Real output (the ok and PASS lines of `plans/.gate-verify-S15.log`):
```
ok: integrity (50 changed file(s) since 910b3d7)
ok: toolchain (349 tests passed)
ok: screenshots (139 in plans/S15/shots)
ok: strings-static (237 files)
ok: strings-rendered (139 view renders)
ok: offline (237 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S15: e2e titles passed in Chromium and WebKit
ok: S15: strings used exist in fa.json; data-latin is name or address
ok: S15: fa.json is unchanged since the base commit
ok: S15: shared, themes B and C, God (but themes.ts), the other player and public files, engine, views, protocol, server, content, assets and fixtures untouched
ok: S15: every earlier e2e title is still there
ok: S15: theme A imports only the three allowed theme B parts; only the shells import theme A
ok: S15: theme A renders every data hook of theme B; its screens say data-layout="a"
ok: S15: theme A's css: every rule and keyframe is a-, nothing loops, nothing over 4 s, reduced motion handled
ok: S15: the theme A shots exist
ok: S15: no role name where none belongs; the end shots name every role; the dawn names the day
ok: S15: logical CSS only, no Intl digits, no browser dialogs, no n read in theme A
ok: S15: every public theme-A shot keeps the roster inside 1280x720, clear of the day stage
ok: S15 checks
PASS: S15
```

Earlier runs: the first run failed on one check only, `FAIL: src/client/themes/a/a.css:1: Persian text outside the string file`
(strings-static); a comment with the theme's name was replaced by English (fix round 1; no check changed). Fix rounds 2 and 3
answered the UI review; the gate passed after each.

## Tests failing before the code
Builder, at the base: 25 of the 26 `@S15` runs (13 titles × Chromium and WebKit) failed first; the reduced-motion test passed
vacuously in WebKit and, with the every-screen test, was fixed and re-run red in both browsers (`plans/S15/tests-red.txt`). After
the code all 26 pass.

## Verifier
**Verifier:** PASS (round 3; rounds 1 and 2 also PASS; details in `plans/S15/verifier.md`: theme A renders exactly theme B's data,
no role reaches a player or public client that may not see it, no test or check weakened, `fa.json` unchanged).
**UI review:** round 1 FAIL (15 findings), round 2 FAIL (roster cut off or missing in two shots), round 3 PASS
(`plans/S15/ui-review.md`; fix round 3 used the stronger setting).

**Human check:** pending (batched into the M5 check at S16). Gate is V(S15). The S14 device check (M4) is still deferred, not done:
see `plans/S14/verification.md`.

## Changed after approval (see plan.md and build-notes.md)
- The user approved decision 1 on 2026-12-21: S15's owned paths gained `src/client/player/PlayerApp.tsx`,
  `src/client/public/PublicApp.tsx` and `src/client/god/themes.ts` (the matrix row and section were edited).
- The god-lobby `[UX13] … @S9` test body now asserts A enabled and C greyed (title kept; it is now out of date).
- S10's shot state `card` was renamed `role-card` (S14's last-move card had overwritten it).
- `tests/shots/run.ts` now also writes `plans/S15/shots/layout-a.json` (roster and stage boxes of the public theme A shots) and
  `scripts/checks/S15.sh` gained check 12 (the roster's bottom edge is inside 1280×720 and the day stage ends above it).
- Fix rounds 2 and 3 (UI review): bigger speaker block, roster and badge, lottery, tally, outcome, morning and end scene,
  a tall 2:3 role card, the reused new-player sheet restyled under `[data-layout="a"]`, one corner for the connection chip,
  `public-tv-last10-a` added, God's timer digits in theme A set against the colon.

## Open points
- `/tweak`, polish (UI review round 3): roster names and seats to 20 to 22 px in `.a-strip`; hide the «نوبت‌های بعد» panel when it
  holds only the person already shown; the earlier round-2 leftovers are fixed.
- For the user: the card back (the rosette from `assets/cardbacks/a.svg`, or the mockup's round wax seal); the «بعد از تو» line on
  the phone needs a speaking queue in `PlayerView` (a core step).
- `/tweak`: the god-lobby `[UX13] … @S9` title still says "A and C greyed"; S10's and S12's check scripts still test a `card` state
  for "no role name" (S15.sh covers `role-card`); test 1 opens one phone though its title says "phones".
- Reported, not adapted: God's create screen shows B's star on all three theme cards; the mockup uses ⚡ ✓ ⚠ as text characters;
  the ux-spec night-screen line conflicts with S14's dim title.
- Check 8 of `S15.sh` skips `tokens.css`; the new God-timer rules sit under `[data-theme='a']`. With 13 or more players the TV
  roster wraps to two rows and the day scenes can grow past 720 px (as in B). The architecture's "Audience filtering" lines
  (S19, S20) are still to be edited by `/tweak`. The WebKit e2e tests need the Mac's display awake.
