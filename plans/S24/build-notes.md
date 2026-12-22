# S24 build notes: role portraits on the role card and God's show-role sheet

Base `d8bf461`. Built against `plans/S24/plan.md` with decisions 1 to 5 as picked. Nothing committed. `scripts/verify.sh`
was not run (left to the coordinator). No new Persian string, no new dependency, `fa.json` unchanged.

## Assets
- `detective.webp` and `professional.webp` were made from the untracked raw folder with Homebrew `cwebp` 1.6.0:
  `cwebp -quiet -q 85 -resize 512 512 -metadata none assets/gemeni-generated/roles/<id>.jpeg -o assets/portraits/<id>.webp`
  (35,068 and 24,826 bytes; both pass `checkPortrait`). `assets/gemeni-generated/` stays untracked.
- `assets/manifest.json` gains `portraits` (the 14 role ids, `portraits/<id>.webp`).

## Code
- `tests/assets/check.ts`: `checkArt` checks `portraits` (ids, file name, bytes through `checkPortrait`) and lists
  `portraits/` among the folders whose files must all be in the manifest.
- `src/client/shared/art.ts`: kind `portraits`, a second eager `?url` glob of `assets/portraits/*.webp` (URLs only).
- `src/client/shared/ui/usePortrait.ts`: detached `Image`, `decode()`, `{ url, ready }`; requests nothing without a role.
- `src/client/shared/ui/RolePortrait.tsx` and `portrait.css`: the three frames (A rounded square with rim, vignette that
  stops above the caption band and 0.8 saturation; B arch on navy; C taped Polaroid, static -2 degrees), the emblem fill
  as fallback in the same size, the seal row (emblem mask of 40 px beside the name), side tag and text at 15 px. At
  night the portrait is at opacity 0.6. No animation and no transition.
- The three `player/RoleCard.tsx`: `usePortrait(role)` at rest, `data-portrait-ready` on `[data-role-card]`, the face is
  portrait, seal row, side tag, text. `src/client/god/ShowRole.tsx`: `usePortrait` runs on the pick, the held card shows
  the portrait in the game's theme frame and the seal row (the star and hold text stay at rest).
- `god.css`: by day in theme C `.showrole` is paper (`--bg`), fixing the dark-on-dark hand line (Reported 5). At night in
  C the show card is the dark card colour (the night ink is light, so the manila card measured 2.54:1) and the Polaroid
  paper is a night grey, not manila. `a.css`: the mafia side tag red was 3.25:1; it is now `#f08088`.
- `docs/design/ux-spec.md`: additions only, inside UX9, UX11 and the Artwork brief (decision 3).

## Tests, shots, check
- `tests/assets/art.test.ts`: the key list gains `portraits` (the one earlier line) and four new tests.
- `tests/e2e/portraits.spec.ts` (+ `s24-helpers.ts`): titles 5 to 13, 21 cases per browser.
- `tests/shots/states/portraits.ts`, `run.ts`, `ctx.ts` (a `viewport` option): the 15 states, `dom-s24.json`,
  `layout-s24.json`. The S24 states are measured (contrast, DOM, small text) before the screenshot, because the held
  card closes when the screenshot is taken; the shot pages ignore the 4 s hide timer and pointer-leave
  (shot pages only, in `portraits.ts`).
- `scripts/checks/S24.sh`: checks 1 to 11 of the plan plus an owned-path check and the ux-spec diff check (12). Titles
  come from the plan. Every node block ends with `|| fail "check crashed"`. No allowlist for theme-C or `-rm` shots.

## Tests that were not red first, and why
- Every planned test was recorded failing in `plans/S24/tests-red.txt` before any code. Two notes on the reasons:
  - Titles 5 to 8 failed on their own precondition ("built portrait of simpleCitizen": `dist/` has no portrait files
    before the code), not yet on the behaviour. Their behaviour assertions were first exercised once the files were built.
  - The recorded e2e list is cut at 40 of the 42 failures (my `head -80`); the two missing are the WebKit cases of
    title 13 in themes b and c, which failed the same way as theme a.
- Two assertions were corrected after the first green run, because they read a value during the card's own 220/250 ms
  entrance (a scaled or translated box): the frame size now uses `offsetWidth`/`offsetHeight`, and the 360 x 640 fit
  test waits 450 ms. The God seal test (`.emblem__mask` visible and at least 40 px) was added after it caught a real
  bug: the seal was an inline span on God's page (no theme CSS there), zero-sized. Fixed in `portrait.css`.

## Deviations and things to know
1. **The 360 x 640 shot uses the Godfather, not the Mayor.** The `dealt` fixture has no Mayor (nor Joker). The Godfather
   has the second-longest card text and a long name.
2. **The "no text under 15 px" check covers the card or the sheet S24 changes**, not the whole page. Older parts of the
   same pages are under 15 px (seat label 12.5 px, connection pill and roster numbers 13 px, God's "no phone" tile tag
   11 px, God's night ribbon 13 px). They are not S24's and are not fixed here.
3. **No `-rm` shots were added.** Reduced motion is covered by e2e title 13; the existing `-rm` machinery classifies any
   `-rm` name as an S18 motion shot, so adding new ones would change S18's records.
4. The plan's "six base images" is read as the six S23 base images (`god-phone`, `god-tv`, `player-phone`,
   `player-tv`, `public-phone`, `public-tv`), which the full `npm run shots` in verify produces. My own runs used
   `SHOTS_ONLY`, so `plans/S24/shots/` holds only the S24, card-shown and show-role shots until verify runs.
5. The `a.css` and `god.css` colour fixes were needed because the S24 shots are measured strictly; none changes a rule
   or a string.
