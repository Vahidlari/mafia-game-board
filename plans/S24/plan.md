# S24 plan: role portraits on the role card and God's show-role sheet

## Summary
**What the user gets.** When a player holds their role card, the phone shows that role's funny portrait in a frame that
fits the theme: A a rounded amber-rimmed spotlight, B an arch on navy, C a taped Polaroid. Beside the portrait sit the
line emblem, now a small seal, and the Persian role name. God's "show one role" card gets the same portrait. The image
loads in the background after the deal, so the first hold shows it at once. If it is not ready yet or fails, the emblem
fills the same frame and nothing moves. The laptop and other phones load no portrait.
**What the user must do.** Answer decisions 1 to 5 below. There are no new Persian strings and no new npm dependency.
**What is risky.** (1) Secrecy: a phone may load only its own portrait, and only after the deal. The laptop loads none.
Request-log e2e tests (5 to 8) check this, and a source check makes sure no public or recap file can use the portrait.
(2) Space: with the portrait added, the role card must still fit a small phone. Test 12 and the `-small` shots check
this at 360×640. (3) Theme C's God sheet has never been photographed. Its hand line is probably dark text on a dark
background (Reported 5).
**What I need decided (my pick in bold).**
1. Frame for theme A: **a rounded square with an amber rim, an inner vignette and a slight desaturation**, or a round
   medallion. A circle cuts off the sides of the baked-in English caption (e.g. "psychiatrist" and "simpleCitizen"
   reach the edge of a 512 px circle). Also, the ux-spec gives theme A the frame "rounded rectangle, spotlight".
2. Smallest supported phone: **360×640** (tested and photographed), or 375×667. No document defines one yet.
3. **Widen the owned paths by `docs/design/ux-spec.md`** to record the portraits in UX11 and the Artwork brief, and the
   user's 2026-12-22 exception for the English captions baked into the images in UX9. The alternative is to leave the
   spec unchanged, which keeps the contradiction (Reported 2).
4. God's sheet at night (intro night): **dim the portrait like the night avatars (opacity 0.6) and give the Polaroid
   paper the night card colour, not white**. The alternative is the full-bright image. The ux-spec says God's night
   screens have no pure white and no flashes.
5. The new `professional` portrait (beanie, round dark glasses, black gloves, silenced pistol) is a clear nod to the
   film character Léon. **Accept it, as the `drLecter` and `godfather` nods were accepted**: it is a cartoon, with no
   cast likeness, logo or footage. The alternative is to regenerate it, in which case the role shows its emblem until
   the new image arrives.

## Prerequisites checked on disk (2026-12-22)
- S16, S18 and S23 are verified (`plans/S16|S18|S23/verification.md`). HEAD is `edd7edd` and the tree is clean.
- `assets/portraits/` holds 12 tracked WebP files, each 512×512 with one bare `VP8 ` chunk. `detective` and
  `professional` are missing. `assets/gemeni-generated/` is excluded through `.git/info/exclude`, has never been
  tracked and must stay untracked. Its `roles/detective.jpeg` and `professional.jpeg` are 1024×1024.
- No sharp, jimp or squoosh in `node_modules`. `cwebp` 1.6.0 (Homebrew libwebp) is at `/opt/homebrew/bin/cwebp`, so
  no npm dependency is needed. S12's notes give the settings for the 12 (resize to 512, lossy q85, no metadata) but not
  the tool. As a trial,
  `cwebp -quiet -q 85 -resize 512 512 -metadata none <jpeg> -o <webp>` in the scratchpad gave 35,068 and 24,826
  bytes. Both have one `VP8 ` chunk and both pass `checkPortrait` (`tests/assets/check.ts`) with no problems. The
  builder records the command in `plans/S24/build-notes.md`.
- `vite.config.ts` has `assetsInlineLimit: 0`. Built assets are named `[name]-[hash]`, e.g. `doctor-XXXX.webp`.
  Static files are served with `Cache-Control: public, max-age=3600` (`src/server/http/static.ts:73`). An eager
  `?url` glob (as `art.ts` uses today) puts only URL strings in the bundle; nothing is fetched until an image uses one.
- `art.ts` globs only `{emblems,cardbacks,avatars}/*.svg`. `checkArt` knows only 4 kinds, and `art.test.ts` pins the
  manifest's keys to those 4.
