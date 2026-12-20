# S12 verification

## scripts/verify.sh S12 (run 2026-12-20, under `caffeinate -d -i -u`; base 54bcecc)
Exit 0. Real output (the ok and PASS lines of the log):
```
ok: integrity (81 changed file(s) since 54bcecc)
ok: toolchain (336 tests passed)
ok: screenshots (66 in plans/S12/shots)
ok: strings-static (174 files)
ok: strings-rendered (66 view renders)
ok: offline (174 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S12: the fourteen art tests passed
ok: S12: every manifest file is emitted by the build
ok: S12: the 12 review sheets exist
ok: S12: the S10 browser tests passed in Chromium and WebKit
ok: S12: the phone shots name no role where none belongs
ok: S12 checks
PASS: S12
```

Earlier runs of `scripts/checks/S12.sh` (by the builder, before the user's answer) failed on one S10 test only,
`[UX8] a new player's photo is shrunk…` (`tests/e2e/player-join.spec.ts:41`): the locator `[data-sheet="new"] img`
matched the avatars in the picker as well as the photo preview. The user approved narrowing it to
`[data-sheet="new"] .b-photo img` (one line, nothing else in the file changed; the test keeps its full strength).

## Tests failing before the code
Builder: all 10 art tests failed against a stub checker and no art, then 10 of 10 passed. Later spec changes (see
below) were made with the tests updated in the same round.

## Verifier
**Verifier:** PASS (no assertion weakened apart from the approved count changes; only owned paths changed; no
internet; no secret reaches a client; the raw folder `assets/gemeni-generated/` is excluded locally and not committed).
**UI review:** PASS (emblems tint in all three themes; card backs, avatars and secrecy fine).

**Human check:** done on 2026-12-20. The user reviewed the art sheets and said "art is fine"; to the question whether to keep or drop `hushed` they answered "ok", taken as keep. The device part moves to the M3 device session.

## Changed after approval (all requested by the user, see plan.md "Changed after approval")
- Avatars: 26 in all, the 16 drawn plus 10 illustrated portraits the user generated with an image model (256x256
  WebP inside an SVG wrapper, because the loader only bundles SVG). Ids: laugher, gasper, moustache, smirker,
  grandma, hushed, winker, grumpy, sideeye, braid.
- `assets/portraits/`: 12 funny role portraits (512x512 WebP, not used by any theme yet; `detective` and
  `professional` are still missing). The test reports missing roles as a warning.
- `tests/e2e/player-join.spec.ts` line 41 selector (above). That file belongs to S11's folder; the user said yes.
- The S10 test `[UX11] with no art the role card shows the fallback frame` is skipped by name in S12.sh (D-c);
  S13 replaces it.

## Open points
- `hushed` (hand over mouth) resembles the psychiatrist emblem (finger over lips); a player could read a role into it.
  User to keep or drop.
- The drawn avatars and the painted portraits look like two sets, and the 5-column picker leaves `sun` alone in
  the portrait row and `braid` alone on the last row (4 columns would fit 26). Picker code is S10's: for `/tweak`.
  The ux-spec says avatars use one line style: record that the user chose the mixed set.
- No shot shows a portrait avatar in the laptop lobby, the player lobby or God's small frames, or dimmed on God's
  night screens: S13 can add a shot state with real avatars.
- Emblems at 48 px lose inner detail (the drLecter vial, the mayor key, the psychiatrist lips), and simpleCitizen,
  drLecter and finalShot share a drop shape. Optional redraw.
- The public-screen inquiry emblem is about 45 px wide on a 1280 px screen: show it at 80 px or more (theme owner).
- Role portraits: every one has an English caption baked in (against the all-Persian rule; regenerate without text
  or crop the bottom 15%); joker is close to the "no clown face" rule; drLecter and godfather borrow film imagery
  (the ux-spec "Never" list); small hand oddities on drLecter, simpleCitizen, simpleMafia, sleepwalker. When a
  portrait theme exists, an avatar could look like a role portrait.
- Art test 5's title ("no SVG holds an image or href") is true only for the drawn art now.
- The WebKit e2e tests need the Mac's display awake.