6. Portrait loading uses `decode()` on a detached image. After the first load the browser's HTTP cache (1 hour) decides
   repeats, as the plan says; the e2e tests assert "own file only", not "once".

## Commands run (real results)
- `npx tsc --noEmit -p .` clean; `npx eslint .` clean; `npx vitest run`: 406 passed.
- `npx playwright test --grep "@S24"`: 42 passed (21 per browser). The earlier card, emblem, secrecy and motion cases
  (`[SECRECY:player]`, `[UX4]`, `[UX11]`, `[UX8]`, "phones animate only the role card"): 108 passed in the first run
  and, with the S24 cases, 114 passed in the last full run, except the six God show-role cases that a too strict
  bounding-box read failed; after the `offsetWidth` fix they were re-run alone: 6 passed.
- `node scripts/checks/global/strings-static.mjs S24`: ok. `scripts/checks/S24.sh` checks 3, 4, 5, 6, 8 to 12 were
  run piecemeal against `plans/S24/shots` and passed; 1, 2 and 7 need verify (the e2e pass, a fresh `vitest.xml`
  and the full shots).
- `npm run review` was run once, because `tests/shots` changed. Result below.
  It finished in 286 s and wrote `build/review/index.html` and `build/mafia-review.zip` (131.9 MB; themes b 44.2 MB, a 48.2 MB, c 43.9 MB). I did not look through the films.

## Fix round 1 (UI review findings 1 to 6, verifier findings 1 to 3)
All CSS is in `src/client/shared/ui/portrait.css` (and night colours in `god.css`).
1. **Theme C caption cropped (UI 1, verifier 1).** The Polaroid frame stays a square box; the picture's window inside it
   is now a centred square (`aspect-ratio: 1`, as tall as the space inside the border), so nothing is cropped. Image
   windows measured: 161 px in a 190 px frame, 121 px in a 150 px frame. New checks: e2e title 9 asserts the image
   window of every theme is square (within 1 px) and the frame is square; `dom-s24.json` has `imgBox`, and S24.sh
   check 10 fails for a window that is not square, under 100 px or wider than its frame.
2. **Theme A seam (UI 2).** The vignette covers the whole picture and is masked with a gradient that is fully clear at
   74 % of the height (no edge, caption band clear). Title 9 asserts the mask exists in theme A. Seen in the ready and
   fallback A shots.
3. **Hero on tall phones (UI 3).** A and C: `clamp(150px, calc(100dvh - 600px), 190px)`; B: `clamp(104px, calc(100dvh - 500px), 190px)`.
   At 360 x 640 it is still 150 px (A, C) and 140 px (B); title 12 now asserts exactly that. 190 px at 390 x 844 and in
   Pixel 7. The cap is 190, not 220, because the A and C card is a fixed 450 px and the longest card text must still fit
   (layout-s24.json: nothing outside the face). Ready and fallback frames stay square and the same size (S24.sh check 8).
   Note: WebKit's iPhone 13 test page is 664 px tall, so title 9 asks for more than 150 px only from 780 px tall.
4. **Emblem twice in the fallback (UI 4).** `.role-face:has(.role-portrait[data-portrait='fallback'])` hides the seal's
   mask; the name stays. Title 10 asserts the seal is hidden and the name visible; check 10 wants `mask` 0 in the fallback.
5. **Two faces (UI 5).** New shot `player-phone-portrait-avatars` (B, `-a`, `-c`, doctor, held, 390 x 844): every player
   gets an illustrated avatar through the real `changeAvatar` command. It is in S24.sh checks 7 to 10 (shots, layout,
   contrast, DOM). The judgement call is the reviewer's.
6. **Theme C colours scoped (verifier 2).** The Polaroid's paper, border colour, shadow, tape and emblem colour are under
   `html:not([data-night])`; God's night colours (paper, border, tape, no shadow) are under `html[data-night][data-theme='c']` in
   `god.css`. S24.sh check 11 now flags an unscoped `color`, `background`, `border`, `box-shadow`, `filter` or `opacity`
   in a theme-C portrait rule (I confirmed it fails when the tape rule is unscoped).
7. **God's request log (verifier 3).** Title 8 now opens God's page itself with `device('/god#pair=...', logging)`, so the
   listener is attached before `goto`.
8. Red record: the new assertions are in `plans/S24/tests-red.txt` (title 9 and 10 failed for their reasons before the
   CSS fix). The two missing WebKit title-13 failures of round 0 were not completed: they need the pre-code tree back.

## Open for /tweak
- Theme B's phone header title «نقش‌ها پخش شد» is clipped at the left edge (older than S24: the same in
  `plans/S23/shots/player-phone-card-shown.png`). Not fixed here.
- Older text under 15 px on the same pages (seat label, connection pill, roster numbers, God's "no phone" tile tag,
  God's night ribbon).

## Round 1 commands
- `npx tsc --noEmit -p .`, `npx eslint .` clean; `npx vitest run`: 406 passed.
- e2e `@S24`, `[SECRECY:player]`, `[UX4]`, `[UX11]`, `[UX8]`, "phones animate only the role card": 118 passed, 2 failed in
  the first run (WebKit title 9 in A and C: the 664 px page; assertion made height-aware), then title 9 re-run alone: 6 passed.
- Full `npm run shots` (not SHOTS_ONLY) into `plans/S24/shots`, so the six base images exist. `npm run review` was not run
  in this round (shot code gained the avatar state; the coordinator can run it alone); nothing else ran beside the shots.
- S24.sh checks 7 to 12 were run against the full shots and passed; checks 1 and 2 (e2e pass, fresh `vitest.xml`) are for verify.