- The role card (A, B, C `player/RoleCard.tsx`) puts its face in the DOM only while it is held. It uses `useCard`
  (release, blur, hidden page or 4 s hide it). God's `ShowRole.tsx` shows a star, the role name and the text while
  held, with no emblem. `.showrole` paints `--ink` on `--night-bg` in every theme. God's page loads every theme's
  `tokens.css` but none of `a.css`, `b.css` or `c.css`, so the frame CSS must live in a file God loads.
- The role-face side tag (`.a-side`, `.b-side`, `.c-side`) is 13 px. That is under the 15 px phone minimum, an S18
  open point.
- Existing shots `player-phone-card-shown{,-a,-c}` and `god-phone-show-role` (B only) will now show portraits.

**Owned paths:** `assets/portraits/`, `assets/manifest.json`, `tests/assets/`, `src/client/shared/art.ts`,
`src/client/shared/ui/`, `src/client/themes/`, `src/client/god/`, `src/client/player/`, `src/client/fa.json` (no
change expected), `tests/e2e/`, `tests/shots/`, and, if decision 3 is approved, `docs/design/ux-spec.md` (only UX9,
UX11 and "Artwork brief"). No asset path is protected (`scripts/protected-paths` lists none under `assets/`).
No gate changes.

## Files to change and interfaces
- `assets/portraits/detective.webp` and `professional.webp`, made with the `cwebp` command above. The 12 others stay
  unchanged. `assets/manifest.json` gets a fifth key, `portraits`, mapping the 14 role ids in `ROLE_IDS` order to
  `portraits/<id>.webp`.
- `tests/assets/check.ts`: `checkArt` also checks `portraits` (ids `ROLE_IDS`, file `portraits/<id>.webp`, bytes
  through `checkPortrait`), plus every file in `portraits/` being listed.
- `src/client/shared/art.ts`: `ArtKind` gains `'portraits'`, with `DIRS.portraits = 'portraits'`. A second eager glob
  `../../../assets/portraits/*.webp` with `query: '?url'` is added; no `?inline` and no data: URLs.
  `artUrl('portraits', id)` returns the URL or null.
- `src/client/shared/ui/usePortrait.ts`: `usePortrait(role: RoleId | undefined): { url: string | null; ready: boolean }`.
  When `role` is set and has a URL, it creates an `Image` that is never attached to the DOM, sets `src`, and awaits
  `decode()`. Success sets `ready`. Failure, no URL or no role leaves `ready` false. The effect cancels on a role
  change or unmount (an undone deal) and requests nothing while `role` is undefined.
- `src/client/shared/ui/RolePortrait.tsx` and `portrait.css`, imported by the component, so God loads it too:
  `<RolePortrait role theme url ready />` renders `<span class="role-portrait role-portrait--{a|b|c}"
  data-portrait="ready|fallback" aria-hidden>`. It holds the `<img alt="" decoding="sync" draggable={false}>` when
  ready, or else a large tinted mask of the role's emblem (`role-portrait__emblem`, not `.emblem--art`). The frame
  size comes from one CSS variable set per viewport (e.g. `clamp(...)` of `dvh`) and never depends on the load state.
  The frames are static, with no animation or transition:
  - A: rounded square (`--radius-card`), 2 px `--accent` rim, inner vignette as an overlay (it must not darken the
    caption band), `filter: saturate(.8)`.
  - B: arch top on a `--surface` navy mat, 2 px `--accent` border.
  - C: an off-white Polaroid border, deeper at the bottom, a static −2° tilt, and a translucent tape strip through a
    pseudo-element. Its colour rules are under `html:not([data-night])`.
  - At night (`html[data-night]`, God only): the dimming of decision 4.
- The three `themes/{a,b,c}/player/RoleCard.tsx`: call `usePortrait(role)` at the top, so it runs at rest after the
  deal. The face becomes the frame, then the name row (the existing `Emblem`, restyled as a seal of at least 40 px next
  to the name, so the emblem and name appear once), then the side tag, then the text. `data-portrait-ready` is set on
  `[data-role-card]` when decoding has finished. The back, the hold and `useCard` stay unchanged. In
  `{a,b,c}.css`, the face is sized so that it fits at 360×640, the side tag goes to 15 px, and the reduced-motion
  rules stay. In C, the 54 px face name may shrink to fit.
- `src/client/god/ShowRole.tsx` and `god.css`: `usePortrait` runs on the pick (not before). While held, the card
  shows `RolePortrait` with `theme={game.theme}` and the `Emblem` seal with the name, which replaces the separate
  `strong` so the name appears once. At rest it shows the star and the hold text as today. The day contrast of
  `.showrole` in theme C is fixed (Reported 5).
