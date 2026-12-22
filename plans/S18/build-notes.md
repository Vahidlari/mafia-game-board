# S18 build notes

Built from `plans/S18/plan.md`, decisions 1 to 8 as picked. `scripts/verify.sh` was not run (the coordinator runs it);
`scripts/checks/S18.sh` was run directly. Nothing is committed. `fa.json` is unchanged; no Persian was written.

## What was built
- `src/client/shared/motion.ts`: `useSettle(snapshot)` (settle on first view and after reconnect), `useFreshOut` (C stamp
  thumps once on the laptop when a player is first seen out). Both shells call `useSettle`.
- `src/client/shared/ui/CardBack.tsx`: text-free card back, `[data-card-back]`.
- Themes A, B, C: two-sided card flips (A/B last-move, lottery, published card; C lottery; C last-move and published
  keep the paper slide), night veil, moon rise (B), folder shut (C), outcome and morning entrances, lamplight (A),
  midday sleep still in all themes; reduced motion animates only opacity (final override block per theme).
- `data-lobby-line` hook on the laptop's lobby narration line in all three themes.
- Contrast (decision 7): A out badge 20 px, A/B out portraits greyed instead of faded, B strip and end roster, lottery
  out colours; C: `--muted` darkened to `#5c5242` (tokens.css), out photos greyed, taken name tile at full ink, silenced
  line and mafia side tag in `#8f1d17`, last-10 timer on lighter paper (digits keep the stamp red an earlier test asserts),
  night counter not dimmed.
- Shots: `-rm` states (`tests/shots/states/motion.ts`), `measureMotion`, `motion-s18.json`, contrast measured for every
  `-c` shot (`contrast-c.json`, entries carry `el`).
- `README.md`: stale lines fixed, English "Game night checklist".
- `scripts/checks/S18.sh`.

## Deviations and notes
- Test 7 ([SECRECY:player]) already passed on the unchanged build; it was strengthened (the drawer's `[data-last-move]`
  holds exactly one `[data-card-back]` in A/B, none in C) so it was red first. See the addendum in `tests-red.txt`.
- Test 6 (lobby line) was red only for the missing `data-lobby-line` hook.
- Shot exceptions: `public-tv-end-rm` opens the page after the fixture's end; `player-phone-card-shown-rm` is shot 400 ms
  after the hold (the role card hides after 4 s).
