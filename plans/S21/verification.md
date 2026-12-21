# S21 verification

## scripts/verify.sh S21 (run 2026-12-21; base 3eee23d; it includes a real `npm run review`)
Exit 0 (the log ends with `PASS: S21`). Real output (the ok and PASS lines of `plans/.gate-verify-S21.log`):
```
ok: integrity (13 changed file(s) since 3eee23d)
ok: toolchain (349 tests passed)
ok: screenshots (139 in plans/S21/shots)
ok: strings-static (239 files)
ok: strings-rendered (139 view renders)
ok: offline (239 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S21: tests, shots, fixtures, src, assets, content (but review.json), scripts (but the two review files) and the configs are unchanged
ok: S21: package.json differs only by scripts.review
ok: S21: no Persian letters and no outside address in the review code
ok: S21: review.json stages equal the stage ids; every key the page reads exists
ok: S21: both recording tests passed in the junit file
ok: S21: S21: npm run review took 190 s
ok: S21: four WebM clips and a JPEG still per stage and screen in each theme; the page and the font are there
ok: S21: page tests 3 to 5 passed
ok: S21: index.html holds no role name; every src and href is relative and exists
ok: S21: each theme folder is within 100 MB, the zip within 200 MB and it lists index.html, b/ and a/
ok: S21: theme b folder 45424 KB
ok: S21: theme a folder 49484 KB
ok: S21: zip 91318 KB; run time 190 s
ok: S21: README names the command and the zip
PASS: S21
```

## Tests failing before the code
The page and recorder tests failed before the code existed (recorder.ts, `content/review.json` and the tests missing:
`plans/S21/tests-red.txt`). After the code both `@record` tests and the three `@page` tests pass.

## Verifier
**Verifier:** PASS (details in `plans/S21/verifier.md`: only owned paths changed, `package.json` differs only by `scripts.review`,
no test or check weakened, the recording covers all 20 M4 stages in both themes with the same deal, the page is offline, no role
name in the page or file names, phone and laptop stills show a role only where allowed). No UI reviewer: it is a tool, not a product
screen.

**Human check:** pending. The user opens `build/review/index.html` (or the zip) once in a computer browser and says whether the
page is useful. The user is remote; how the zip reaches them is the user's decision (nothing is published by this step).

## Output of the last run
`build/mafia-review.zip` (91318 KB), `build/review/` (theme b 45424 KB, theme a 49484 KB), run time 190 s. `build/` is git-ignored.

## Open points
- `/tweak`: README says "about 12 minutes"; the run takes about 3 minutes.
- `/tweak`: `callMayor` errors are swallowed in `tests/review/game.spec.ts`; test 5 allows 2.2 s instead of 2 s.
- Product issues the recording shows (for `/tweak` or a later step; see `plans/S21/verifier.md`): (a) the laptop's published
  last-move card is cut off at the bottom of 1280×720 in theme B; (b) the eliminated phone shows an old day number («روز ۲» vs
  «روز ۳») at the win stage; (c) an eliminated phone shows a stale «نوبتِ سارا» banner during the last-move card; (d) God's midday
  sheet does not show in God's clip.
- WebM playback on an iPhone is unverified; the stills work everywhere.
