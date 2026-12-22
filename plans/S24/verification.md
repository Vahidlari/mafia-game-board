# S24 verification

## scripts/verify.sh S24 (final run 2026-12-22 after fix round 1, under `caffeinate -d -i -u`; base d8bf461)
Exit 0 (the log ends with `PASS: S24`). Real output (the ok and PASS lines of `plans/.gate-verify-S24.log`):
```
ok: integrity (26 changed file(s) since d8bf461)
ok: toolchain (406 tests passed)
ok: screenshots (271 in plans/S24/shots)
ok: strings-static (293 files)
ok: strings-rendered (271 view renders)
ok: offline (293 source, 14 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S24: e2e titles 5-13 passed in Chromium and WebKit in every theme; the S10 card, S13 emblem, S18 role-card secrecy and motion cases passed
ok: S24: vitest titles 1-4 and every vitest title of the base commit passed
ok: S24: 14 portraits, the raw folder untracked, 14 built .webp files, none inlined
ok: S24: fa.json is byte-identical; no Persian added outside fa.json; data-latin is name or address
ok: S24: every earlier e2e title is still there; the only earlier test line changed is the art.test.ts key list
ok: S24: only owned paths changed
ok: S24: the 18 S24 shots and the six base images exist
ok: S24: S24 phone states: text 15 px or more, nothing outside the face, no sideways scroll, square frame of one size
ok: S24: every S24 shot in every theme is at least 4.5:1
ok: S24: ready states hold one 512 px img with empty alt and one seal; the fallback holds no img; night dims the portrait
ok: S24: the portrait code is only on the allowed files and never in a public or recap file; no preload; CSS has no loop, no added transition, logical properties only, theme C scoped; no locale API or dialog
ok: S24: the ux-spec.md diff is additions inside UX9, UX11 and the Artwork brief only
ok: S24 checks
PASS: S24
```
The first gate run (before the fix round) failed two earlier e2e tests, `[UX4] the phone vibrates once when its own timer reaches zero @S14` (Chromium) and `[SECRECY:player] from dealing to before the end ...` (WebKit, a 180 s timeout). Both passed when re-run alone (4 of 4) and in the following full runs; the verifier saw no way S24 slows them, so they are judged timing failures under machine load on the 8 GB Mac. They did not recur in the two later full gate runs.

## Tests failing before the code
`plans/S24/tests-red.txt`: titles 5 to 8 failed on the missing built portrait files, not yet on behaviour (the tests check the exact set of files requested); the record stops at 40 of 42 failures (the two WebKit title-13 failures in themes b and c are missing; acceptable, Low); the fix-round assertions of titles 9 and 10 were red for the right reasons. After the code: vitest 406/406, all 21 `@S24` cases per browser plus the S10 card, S13 emblem, S18 role-card secrecy and motion cases pass in Chromium and WebKit.

## Verifier and UI review
**Verifier:** PASS (round 2; round 1 PASS with three Low findings fixed; `plans/S24/verifier.md`).
**UI review:** round 1 FAIL (theme C cropped the baked English caption; theme A's vignette left a horizontal seam; plus three Low/Info points), round 2 PASS (`plans/S24/ui-review.md`). Fix round 1 (same implementer): square photo window in C, vignette mask in A, a bigger portrait on tall phones, no doubled emblem in the fallback, a new shot with an illustrated avatar, C colours scoped, God's request log before the page load.

**Human check:** pending (batched into the M6 check). Gate is V(S24). The S18 game-night rehearsal (H(S18)) is deferred, not done; see `plans/S18/verification.md`. The M4 and M5 device checks were waived on 2026-12-22.

## Changed after approval
- Owned paths widened at the user's approval on 2026-12-22 by `docs/design/ux-spec.md` (UX9, UX11 and the Artwork brief). Decisions 1 to 5 as picked: theme A a rounded square with an amber rim, vignette and slight desaturation; smallest supported phone 360×640; night portrait at opacity 0.6; the `professional` portrait accepted (a clear nod to the film character Léon, a cartoon with no cast likeness).
- Role-card portrait cap: `clamp(150px, calc(100dvh - 600px), 190px)` for A and C and `clamp(104px, calc(100dvh - 500px), 190px)` for B (190, not the 220 first suggested, because the card is a fixed 450 px and the longest card text must fit).
- The 360×640 shot uses the Godfather because the `dealt` fixture has no Mayor; no `-rm` shots were added (S18's motion records unchanged).
- Colour fixes found by the strict shots: theme C's show-role page by day and night; theme A's mafia side tag (3.25:1, now `#f08088`).
- The detective and professional portraits were converted with the Homebrew `cwebp` (q85, 512 px, no metadata) from the untracked `assets/gemeni-generated/roles/`; no npm dependency added.

## Open points for /tweak
- Theme B's header «نقش‌ها پخش شد» loses its last letters at the left edge (older than S24, also in the S23 shots).
- On a 390×844 phone the A and C role cards leave about 110 px empty under the role text (optional polish; the 190 px cap is set by the longest card text).
- God's night sheet in B keeps a fairly bright royal-blue arch (probably older than S24).
- Most real iPhones in Safari (660 to 750 px usable height) will still show the 150 px portrait in A and C.
- A 360 px wide phone that is 690 to 800 px tall gets the 190 px frame in the fixed 450 px card with the longest text (mayor); not measured (estimated about 40 px to spare).
- The vignette test only checks that a mask exists, not that the caption band stays clear.
- The older parts of the same pages are under 15 px (seat label, connection pill, roster numbers, God's "no phone" tile tag).
- The end-of-game roster, the out reveal, God's seat sheet and the role reference list are not wired to portraits yet (out of scope for S24; see the designer's recommendation: portrait in place of the emblem on the end roster is the best next use).
- The open points of S16, S17, S18 and S23 remain (see their `verification.md`).
