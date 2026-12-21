# S16 build notes

Built from `plans/S16/plan.md`, decisions 1 to 12 as picked, the two new Persian keys text for text (`player.card.stamp`, `public.caseFile`).

## Changed
- `src/client/themes/c/`: `c.css`, `Fuse.tsx`, `Polaroid.tsx`, `Marks.tsx` (stamp, folder), `Arrivals.tsx`, `player/*`, `public/*`; B's `NewPlayer`, `Reference`, `midday.ts` reused.
- Shells and `god/themes.ts`: typed record `{ a, b, c }[view.theme]`; `isBuilt` true for all three. `fa.json`: two keys.
- Tests: `theme-c.spec.ts`, `theme-c-day.spec.ts`, `s16-helpers.ts`; two old bodies flipped (`god-lobby.spec.ts`, `theme-a.spec.ts`, titles kept). Shots: `states/themeC.ts`, `measureC.ts`, `run.ts` writes `layout-c.json` (plus a `SHOTS_ONLY` name filter for iterating), `day.ts`/`player.ts` accept C's class names.
- Review recording takes `c`: `tests/review/game.spec.ts`, `scripts/review/run.mjs`, `page.mjs` (default `b,a,c`). `recorder.ts` is frozen and types the theme `'a' | 'b'`, so `game.spec.ts` casts; it only uses the value as a folder name.
- `scripts/checks/S16.sh` (checks 1 to 12 of the plan).

## Evidence
- `tests-red.txt`: 34 of 34 `@S16` runs failed before the code (Chromium and WebKit).
- After: `@S15|@S16|@S22|UX13` 68/68 in both browsers; vitest 361/361; typecheck and lint clean.
- Checks 2 to 12 of `S16.sh` pass on their own; check 1 (build and e2e) is for `scripts/verify.sh S16`.
- `plans/S16/shots/`: 184 images, `layout-c.json` (roster inside 0 to 720, small text empty, out stamps inside photos, speaker name 64 px, seat 24 px), no external requests.
- `npm run review` after the build: theme b 43.8 MB, theme a 47.7 MB, theme c 43.7 MB, zip 130.8 MB, run time 283 s.

## Notes
- Laptop e2e pages open at phone size (Pixel 7 / iPhone 13), so C's laptop layouts are mobile-first and the 900 px rules apply the two-column day; the layout test sets 1280x720.
- Digits in Markazi look like Arabic-Indic forms; they are the font's Persian digits.
- Not done (not owned): the «بعد از تو» turn line (needs a queue in `PlayerView`); A and B with 13+ players still wrap past 720 px (plan Reported 5).

## Fix round 1
- strings-static: five Persian words in comments under `themes/c/` (c.css, Polaroid, RoleCard, Day, End) replaced by English; grep of U+0600 to U+06FF in `themes/c/` is now empty. No string or key changed.
- S16.sh check 1: cause was the spec, not the check. The 12/20-player title ran as two tests titled "with 12 players" and "with 20 players", so "with 12 and with 20 players" matched nothing. Now two runs of the plan's exact title, in `describe('with 12 players')` and `describe('with 20 players')` (junit names contain the full title; check unchanged). Check 1 as S16.sh runs it (both greps, both browsers) passes.
- typecheck, lint, vitest 361/361 clean.

## Fix round 2 (UI review 12 findings, verifier)
- UI 1: `.c-tiles` grid (3 columns, gap), tiles at least 44 px, «گرفته شده» small text 15 px (UI 11). UI 2: reused guide under `[data-layout='c']`: paper frames, manila cards, no arches, pills in pencil blue (mafia in stamp red).
- UI 3: inquiry emblems 96 px. UI 4: finale: `--cols` grid (5 x 2 for 10 players), centred red stamped headline, out stamps below the seat tab. UI 5: tally panel centred (640 px), names and counts 34 px.
- UI 6: out stamp low in the photo, paper fill, strike drawn under it. UI 7: the fuse track is full width under the case file's two columns; file padding taller; tab text no longer cut (tab 28 px high).
- UI 8: the outcome is a case file (`c-file`) with the «بیرون» stamp on an eliminated outcome; the queue is left out when it only lists the outcome's players. UI 9: `word-spacing: -0.06em` on C display titles.
- UI 10: the phone turn timer block sits at the top. DEVIATION from plan Reported 4: the old hint line (`player.turn.hint`, `data-turn-hint`) stays, because S16.sh check 7 requires every B data hook in C, and A and B show it too; the «بعد از تو» line is still left out (no queue in `PlayerView`).
- UI 11: role name on the card face 54 px. UI 12: new shot `public-tv-day-twenty-c` (20 players built by commands, two out, challenge before the first speaker) in `layout-c.json`; S16.sh checks 9, 10 and 12 list it (added, nothing loosened); 185 shots.
- Verifier: test 10 `[R26]` now also runs a challenge between two turns (5 s long turn ended, then R's challenge alone: pill without «توی نوبت», only R lit, nothing resumes), checks the pill and the highlight are gone when it ends, and that a paused timer lights nobody. Line-1 comment fixed, `[UX1]` uses `t('player.end.won')`, `MarkSheet` clears `data-layout` and `data-reused` from the shared `.sheet-layer` on unmount, comment fixed. A reduced-motion override for the finale headline was added at the end of `c.css` (the new thump otherwise moved a transform).
- Not changed: the fuse burns toward the inline-end side with the spark at the inline-start edge (the bar is anchored at the inline-end; reading "from the inline-start side" as the edge that burns).