- `tests/shots/states/portraits.ts` and `run.ts`: register the states below, and write `dom-s24.json` and
  `layout-s24.json`.
- If decision 3 is approved, `docs/design/ux-spec.md`: UX11 gets a note ("2026-12-22, S24: role portraits from
  `assets/portraits/` sit beside the emblem on the own role card and God's show-role card; the emblem stays the
  fallback"), the Artwork brief lists the portraits, and UX9 gets a note that the English caption baked into a
  portrait is part of the image, kept by the user's decision. No other edits.
- No Persian is added anywhere. `fa.json` stays unchanged.

## Tests first
They all fail before the code. One line in an earlier test changes, and it is not weakened: in `art.test.ts`, the
first test's key list `['avatars', 'cardbacks', 'cards', 'roles']` gains `'portraits'`. Its title is unchanged.

Vitest (`tests/assets/art.test.ts`):
1. `[UX11] the manifest lists a portrait for each of the 14 roles as portraits/<roleId>.webp, and each file passes the portrait check`
2. `[UX11] assets/portraits holds exactly the 14 role portraits, each listed in the manifest`
3. `[UX11] the art check fails when a portrait is missing, unlisted, misnamed or not a bare WebP`
4. `[UX11] the art lookup finds every role's portrait through the real manifest, and an id without an entry gives null`

E2E (`tests/e2e/portraits.spec.ts`, tag `@S24`, Chromium and WebKit). A request is a portrait request if its path is
`/assets/*.webp`. The test first reads `dist/assets/` and requires exactly 14 such files, one per role id prefix
`<id>-`, so the filter can never be empty. Listeners are attached before `goto`.

5. `[SECRECY:player] a phone requests no role portrait before the deal, then only its own role's portrait, and at rest its page holds no portrait address @S24`
   This runs with 4 phones of different roles, at least one mafia. It records requests from the join through the deal,
   a hold, release and a reload. It checks for no `.webp` in `innerHTML` at rest. The test asserts "own file only",
   not "once", because the cache rules decide repeats.
6. `[SECRECY:player] with paper cards a phone requests no role portrait until the introduction night ends, then only its own @S24`
7. `[SECRECY:public] in theme {a|b|c} the laptop requests no role portrait from the lobby through the night, the day, the end and the revealed recap @S24` (×3)
8. `[UX8] in theme {a|b|c} God's show-role sheet requests only the picked player's portrait, on the pick, and shows it in the theme frame with the emblem seal only while held @S24` (×3)
   This also checks that God's console requests no portrait after the deal and before the pick.
9. `[UX11] in theme {a|b|c} the held role card shows the own role's portrait in the theme frame, with the emblem seal and the role name beside it @S24` (×3)
   It checks `naturalWidth` 512, `alt=""`, the `.role-portrait--{theme}` frame, one visible `.emblem__mask` and the name.
10. `[UX11] in theme {a|b|c} a portrait that cannot load leaves the role's emblem in a frame of the same size and the card still shows and hides @S24` (×3)
    The portrait is aborted with `page.route`. The test checks there is no `img` in the frame, and that the box equals
    the one from test 9 at the same viewport.
11. `[UX11] the portrait is decoded before the first hold: the face shows it at once, and the frame keeps its size from rest to reveal @S24`
    The test waits for `data-portrait-ready`, holds, and checks that in the first frame `img.complete` is true and
    `naturalWidth` is above 0.
12. `[UX4] in theme {a|b|c} at 360 × 640 the held card's face fits inside the card with all text at 15 px or more and no sideways scroll @S24` (×3)
    It uses the dealt phones with the longest card text and the longest role name.
13. `[UX10] in theme {a|b|c} the portrait adds no animation or transition of its own, with or without reduced motion @S24` (×3)

The earlier tests must still pass: S10 `[UX4]` card, S13 `[UX11]` emblem, S18 role-card secrecy and "phones animate
only the role card and the last-move card".

## `scripts/checks/S24.sh` (only what the global checks do not cover)
This file follows S23.sh: titles come from this plan, there is no Persian in the script, and **every node block ends
with `|| fail "check crashed"`**.
1. Build. Run e2e `--grep "@S24"`. Run a second pass with `--grep "\[SECRECY:player\]|\[UX4\]|\[UX11\]|phones animate only the role card"`.
   Titles 5 to 13 (the ×3 ones expanded) must pass in both browsers. The S10 card test, the S13 emblem test, the S18
   role-card secrecy test and the three "phones animate only" cases must have run and passed.
2. `reports/vitest.xml`: titles 1 to 4, and every vitest title at the base commit, passed.
3. Assets: `git ls-files assets/portraits` lists the 14 `<roleId>.webp`. Nothing under `assets/gemeni-generated/` is
   tracked. `dist/assets` holds exactly 14 `.webp` files, one per role id prefix. No built JS or CSS contains
   `data:image/webp`.
4. `fa.json` is byte-identical to the base. No Persian was added outside `fa.json`. `data-latin` is only `name` or
   `address`.
5. Every e2e title at the base is still there, word for word. No earlier e2e or `*.test.ts` file changed, except
   `art.test.ts`, whose diff to earlier lines is exactly the one key-list line (added tests excluded).
6. Shots exist for B, `-a` and `-c` (15), plus the six base images:
   - `player-phone-portrait`: doctor, held, ready, 390×844
   - `player-phone-portrait-small`: mayor, held, ready, 360×640
   - `player-phone-portrait-fallback`: professional, held, portrait aborted
   - `god-phone-show-role-portrait`: detective, held, by day
   - `god-phone-show-role-portrait-night`: professional, held, intro night
7. `layout-s24.json` (every S24 phone state): no text under 15 px, no face child outside the face box, no sideways
   scroll, the viewport as named, and the frame square, with the same size in `portrait` and `portrait-fallback` of
   one theme.
8. Contrast: every S24 shot of every theme has no entry below 4.5:1. This is strict, with no allowlist.
9. `dom-s24.json`. Ready states: one `img` in `.role-portrait--{theme}`, `naturalWidth` 512, `alt` empty, one
   visible `.emblem__mask`. Fallback: no `img`, one `role-portrait__emblem`. Night: the portrait's computed opacity is
   at most 0.7 (if decision 4 is approved).
10. Source rules:
    - `RolePortrait`, `usePortrait` and `'portraits'` appear only in `art.ts`, `shared/ui/RolePortrait.tsx`,
      `usePortrait.ts`, the three `player/RoleCard.tsx` and `god/ShowRole.tsx`.
    - None of them appears in `src/client/public/`, `themes/*/public/` or `themes/recap/`.
    - `new Image(` appears only in `usePortrait.ts` and in files that already had it at the base. There is no
      `rel="preload"` or `prefetch`.
    - Changed CSS has no `infinite`, no animation over 4 s, no added transition except `none`, and logical properties
      only. Theme C colour rules are scoped with `html:not([data-night])`.
    - No `Intl`, `toLocaleString` or `confirm(`/`alert(` in changed TSX.
11. If decision 3 is approved, the `ux-spec.md` diff stays inside UX9, UX11 and "Artwork brief".

## New Persian strings
None. The portraits have empty alt text, and the role name already comes from `content/roles.json`.

## Reported, not adapted
1. The plan and the brief say the portrait is decoded "before the card flip (S18's two-sided flip)". The role card does
   not flip. S18 left it as built: A fades in over 250 ms, B scales and fades over 220 ms, C slides up over 250 ms. The
   two-sided flip with `CardBack` exists only on the last-move and lottery cards. This plan reads "before the flip" as
   "before the first hold".
2. UX11 says role art is "one set of single-colour line emblems" and rejects full illustrations. UX9 says all app text
   is Persian, but the portraits carry English captions. Both now contradict the user's 2026-12-22 decisions
   (decision 3).
3. The suggested round medallion for A clips the captions, and the ux-spec gives A the frame "rounded rectangle"
   (decision 1).
4. `professional` evokes Léon (decision 5). `drLecter` and `godfather` were flagged in S12 the same way.
5. Theme C's `.showrole` puts `--ink` (#1f1c17) on `--night-bg` (#14130f) by day, so the hand line is probably close
   to 1:1. It has never been photographed in C. The strict `-c` shot will show it, and S24 fixes it in `god.css`. This
   is expected, not measured.
6. The 13 px side tag on the role face is an older S18 open point. S24 raises it to 15 px because its shots are strict.
7. `architecture.md`'s assets row and "Assets" line do not mention `portraits/` (true since S12). Built file names
   carry the role id (`doctor-XXXX.webp`), as the emblem SVGs already do. The game protocol is plain on the LAN anyway,
   so nothing new leaks, and no change is proposed.
8. No document defines the smallest supported phone (decision 2).