- Test data names in `motion.spec.ts` are Latin (`Mahtab`, `Aida`) and the digit regexes use `\u06f0-\u06f9` escapes, so the spec holds no Persian letters or digits (fix round 1).
- `S18.sh` title parser reads only the "Tests first" section (the plan's numbered decisions would otherwise override).

## Real results
- Red run: `plans/S18/tests-red.txt` (both browsers, 40 failed, 2 passed; test 7 strengthened after).
- `npx playwright test --grep "@S18"`: Chromium 20 passed, WebKit 20 passed. Full e2e (before the C contrast edits): 374 passed
  (19.8 min). After the C contrast edits: `S18.sh` e2e run (@S18 and earlier reduced-motion, thump, UX1, R23, R16, held-card
  cases, both browsers) all passed, and `theme-c.spec.ts` + `theme-c-day.spec.ts` 17 passed in Chromium.
- `npm run typecheck` and `npm run lint` clean. `npm test`: 46 files, 385 tests passed.
- `npm run shots` into `plans/S18/shots`: 235 images. `motion-s18.json` and `contrast-c.json` (63 theme-C shots): `low` empty
  for every theme-C shot at the first build (the whole-page measure of fix round 1 replaced this, see below); every laptop `-rm` entry is 1280x720, bottom <= 720, scrollHeight <= 720, no small text.
- `scripts/checks/S18.sh`: the e2e part passed in the run; a syntax slip (an apostrophe inside a quoted comment) and a
  title-parse bug were fixed afterwards, and the non-e2e parts were re-run from a copy without the e2e lines: all ok. The
  full script was not re-run end to end after that fix (about 11 minutes); the coordinator's `verify.sh S18` will.
- `npm run review`: 4 min 45 s (3 games, 4.7 min of recording); `build/review` 137 MB (a 48 MB, b 45 MB, c 44 MB,
  index.html 104 KB). README says "about 5 minutes": correct.

## Fix round 1 (UI review F1-F8, verifier F1-F6)
- UI F1: B out-player names stay at full ink on the phones; only the avatar is greyed (opacity 1, grayscale, brightness .75), like A and C. B's `.b-tag--out` is `#ff9aa8` (4.5:1 on the row). A's closed-vote pill on the midday screen is `#ff7a84`.
- UI F2: `measureContrastWhole` (tests/shots/run.ts) scrolls the page's scroller one screen at a time for EVERY shot. `contrast-c.json`, `contrast-a.json`, `contrast-b.json` (B includes the base images) are written. `-rm` shots and everything S18 touches have `low` empty. The rest is listed below.
- UI F3: new shots `public-tv-day-eliminated{,-a,-c}` and their `-rm` twins (shots now 241 images). `S18.sh` covers them (30 twin pairs, shot list, contrast).
- UI F8: README line 65 "(see above)", line 67 says a spare phone must be approved from the connected God phone.
- Verifier F1: test 2 now reloads the laptop on the elimination outcome and on the end scene (and reaches a closed vote and the end, which is F3). Red first with `useSettle` commented out of `PublicApp.tsx` (output in `tests-red.txt`), restored.
- Verifier F2: test 2 (theme b) shown red with `.b-midday .b-spark { animation: none }` emptied; test 3 (theme c) red with the lottery faces taken out of the reduced-motion block. Both in `tests-red.txt`, both restored. Not red first before the code and why: test 2 and test 3 in the original red run failed only for the missing lobby hook and a harness slip; tests 4 and 5 in theme B failed on a `[data-layout]` locator the phone page lacks. Their real reasons were shown only in this round, by the two temporary breaks above (test 4 and 5 were red for real reasons in A and C in the original run; B was not shown red for its own reason).
- Verifier F3: done (see F1). Verifier F4: wording corrected above.
- Shot code changed (run.ts, states): `npm run review` was run again, see the end of this file.

## Open for /tweak (older surfaces S18 does not touch; contrast measured over the whole page, not fixed)
`scripts/checks/S18.sh` requires that every theme A or B shot with `low` entries is named here and that its numbers (lowest ratio, count of low texts, the same for the first screen) do not get worse. Theme-C, reduced-motion and elimination shots may not be listed and must be clean (round 2: the two God theme-C shots were fixed in theme C CSS and removed from this list). The god-phone and join-screen items may partly be measure artefacts (the measure reads `backgroundColor` only, so gradient buttons and dimmed rows read low); the first screen of each was passing before.
- `player-phone-join-a`: lowest 1.74:1, 5 texts, first screen 1.74:1, 6 texts (contrast-a.json)
- `player-phone-reference-roles-a`: lowest 1.79:1, 3 texts, first screen 1.79:1, 1 texts (contrast-a.json)
- `player-phone-reference-a`: lowest 1.79:1, 3 texts, first screen 1.79:1, 1 texts (contrast-a.json)
- `player-phone-roster-a`: lowest 2.35:1, 1 texts, first screen none, 0 texts (contrast-a.json)
- `player-phone-night-a`: lowest 2.67:1, 1 texts, first screen 2.67:1, 1 texts (contrast-a.json)
- `player-phone-morning-a`: lowest 2.35:1, 1 texts, first screen none, 0 texts (contrast-a.json)
- `player-phone-day-last10-a`: lowest 3.75:1, 1 texts, first screen 3.75:1, 1 texts (contrast-a.json)
- `player-phone-end-a`: lowest 2.35:1, 4 texts, first screen 2.35:1, 3 texts (contrast-a.json)
- `public-tv-last10-a`: lowest 3.75:1, 1 texts, first screen 3.75:1, 1 texts (contrast-a.json)
- `god-phone-end-recap-a`: lowest 2.52:1, 21 texts, first screen 2.52:1, 18 texts (contrast-a.json)
- `god-phone-add-history-a`: lowest 2.43:1, 1 texts, first screen none, 0 texts (contrast-a.json)
- `player-phone-offline`: lowest 2.77:1, 1 texts, first screen 2.77:1, 1 texts (contrast-b.json)
- `god-phone-unpaired`: lowest 2.38:1, 1 texts, first screen 2.38:1, 1 texts (contrast-b.json)
- `god-phone-badcode`: lowest 4.2:1, 1 texts, first screen 4.2:1, 1 texts (contrast-b.json)
- `god-phone-pending`: lowest 2.38:1, 2 texts, first screen 2.38:1, 2 texts (contrast-b.json)
- `god-phone-rejected`: lowest 2.38:1, 2 texts, first screen 2.38:1, 2 texts (contrast-b.json)
- `god-phone-locked`: lowest 2.38:1, 2 texts, first screen 2.38:1, 2 texts (contrast-b.json)
- `god-phone-request`: lowest 4.28:1, 1 texts, first screen 4.28:1, 1 texts (contrast-b.json)
- `god-phone-lobby`: lowest 2.32:1, 1 texts, first screen 2.32:1, 1 texts (contrast-b.json)
- `god-phone-add`: lowest 2.37:1, 1 texts, first screen 2.37:1, 1 texts (contrast-b.json)
- `god-phone-setup-refused`: lowest 2.32:1, 1 texts, first screen 2.32:1, 1 texts (contrast-b.json)
- `god-phone-setup-warning`: lowest 1.94:1, 1 texts, first screen 1.94:1, 1 texts (contrast-b.json)
- `god-phone-seats`: lowest 2.32:1, 1 texts, first screen 2.32:1, 1 texts (contrast-b.json)
- `god-phone-intro-end`: lowest 1.8:1, 24 texts, first screen 1.8:1, 24 texts (contrast-b.json)
- `god-phone-menu`: lowest 3.88:1, 1 texts, first screen 3.88:1, 1 texts (contrast-b.json)
- `god-phone-toast`: lowest 2.32:1, 1 texts, first screen 2.32:1, 1 texts (contrast-b.json)
- `god-phone-day-card`: lowest 2.32:1, 1 texts, first screen 2.32:1, 1 texts (contrast-b.json)
- `god-phone-day-eye`: lowest 2.82:1, 3 texts, first screen 2.82:1, 3 texts (contrast-b.json)
- `god-phone-end`: lowest 3.25:1, 9 texts, first screen 3.25:1, 12 texts (contrast-b.json)
- `god-phone-lobby-avatars`: lowest 2.32:1, 1 texts, first screen 2.32:1, 1 texts (contrast-b.json)
- `player-phone-join`: lowest 2.13:1, 5 texts, first screen 2.13:1, 6 texts (contrast-b.json)
- `player-phone-reference-roles`: lowest 3.55:1, 1 texts, first screen none, 0 texts (contrast-b.json)
- `player-phone-reference`: lowest 3.55:1, 1 texts, first screen none, 0 texts (contrast-b.json)
- `player-phone-night`: lowest 3.37:1, 1 texts, first screen 3.37:1, 1 texts (contrast-b.json)
- `god-phone-end-recap`: lowest 3.25:1, 21 texts, first screen 3.25:1, 18 texts (contrast-b.json)
- `god-phone-add-history`: lowest 2.37:1, 1 texts, first screen none, 0 texts (contrast-b.json)

Not in this round, for /tweak: phone text under 15 px (UI F4: seat labels, «وصله», seat numbers, «بیرون», role tag); a card back stamp for C and a mid-flip shot (F5); the midday star over the subtitle, the empty folder tab in C, the faint lamp in A, the dome silhouette through the B strip (F7); theme C's `--muted` token changed from `#7c7262` to `#5c5242` (themes/c/tokens.css) and needs the user's approval and a note in ux-spec (F6).



## Fix round 1 results
- typecheck and lint clean; vitest 46 files, 385 passed; shots 241 images; `scripts/checks/S18.sh` run in full: e2e part ok in both browsers (@S18 and earlier cases) and every other part ok after two fixes to the script itself (a stray brace that made one block silently print nothing, and a "no text measured" rule that wrongly hit the night shots, which show no text by design; the last version was re-run without the e2e lines, all ok).
- `npm run review` re-run because shot code changed: 4 min 44 s, `build/review` 136 MB.

## Fix round 2
- F-A: theme C is strictly clean now, no list. God's console loads only `themes/c/tokens.css` of theme C (not `c.css`), so the two God shots (`god-phone-end-recap-c`, `god-phone-add-history-c`) are fixed in `src/client/themes/c/tokens.css`: out rows of the end roster are not faded (dashed border, grey avatar), the disabled add button is not faded (dashed), the «بیرون» tag uses the ink colour (day only). No edit under `src/client/god/`; check 2 unchanged. Both shots removed from the list; the stale comment in `S18.sh` (check 5) is corrected.
- F-B: the check now compares numbers. Each listed shot records lowest ratio, count of low texts, and the same for the first screen alone (`first` in the json files, measured by `run.ts` before the page is scrolled); the check fails if any is worse.
- F-C: the list is read only to the next heading; theme-C, `-rm` and `day-eliminated` shots may not be listed (check fails if one is) and must be clean; only theme A and B shots may be listed.
- UI nit: B's out-avatar brightness raised from 0.75 to 0.9 (greyscale kept); contrast stays clean.
