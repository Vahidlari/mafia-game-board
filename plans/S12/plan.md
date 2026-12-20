# S12 plan — Emblems, card backs and avatars

## Summary
**What you get.** The game gets its own art, all original line drawings in one style (ux-spec "Artwork brief"):
- **20 emblems:** 14 roles and 6 last-move cards. Each theme tints them: gold in B, amber in A, ink in C. They
  replace the styled fallback on the role card and in the guide's role list. The God night console (S11) and the
  cards (S14) use the same files.
- **3 card backs:** A amber wax seal, B eight-point star (it replaces S10's CSS star), C manila folder.
- **16 avatars:** a new player can pick one instead of taking a photo. S10's picker appears once they exist.
- **Review sheets for you as files** in `plans/S12/sheets/`, committed with the step. You are away, so you look at
  PNGs instead of phones: every emblem in the three theme tints and at three sizes, the card backs, the avatars on
  three backgrounds, and five real app screens taken in WebKit (iPhone engine).
- No code, string, rule or secrecy change. Every client gets the same static files.

**What you do.**
1. Approve decisions 1 to 6 below.
2. After the build, open `plans/S12/sheets/`. Reply with the ids to redraw (each cell shows its id), or "all fine".
   Also check the "Never" list: no muzzle mask, clown face, red cross, gore, logo or text.
3. Later, on phones: the M3 device session (night in a dim room, role cards and avatars on real screens). It is
   batched with the deferred M2 check.

**Risky.**
1. Drawing quality. The step is standard tier (Sonnet), and the art is hand-written SVG path data. The sheets and
   `ui-reviewer` catch weak drawings; your redraw list is the real judge. Starting S12 with `/model opus` would
   likely draw better. That is your call; the plan does not change the tier.
2. Tinting by CSS `mask-image` has never run in WebKit with real art (S10 risk 2). The sheet script measures it in
   Chromium and WebKit and fails if an emblem comes out empty or as a solid square.
3. One S10 browser test becomes false once art exists (reported item 3). S12 skips it by name; S13 replaces it.

**What you need decided.**
- **D-a (decision 2):** avatars and card backs carry fixed colours, not `currentColor` (reported item 1). My pick: yes.
- **D-b:** your sheet review counts as S12's human check (`**Human check:** done`, art part), so S13 may start. The
  device part moves into the M3 device session. My pick: yes. Otherwise S13 waits for phones.
- **D-c:** S13 (the next owner of `tests/e2e/`) replaces the S10 "no art" test with a test that has art (reported
  item 3). My pick: yes.

**Decisions** (my pick; balanced, nothing gold-plated).
1. **Emblems are pure `currentColor` line art.** Root `fill="none" stroke="currentColor"`. The one filled accent
   stands alone (heart, drop, coin, leaf, flame), because the mask turns everything one colour: a line drawn over a
   fill would vanish. The art must read at 48 px: at most about 8 strokes, nothing finer than 12 units, kept inside
   12..148, stroke 4.5 everywhere (4 allowed for small details).
2. **Avatars and card backs have fixed colours.** S10 shows them through `<img>`. CSS cannot tint an image, and
   `currentColor` then renders black: invisible on navy.
   - **Avatars:** a full-bleed deep tile, cream lines `#f4eddc` (not pure white), and at most one accent fill. They
     read on navy, black and paper alike, and look like polaroids in C. Motif inside x 20..140, y 15..145, since
     `object-fit: cover` crops the sides in the arched frames.
   - **Card backs:** their own theme's token colours on a transparent background.
   - Rejected: changing S10's `<img>` to a mask (S12 owns no client code, and photos would still need `<img>`).
3. **Avatar motifs never echo a role or card motif**, so no one reads a role into an avatar. The 16:
   `hedgehog cat fox rabbit turtle fish sparrow camel samovar pomegranate kite bicycle boat cactus mountain sun`.
4. **Files are named by id:** `emblems/<roleId|cardId>.svg`, `cardbacks/{a,b,c}.svg`, `avatars/<id>.svg`. Manifest
   entries are full paths under `assets/`.
5. **Sheets are generated, not hand-made.** `tests/assets/sheets.ts` renders them, and reuses the shots runner's
   server and states read-only for the app screens. Its pixel checks are the WebKit proof of tinting.
6. **Redraw loop:** up to two rounds inside S12 before the commit. Later wishes go through `/tweak` (assets are not
   protected paths).

## Prerequisites and traced facts (checked 2026-12-20)
- **Repository:** HEAD `d22f6f4`, tree clean. V(S10): `**Verifier:** PASS`. H(S10): **pending**, deferred by the
  user on 2026-12-20, who allowed S11 to S13 to start (`plans/S10/verification.md` line 43). So the gate H(S10)
  is not met; S12 starts on the user's word. Armed: all eight globals. Nothing to arm.
- **On disk:** `assets/` holds only `fonts/` and `keepawake.mp4`. No `manifest.json`, `emblems/`, `cardbacks/` or
  `avatars/` yet, and no `tests/assets/`.
- **S10 wiring (decision 1 of `plans/S10/plan.md`, re-read in `src/client/shared/art.ts`):**
  - Vite globs `assets/manifest.json` and `assets/{emblems,cardbacks,avatars}/*.svg` at build time.
  - An entry is a path under `assets/` or a file name in the kind's folder. Roles and cards share `emblems/`.
  - A missing entry or file gives the fallback.
  - `artIds('avatars')` drives the picker.
- **How each kind shows:**
  - Emblems are a CSS mask filled with `--accent`: 140 px on the card and own guide, 80 px in the role list.
  - Card back: `artUrl('cardbacks', 'b')` as an `<img>` 140 px wide, in place of `Star.tsx`.
  - Avatars: `<img>` with `object-fit: cover` in arched frames: 44×52 (God), 52×62 (B), 150×180 (lobby).
- **Build:** `vite.config.ts` has `assetsInlineLimit: 0`, so every SVG ships as `/assets/<name>-<hash>.svg` from
  the same origin (masks need it). The shots runner rebuilds when `assets/` is newer than `dist/`.
- **Ids:** 14 roles, 6 cards and themes `a b c` in `src/engine/ids.ts`. An avatar must match
  `^set:[a-z0-9-]{1,32}$` (`src/protocol/game.ts:52`, `schemas.ts:28`).
- **Text checks (T8, T10):** `.svg` is not scanned by `strings-static` or `offline`, so `tests/assets/` must catch
  text and URLs in SVGs. `assets/manifest.json` is product source: no Persian letters, no URL.
- **Shots:** `player-phone-reference` is viewport-only (390×844). The 14-role list is below the fold (seen in
  `plans/S10/shots/`).
- **Node:** Node 24 runs `.ts` directly (precedent: `npm run shots` = `node tests/shots/run.ts`).

**Owned paths:** `assets/emblems/`, `assets/cardbacks/`, `assets/avatars/`, `assets/manifest.json`, `tests/assets/`

No gate changes. No new npm dependencies (Playwright is already installed). No new Persian strings.

## Files and interfaces
- `assets/emblems/*.svg` (20), `assets/cardbacks/{a,b,c}.svg`, `assets/avatars/*.svg` (16): `viewBox="0 0 160 160"`,
  `xmlns` of www.w3.org only, `stroke-linecap="round" stroke-linejoin="round"` on the root.
  - Under 4 KB each. Drawn by hand as path data: nothing traced, nothing downloaded.
  - **Card back palettes:**

    | Theme | Lines | Fill |
    |---|---|---|
    | A | `#7a5524` | `#f0a646` (the wax seal) |
    | B | `#dcbb67` | `#36c2b7` (a small centre) |
    | C | `#1f1c17` or `#2e4a6b` | `#d6bd86` (the folder body) |

    C has no stamp: S16 overlays «محرمانه» from `fa.json`.
  - **Avatar palette:**
    - tiles: `#13245a #1d4a4f #3b2347 #4f2028 #3d2c17 #22303a #2b3d1f #0f2f3f`;
    - lines: `#f4eddc`;
    - accent: `#dcbb67 #36c2b7 #f3a542 #d65a6c`.
- `assets/manifest.json`:
  - `{ roles, cards, cardbacks, avatars }`, each a map from id to path, e.g. `"doctor": "emblems/doctor.svg"`.
  - Keys in the `ROLE_IDS` and `CARD_IDS` order.
- `tests/assets/check.ts`: pure.
  - `checkArt(root: string): string[]` lists every problem (empty when fine).
  - `checkSvg(kind, text): string[]` checks one file.
  - It holds the palettes above. Used by the tests and the sheet script.
- `tests/assets/art.test.ts`: the vitest file below (picked up by `npm test`, so `toolchain` runs it).
- `tests/assets/sheets.ts` is run as `node tests/assets/sheets.ts`. It writes into `$SHEETS_DIR` (default
  `reports/sheets/`) and runs one browser at a time. Exit 1 on any failed check.
  - A local `node:http` server on 127.0.0.1 serves `assets/` and an HTML page, so the masks are same-origin.
  - **Art sheets (Chromium):**
    - `emblems-a.png`, `emblems-b.png`, `emblems-c.png`: 20 cells, each the emblem at 140 px in that theme's
      `accent` on its `surface` (C: ink `#1f1c17` on paper `#ece2cb`), labelled `name_fa` and id;
    - `emblems-sizes.png`: B tint at 140, 80 and 48 px;
    - `cardbacks.png`: each back on its theme's card at 140 and 280 px;
    - `avatars.png`: 16 avatars in 52×62 arches on B navy, A black and C paper, plus 150×180.
  - **App sheets (WebKit, through `tests/shots/ctx.ts` and `states/player.ts`, imported without change):**
    - `app-card-back.png`: state `card`;
    - `app-card-shown.png`: state `card-shown`;
    - `app-reference-roles.png`: state `reference`, then `.b-roles` scrolled into view;
    - `app-picker.png`: state `join-new`, then `.b-picker` in view;
    - `app-lobby-tv.png`: a B lobby where God added 12 players with `set:` avatars, on the public screen at tv size.
  - **Checks, in Chromium and in WebKit:**
    - **Tint:** each emblem cell, and each of the 14 `.b-roles .emblem__mask` on the real reference page, has
      between 3 % and 60 % of its pixels near the tint colour. An element screenshot is decoded on a canvas in the
      page. Below 3 % means the mask is empty; above 60 % means a solid square.
    - **Loading:** every avatar and card back `<img>` loaded (`naturalWidth > 0`).

## Tests first (`tests/assets/art.test.ts`; each seen failing before any art exists)
1. `[UX11] the manifest maps all 14 roles, 6 cards, 3 card backs and 16 avatars to files that exist`
2. `[UX11] the check fails when an id lacks a file or a manifest entry` (temporary copy, one file deleted, one entry
   removed: each problem names its id)
3. `[UX11] the art folders hold only SVG files, each listed in the manifest`
4. `[UX11] each SVG has the 160 × 160 viewBox, round caps and joins, stroke widths 4 to 5, and no scaling transform`
   - Every `stroke-width` is in [4, 5], and at least one is present.
   - No `scale(` or `matrix(`.
5. `[UX11] no SVG holds image, text, script, style, foreignObject, title, desc, metadata, a comment, an href, url( or an address other than the SVG namespace`
6. `[UX11] emblems use only currentColor and none, with at most one filled shape`
7. `[UX11] card backs and avatars use only their palettes; an avatar has one full tile and at most one accent fill`
8. `[UX11] the checker rejects a bad SVG` (inline samples: `<text>`, `stroke-width="2"`, an `http` href, a second
   fill, `transform="scale(2)"`)
9. `[UX11] every avatar id fits the join schema as set:<id>` (the `AVATAR` regex from `src/protocol/game.ts`)
10. `[UX11] the art lookup finds every role and card through the real manifest` (`resolveArt` with the manifest and
    the file list read from disk)

**Secrecy.** No `[SECRECY:*]` test is new:
- No view field changes, and every client receives the same static files.
- The only role-dependent render is S10's own card face while held.
- S12.sh re-runs S10's `[SECRECY:player]` and `[SECRECY:public]` e2e with the art present (item 4).

## `scripts/checks/S12.sh` (frame of `S10.sh`; the toolchain already ran typecheck, lint and vitest)
1. Tests 1 to 10 above (a literal title list) passed in `reports/vitest.xml`.
2. `npm run build`. Then every manifest file has an emitted `dist/assets/<basename>-*.svg`, at least 39 in all.
3. `SHEETS_DIR=plans/S12/sheets node tests/assets/sheets.ts` exits 0, and the 11 PNGs named above exist and are not
   empty.
4. `npm run e2e -- --grep @S10 --grep-invert "with no art the role card shows the fallback frame"` exits 0:
   - `reports/e2e.xml` has no failed or skipped case;
   - every passed title ran in both `chromium` and `webkit`, at least 36 cases.
5. `plans/S12/shots/` (from the global `screenshots` run) holds `player-phone-{card,card-shown,reference,join-new}.png`.
   In `visible-text.json`, `player-phone-card` and `player-phone-join-new` hold no `name_fa` of any role, and
   `player-phone-card-shown` names exactly one role.

## Persian strings
None. S12 owns no `fa.json`. Sheet labels reuse `name_fa` from `content/` and print the Latin id beside it, so
you can name a redraw. The sheets live under `plans/` and are not product text.

## Reported, not adapted
1. **`currentColor` vs `<img>`.**
   - The plan wants every SVG in `currentColor` "so themes tint them".
   - S10 shows avatars and card backs as `<img>`, where they would render black.
   - Decision 2 (D-a) keeps `currentColor` for emblems only.
2. **The "all 14 emblems" shot.**
   - Acceptance asks that the reference page shot show all 14 role emblems. That shot is viewport-only, and the
     list is below the fold.
   - S12 cannot add a shot state: `tests/shots/` is owned by S11, which runs in parallel.
   - `app-reference-roles.png` and its pixel check cover it. A permanent shot state is left for S13.
3. **An S10 test turns false.**
   - `[UX11] with no art the role card shows the fallback frame` (`tests/e2e/player-card.spec.ts:44`) asserts the
     fallback frame on a dealt card.
   - With all 14 roles drawn, no role shows the fallback.
   - S12 does not own `tests/e2e/`, so S12.sh skips that one title by name. S13 should replace it (D-c): the dealt
     card shows the tinted emblem and the role name.
   - The fallback logic stays covered by S10's browserless `resolveArt` test.
   - If S11 runs the whole `@S10` suite after S12 is merged, it will see this failure. It is expected.
4. **Architecture "Assets" row.** It lists `emblems/` and `avatars/`, but not `cardbacks/`, which this plan and
   S10's code use. It needs a one-line note.
5. **The owner's own art (spec 9, UX11).**
   - Owner images go through the manifest, but S10's glob bundles only `*.svg`, at build time.
   - A PNG would need a code change, and any replacement needs `npm run build`.
   - Not S12's scope. README (S18) should say so.
6. **Hand-off to S11 (God night).** Avatar tiles are deep colour with cream lines. On God's night screens S11 may
   want to dim `.avatar__img` (for example `filter: brightness(0.6)`) to keep the console quiet. S12 cannot do
   this: it owns no `src/client/`.

## Review checklist for the user (sheets, remote)
1. `emblems-b.png`, then A and C: does each motif read as its role or card (motif table in the ux-spec)? List the
   ids to redraw.
2. `emblems-sizes.png`: is anything a blur at 48 px?
3. `cardbacks.png`: seal, star and folder. `avatars.png`: friendly, all distinct, none looks like a role.
4. `app-*.png`: do the card, guide list, picker and laptop lobby look like one game?
5. The "Never" list.

## Changed after approval

User request (2026-12-20): add funny illustrated human portraits the user made with an image model, in addition to
the 16 drawn avatars (25 in all). This is a requested spec change, not a weakened test: every other assertion is
unchanged, and the drawn avatars keep every rule above. An unfinished earlier idea (8 drawn funny avatars) was
dropped and its files deleted.

- Nine new ids, appended after `sun`: `laugher`, `gasper`, `moustache`, `smirker`, `grandma`, `hushed`, `winker`,
  `grumpy`, `sideeye`. They are single lowercase words because the join schema (`AVATAR` in `src/protocol/game.ts`,
  `[a-z0-9-]`) refuses capitals. None echoes a role or card emblem (no hat, white coat, jester or pyjamas).
- Source: nine 1024 px square JPEGs from the user's Downloads, copied and never changed there. Each was resized to
  256 x 256 (they were already square, so no crop was needed), saved as lossy WebP (quality 92, no metadata, no
  recolouring), 8 to 13 KB.
- The loader (`src/client/shared/art.ts`, S10) bundles only `*.svg`, and it may not change. So each portrait is
  `assets/avatars/<id>.svg`: a plain wrapper, `viewBox="0 0 256 256"`, holding one `<image>` whose `href` is a
  `data:image/webp;base64,` address. Nothing is loaded from outside. Fixed colours as with the other avatars.
- `tests/assets/check.ts`: `AVATAR_IDS` is `DRAWN_AVATAR_IDS` (16) plus `PHOTO_AVATAR_IDS` (9). New
  `checkPhotoSvg`: exactly that wrapper, a bare lossy WebP (one `VP8 ` chunk: no metadata, no alpha), 256 x 256,
  at most 40 KB. `checkArt` uses it for the nine ids and `checkSvg('avatar')` for the 16.
- `tests/assets/art.test.ts`: "16 avatars" becomes 25 (title, manifest keys, id count); the art folders hold 48
  files, not 39; the drawn-avatar rules (viewBox 160, stroke widths, palette, one tile, no `<image>`) now apply to
  the 16 drawn ones only; two new tests cover the portraits and the portrait checker (it rejects a remote address,
  extra markup, metadata, a wrong size and an oversize file). The art tests are twelve, not ten.
- `scripts/checks/S12.sh`: the titles list, "twelve", 48 files. `tests/assets/sheets.ts`: the avatar sheet expects
  `AVATAR_IDS.length * 4` images (was 64).
- Sections above that say 16 avatars or 39 files are superseded by this one.

### Second request (2026-12-20): a tenth portrait avatar and 12 role portraits

Requested spec change, approved by the user; no assertion is weakened.

- Tenth portrait avatar `braid` (the user's `general/Gemini_Generated_Image_26a860f435bb5d9d-9.jpeg`), done exactly as
  the nine: 256 x 256 lossy WebP in the SVG wrapper. Avatars are 26 in all and the art folders hold 49 files. The
  tests, `check.ts`, `S12.sh` and the picker/lobby sheets count 26 and 49.
- Role portraits for a future theme, in `assets/portraits/<roleId>.webp` (12 of 14 so far: bodyguard, dieHard, doctor,
  drLecter, godfather, joker, mayor, psychiatrist, seller, simpleCitizen, simpleMafia, sleepwalker). The user's file
  names `jocker` and `psychriatrist` are typos for the role ids `joker` and `psychiatrist`. Each was resized from
  1024 x 1024 (already square, no crop) to 512 x 512, lossy WebP quality 85 (21 to 36 KB), no metadata, no recolouring.
  No theme, manifest entry or loader uses them yet (the manifest and `src/` are unchanged). `detective` and
  `professional` are missing and still to be made. The originals stay untouched in `assets/gemeni-generated/`, hidden
  locally through `.git/info/exclude`.
- New tests in `tests/assets/art.test.ts` (the art tests are fourteen now): every file in `assets/portraits/` is named
  `<roleId>.webp` for one of the 14 role ids, is a 512 x 512 WebP (one bare `VP8 ` or `VP8L` chunk: no metadata, no
  alpha) of at most 80 KB; a missing role is only reported (`console.warn`), not a failure, while the set is collected;
  and a test that `checkPortrait` (in `check.ts`) rejects a bad name, size, format, metadata and oversize file.
  `S12.sh` lists both titles and expects 12 review sheets (new: `portraits.png`, made by `tests/assets/sheets.ts`,
  which also loads every portrait in both browsers).
