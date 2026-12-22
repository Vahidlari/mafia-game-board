# S13 verification

## scripts/verify.sh S13 (run 2026-12-20 after fix round 1, under `caffeinate -d -i -u`; base 5682638)
Exit 0. Real output (the ok and PASS lines of the log):
```
ok: integrity (43 changed file(s) since 5682638)
ok: toolchain (336 tests passed)
ok: screenshots (82 in plans/S13/shots)
ok: strings-static (189 files)
ok: strings-rendered (82 view renders)
ok: offline (189 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S13: e2e titles passed in Chromium and WebKit
ok: S13: strings used exist in fa.json; data-latin is name or address
ok: S13: fa.json matches the plan rows; earlier keys unchanged
ok: S13: net module, player, public, themes, engine, views, protocol, server, content and earlier fixtures untouched
ok: S13: the day, end, avatar and reference shots exist
ok: S13: no role name where none belongs; the eye, midday, end and reference shots name roles
ok: S13: the S10 no-art role card test is gone
ok: S13: logical CSS only, no Intl digits, no browser dialogs, no white in god.css
ok: S13 checks
PASS: S13
```

Before fix round 1, `scripts/checks/S13.sh` failed on one title only, the «تمومش کن» test (both browsers): the server
refuses `timerElapsed` from God on purpose (decision 10, test [A4]) and the engine has no God command that ends a
timer early. The user chose to drop the button (below).

## Tests failing before the code
Builder, at the base: 15 of the 19 `@S13` tests failed, 4 passed (secrecy x2, art, UX14; reasons in
`build-notes.md`). After the code, all pass in Chromium and WebKit.

## Verifier
**Verifier:** PASS (no test or check weakened beyond the three approved edits; only owned paths changed, `src/server`
and the engine untouched; 101 new Persian keys all in the plan table; no role reaches a player or public client;
the eye shows roles only while held).
**UI review:** round 1 FAIL (10 findings, `ui-review.md`); after fix round 1 PASS (items 1, 2, 6, 7, 8, 9, 10 fixed;
3, 4, 5 and the side-pill gap left open).

**Human check:** pending (batched into the M4 check). The M2 device check (S10) and the M3 device session (S11,
the device part of S12) are also still pending; the user allowed S13 to start with them pending and is to be asked
again at S14.

## Changed after approval (see plan.md "Changed after approval")
- «تمومش کن» dropped: no God command ends a timer early. Test 4 is now "pause and «۱۵ ثانیه بیشتر» change the
  timer"; `god.day.endTurn` removed from fa.json and the plan table. The user chose this on 2026-12-20.
- `tests/e2e/god-play.spec.ts` (an S9 test, about line 60) now expects the day screen instead of the "not ready"
  placeholder; its title is unchanged.
- S10's test `[UX11] with no art the role card shows the fallback frame` is replaced by a stricter card-art test.

## Open points
- Eye (hold to see roles) sits in the top bar, out of thumb reach (decision 7): add a hold target near the bottom?
- The outcome line reads «علی می‌رن دفاع» (plural verb for one person): needs a singular string, `/tweak`.
- The voter strip shows the dizzy voter as a plain dot in his seat's place, so someone glancing at God's phone can
  tell who is dizzy (as the plan says).
- Event log: "moved to the next step" rows still carry step numbers, so a choice row between two of them can hint
  which step, and so which role, made the choice.
- No early-end command for timers exists in the engine: add one if «تمومش کن» is missed (a core step).
- `src/client/themes/b/b.css` (`.b-roles`): a role name touches its side pill (not an S13 path).
- `scripts/checks/S10.sh` still names the replaced S10 test, so re-verifying S10 alone would fail.
- `god-phone-end` still shows letter avatars (its fixture has no portraits).
- The terminal start-up message should also show the public-screen link: `/tweak` (D8; `src/server/terminal.ts`,
  `content/terminal.json`, Persian label).
- The WebKit e2e tests need the Mac's display awake.

**Waived 2026-12-22:** asked again at the close of S18, the user chose "Waive both" for the M4 and M5 device checks. No device session was done; the human check is waived, not done. The pages cut off in the M4 recording (known issues a to d) are still open for `/tweak` or an "M4 review fixes" step. (M4 check; see `plans/S14/verification.md`)
