# S12 build notes (2026-12-20)

## State
Art, manifest, `tests/assets/`, `scripts/checks/S12.sh` and the 11 sheets are built. `S12.sh` **fails** on step 4.
Not committed. `scripts/verify.sh` not run. No `plans/ACTIVE` in the worktree.

## Blocker
`[UX8] a new player's photo is shrunk on a canvas to at most 512 px and shows on the phone and the public screen`
(`tests/e2e/player-join.spec.ts:34`) fails in Chromium and WebKit once avatars exist. Line 41 expects
`[data-sheet="new"] img` to match one element (the photo preview); the 16 picker avatars match it too
(Playwright strict mode). The plan foresaw only the "no art" title, so nothing else was skipped or edited.

A temporary copy of the spec with `[data-sheet="new"] .b-photo img` passed that test in both browsers (the copy
was deleted). So the product works and only the locator is stale.

Choice for the user or the coordinator (`tests/e2e/` is not owned by S12):
1. Fix the locator at line 41 as above (recommended: the test keeps its full strength), in S13 or before S12 is
   verified. `S12.sh` then passes step 4 unchanged, with 36 cases.
2. Skip this title by name in `S12.sh` too, and lower "at least 36" to 34. This drops the photo upload from
   S12's run.

## Results
- Failing first: all 10 art tests failed against a stub checker and no art; then 10 of 10 passed.
- `npm test` 332 passed; `npm run typecheck` and `npm run lint` exit 0.
- `S12.sh`: art tests, build, sheets (tint and loading checks, Chromium and WebKit) and shots ok; e2e 34 passed,
  2 failed (the test above).

## Notes
- Redrawn after looking at the sheets: `finalShot`, `psychiatrist`, `samovar`.
- `app-reference-roles.png` is a screenshot of the whole role list (all 14), which is taller than the phone.
- The other items for the user are in `plan.md`, "Reported, not adapted".

## Portrait avatars (2026-12-20)
9 portraits added (see plan.md "Changed after approval"). Sources, all copied from Downloads: laugher = c04b349429808ddf;
gasper = 26a860f435bb5d9d; moustache = ...-2; smirker = ...-3; grandma = ...-4; hushed = ...-5; winker = ...-6;
grumpy = ...-7; sideeye = ...-8 (all `Gemini_Generated_Image_*.jpeg`). Ids are single lowercase words because the
join schema refuses capitals. `S12.sh`: art tests (12), build and sheets ok; e2e fails only on the known stale locator
(34 passed, 2 failed). Picker sheet checked: all 25 fit as arches, the portraits sit last in the grid.

## Tenth avatar and role portraits (2026-12-20)
Made as in plan.md "Second request". Missing role portraits: `detective`, `professional`. Typos mapped: `jocker` to
`joker`, `psychriatrist` to `psychiatrist`. Images only cropped/resized (no crop needed, all 1024 square); all looked at.

Avatar `braid` (`26a860f435bb5d9d-9`): smiling woman with a long braid, purple shirt, pink background. No text, logo or
watermark; no resemblance noticed; no defects seen (teeth and eyes fine); fits a generic avatar.

Role portraits (every one is a funny character with a baked-in ENGLISH caption, so text appears on all 12; see the
last line):
- bodyguard: caption "BODYGUARD" over the jacket; no real-person resemblance (black suit, sunglasses, earpiece, bluebird on shoulder); no defects; fits.
- dieHard: caption "dieHard"; no resemblance (the name hints at the film, the picture does not); thumb and bandaged hand fine; fits.
- doctor: caption "doctor"; no resemblance; thermometer in the mouth, hands not shown; fits.
- drLecter: caption "drLecter"; fork, bow tie and stethoscope nod to Hannibal Lecter as a character, drawn as an original woman; the user should accept that nod or not; fingers slightly stiff on the raised hand; fits.
- godfather: caption "GODFATHER"; old man in a fedora, pinstripes, rose and ring, a generic nod to the film's look, no cast likeness; fits.
- joker: caption "JOKER"; a jester with a joker playing card (not the Batman villain); no defects; fits.
- mayor: caption "mayor"; round glasses, sash and chain, no resemblance; both hands fine; fits.
- psychiatrist: caption "psychiatrist"; no resemblance; pencil hand and notebook fine; fits.
- seller: caption "seller"; coat lined with watches and chains, a street seller; fits.
- simpleCitizen: caption "simpleCitizen"; waving hand has five fingers, slightly long; fits.
- simpleMafia: caption "simpleMafia"; toothpick, pinstripes, clasped hands (a little tangled); fits.
- sleepwalker: caption "SLEEPWALKER"; outstretched arms with slightly long fingers; drool bubble and teddy; fits.
- No watermark or logo (e.g. the Gemini sparkle) is visible in any of the 13 images. The baked-in English captions
  (and the Latin camel-case ids like "dieHard") clash with the all-Persian UI and cannot be removed without altering
  the images: the user should regenerate without captions or the theme should crop them off (the lowest 15 percent).
