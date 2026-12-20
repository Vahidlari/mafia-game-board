# S10 build notes

## Evidence
- Failing first: the 17 browser tests, run in Chromium before any client code, all failed; the 2 browserless tests
  failed to load (`shared/art.ts` not found).
- `scripts/checks/S10.sh`: all 8 checks ok (19 titles; 38 runs, Chromium and WebKit).
- typecheck and lint clean; vitest 37 files, 322 tests passed.
- `--grep-invert @S10` (S2 and S9, both browsers): 86 passed.
- Global `integrity`, `strings-static`, `strings-rendered` run one by one: ok. `scripts/verify.sh S10` was not run.
- Shots: 50 images in `plans/S10/shots/` (git-ignored).
- Nothing to arm: every global check is already in `scripts/checks/armed`.
- One fix to the new tests after the code: two of them joined with a name the fixtures already use.

## Gap against the plan
- **Phone header during the day has no title.** The plan shows «روز {n}» there, but `PlayerView` carries no day
  number and S10 owns no views. The laptop board shows it. Needs a day number in the player view (S11 or later).

## Choices made inside the plan
- Join refusals show under the field or the tiles; `Shell` has a new `quiet` flag so the toast does not repeat them.
- A new player is remembered by name (the phone never learns the new profile's id), a claimed one by id.
- The page scrolls as a whole: no inner scroll areas, so nothing is clipped.
- The phone's photo button offers camera and gallery (no `capture` attribute).
- Extra files beside the planned ones: `player/PlayerApp.tsx`, `player/useReference.ts`, `public/PublicApp.tsx`,
  `themes/b/Arrivals.tsx`, `themes/b/Star.tsx`.

## Screenshot review
- Phone screens also checked in WebKit at 390x664: card, hint and guide button fit; the new-player sheet needs no
  scroll.
- Laptop lobby and board checked with 20 players at 1280x720: both fit without scrolling.

## Not tried
- A real iPhone (camera photo, HEIC) and the emblem tinting with real art. Both are in the M2 device check or S12.

## Fix round 1 (screenshot font race)
- `verify.sh S10` failed once: `player-phone-night` fetched no font. The night screens have no words, so a fetch
  happened only if the loading title was painted before the view arrived: 13 of 25 tries fetched nothing.
- Both night shot states now ask the server for the font (`tests/shots/states/font.ts`); 25 of 25 each fetched it.
  `npm run shots` passed 4 times in a row. The check in `run.ts` is unchanged.
- The other S10 states keep text on screen, so they request the font by themselves.
