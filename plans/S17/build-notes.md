# S17 build notes — Recap and session history

Base `6bbdb48`. Built against `plans/S17/plan.md`, decisions 1–10 as picked. Nothing committed.

## What was built
- **Engine** `src/engine/recap.ts`: `recap(events)`, pure. It folds the log with `evolve`, reads each night in the
  state just before its `NightConfirmed` (`validInputAt`, `stepStatus`, `holderOf`, the confirmed lines) and lists acts in
  script order, then the death lines. Days list challenges, vote outcomes (no counts), Mayor calls, eliminations and
  cards with their choices. `index.ts` is unchanged.
- **Views** `src/views/recap.ts` (`godRecap`, `roomRecap`, field by field). `types.ts` has the view copies of the recap
  types (theme, player and public code may not import the engine), `recap?` on all three views, `GodView.history?`,
  `profiles[].games?`, and `ViewCtx.recap?/history?/gamesByProfile?`. `player.ts` and `public.ts` set `recap` only inside
  `if (game.ended) {…}`. `god.ts` sets it only when ended, and `history` only when no game is open (the last 50).
- **Store** `src/server/store/history.ts`: `writeHistory` (atomic), `removeHistory`, `loadHistory` (zod, unreadable
  files skipped, newest first), `localDate`.
- **Room** `src/server/game/room.ts` (decision 1). A decision with `GameEnded` writes the history file first. If that
  fails, the command is refused `saveFailed` and nothing changes. If the game file then fails, the history file is
  removed. An undo that drops `GameEnded` deletes the file. History loads at start. `viewCtx` passes the memoized
  recap (only once the game has ended), the history and the per-profile counts (God only).
- **Client**
  - Shared code in `themes/recap/`: `rows.ts`, `pages.ts` (6 lines per column, «(ادامه)» columns, 2 columns per page),
    `Line.tsx`, `Screens.tsx` and `recap.css`.
  - Each theme adds `player/Recap.tsx` and `public/Recap.tsx`, plus the hint on the laptop End and the button on the
    phone End.
  - `public/useRecapPages.ts` handles keys and clicks: closed until a key or click; ArrowLeft, Space, Enter or a click
    go to the next page; ArrowRight goes back; the last page returns to the end scene. It resets when the recap goes.
  - `player/useRecap.ts`.
  - God: the recap section on `End.tsx` (with the «گیج بود؛ اثری نداشت» and «ولی اثری نداشت» notes), `History.tsx` on
    `Create.tsx`, the «n بازی» count in `AddSheet.tsx`, and `jalali.ts`.
- **fa.json**: the 54 table rows and the 12 month names, copied from the plan by a script that read the table (no
  retyping). `recap.sep` is «،» plus a space, as the table says.
- **Fixtures**: `endRecap`, `endLong`, `history/h1..h3` (built by `build.ts`, `buildS17FixtureGames`,
  `buildHistoryFixtures`).
- **Shots**: `tests/shots/states/recap.ts` (B, `-a`, `-c`). `ctx.seedHistory()`. `run.ts` writes `layout-recap.json`
  with `{name, viewport, bottom, scrollHeight, small, lines, hint}`. `hint` holds the hint's box and the glyphs it
  covers.
- **Check** `scripts/checks/S17.sh`, checks 1–9 of the plan. It reads the planned titles and the strings table from the
  plan, so it holds no Persian text.

## Deviations, and why
1. **`saved.how` values and the Mayor's `out` cause are not role ids.** The plan wrote `how: doctor|…|sleepwalker` and
   `cause: mayor`. `tests/helpers/leaks.ts` (frozen) flags any role id outside `ownRole`/`publicRole`, so test 1
   (`roleIdsIn(r)` empty) failed on them. The plan's own premise is that items carry no role id. The values are
   therefore `save | lecter | shield | sacrifice | god`, and `cause: 'power'` for the Mayor's elimination (the event's
   `mayor` cause is renamed in the recap only). The meaning and the strings are unchanged: `recap.saved.doctor`,
   `recap.saved.sleepwalker` and `recap.out.mayor` are used for them.
2. **Theme B's and theme A's laptop end scenes**: the B winner tag (0.85em = 17 px) and the A out badge (18 px) are now
   20 px on the end roster. Check 7 needs `small` empty on the three `end` entries.
3. **Theme B's hint sits in the top corner**, across from the connection dot, because B's end roster reaches the bottom
   edge. In A and C it sits at the bottom. `layout-recap.json` shows that it covers no text in any of the three.
4. **Check 8, «روز» on the last page**: the last page of `endRecap` holds only night 9 and the winners (an odd number of
   columns). So the check asks every recap shot for «شب» and a role name, every recap shot except `recap-last` for
   «روز», and `recap-last` for the winners line.
5. **Test fixes made while writing the tests (before any code)**: test 2's night-3 doctor target, test 5's order, and
   test 8's skip at 4500. The engine fixture builder hit `tileDisabled` at N9 (the doctor's self-save was used up), so
   the doctor targets p6. The tests were not weakened: each fix makes the expected value match the fixture as played.

## Results (real output)
See the sections below; the red runs are in `plans/S17/tests-red.txt`.

### Typecheck, lint, vitest
- `npm run typecheck` and `npm run lint`: no output (clean), run again after the last change.
- `npm test`: `Test Files 46 passed (46)`, `Tests 383 passed (383)`; JUnit in `reports/vitest.xml`.

### Shots
- `SHOTS_DIR=plans/S17/shots npm run shots`: `shots: 203 images in plans/S17/shots`. The 18 S17 states (B, `-a` and `-c`)
  are among them, and `layout-recap.json` holds 12 entries: `recap`, `recap-last`, `recap-long` and `end` in each theme.
  Every entry has bottom ≤ 720, scrollHeight 720, no text under 20 px, and at most 6 lines per column. The end hint
  covers nothing.
- Global checks run one by one, with `S17`: `ok: strings-static (288 files)`, `ok: strings-rendered (203 view renders)`,
  `ok: secrecy`, `ok: integrity (62 changed file(s) since 6bbdb48)`, `ok: screenshots (203 in plans/S17/shots)`,
  `ok: offline (288 source, 13 built files)`.

### scripts/checks/S17.sh (run directly; `scripts/verify.sh` was left to the coordinator)
- e2e `@S17` in Chromium and WebKit: `28 passed (1.0m)`. Earlier `[UX1]` and `[SECRECY:*]` cases of S14–S16:
  `18 passed (47.5s)`.
- All nine checks printed `ok`, then `ok: S17 checks` (exit 0).

### Persian outside fa.json
A perl scan for U+0600–U+06FF over every added or changed non-test source file (engine, views, store, room, client,
CSS, shots, fixtures builder, S17.sh) finds nothing. The only Persian in tests is in the e2e titles and expected values,
which the plan fixes word for word.

## Arms
None (plan: "Arms: —").

## Fix round 1 (UI review FAIL, findings 1–9; verifier risks 4 and 5)
- **1** `.history__head` (the button inside each history card) has `min-block-size: 48px` and centred items.
- **2** Theme C: role tags, the note line (night 0 and the others) and C's end hint use `--accent-dim` #4b443a, which
  is about 5.3:1 on the manila card and 6.6:1 on paper (it was `--muted`).
- **3** New shot state `god-phone-add-history` (B, `-a`, `-c`): the three history fixtures are seeded, and
  `ctx.seedHistory()` now also saves their players as profiles. The sheet shows «۳ بازی». `.profile__games` is 15 px.
  Check 6 requires the three shots; check 8 requires a games count in each.
- **4** The phone recap's back button is sticky at the bottom (52 px, solid, shadowed) and stays within thumb reach.
- **5** Laptop recap: rows 28 px, role tags and notes 24 px, round headers 32 px. The columns fill the page height
  (grid row `minmax(0, 1fr)`). Every page of `endRecap` (11) and `endLong` (14) in all three themes was measured by a
  scratch script: no content below its column (worst 0.0 px). `layout-recap.json` is still bottom 696 and
  scrollHeight 720, with nothing under 20 px and at most 6 lines a column.
- **6** The finale «شهروندان بردن!»: a 56 px centred headline, pushed to the column's foot. A amber with a glow, B gold
  in the display face (64 px), C a red rotated stamp. It is still the last `[data-recap-item]`.
- **7** B: arch-topped panels (elliptical top corners, centred header) on the laptop and the phone. C: each round is a
  manila folder whose header is the tab. No new text.
- **8** Theme A's end scene: the «بیرون» badge sits on the circle's lower edge, so the initial shows. The roster still
  fits (bottom 720, hint covers nothing).
- **9** History roster: avatars 32 px with 16 px initials, seat numbers 15 px, and no opacity on players who were out.
- **10** Not changed (decision 3 is the user's call).
- **Verifier 4** Two new protocol tests. (a) The games folder is made read-only, so the history write succeeds and the
  game-file write fails: endGame is refused `saveFailed`, the history file is gone, the game has not ended and no
  recap goes out; once the folder is writable again, the end writes one file. (b) Unreadable history files (bad JSON, a
  wrong shape, format 2) are skipped and left on disk, and God lists only the readable one. Both were seen failing on
  deliberate faults (`tests-red.txt` section 5); check 2 now requires them.
- **Verifier 5** Test 20 now asserts that the terminal printed exactly the `saveFailed` line from
  `content/terminal.json` once more than before the attempt. The refusal and not-ended assertions are unchanged.
- fa.json is unchanged in this round. A Persian scan of every file touched in this round finds nothing.

### Results after the fix round (real output)
- `npm run typecheck` and `npm run lint`: clean. `npm test`: `Test Files 46 passed (46)`, `Tests 385 passed (385)`.
- `SHOTS_DIR=plans/S17/shots npm run shots`: `shots: 206 images`.
- `scripts/checks/S17.sh`: all nine checks ok, then `ok: S17 checks`. e2e `@S17` in Chromium and WebKit:
  `28 passed (1.0m)`. Earlier UX1 and secrecy cases of S14–S16: `18 passed (47.1s)`.

## Fix round 2 (UI review round 2, findings 1–4; verifier round 2, risks A–C)
- **UI 1, theme C contrast.** In theme C these use `--accent-dim` #4b443a: `.profile__games`, `.history__role`,
  `.history__count`, `.history__theme`, `.sheet__label`, the God page's `.conn` label, the laptop recap footer, and God's
  recap role tags and notes. God's "no effect" notes use `--danger`. Measuring every visible text found two more C
  texts below 4.5:1 in the S17 shots: the avatar initials (#6b604d on the photo grey, 3.57:1, now `--accent-dim`,
  about 5.6:1, a theme-C-wide change in `c.css`) and the phone/laptop «وصله» label (now `--accent-dim`).
  - The measure is new in `tests/shots/run.ts`. Each S17 theme-C shot, plus `public-tv-end-c`, writes
    `plans/S17/shots/contrast-c.json`. Each visible text is taken against the opaque background behind it (translucent
    layers blended, opacity applied). Text covered by a sheet is skipped (the topmost element at the text's centre
    must be its own).
  - All 8 entries have `low: []`; new check 7c requires that.
- **UI 2.** B's note line has no dot, so the night-0 note no longer wraps under it.
- **UI 3.** C's folder tab: line-height 44 px, offset −44 px, column margin 44 px. «روز ۱ (ادامه)» clears the border.
- **UI 4.** The winners' line now sits under both columns of the last page, centred above the footer (`.recap-finale`).
  `useRecapPages` takes it out of the paginated rows, so it no longer uses a column slot. It is still the last
  `[data-recap-item]`. The round-1 note saying it sat "at the column's foot" was wrong (`margin-block-start: auto` had
  no effect); it is now really at the foot of the page.
- **Risk A.**
  - `measureRecap` records each column's bottom, its rows' lowest bottom, and the footer's top.
  - Check 7 fails when a row passes its column or a column reaches the footer.
  - The shots runner now walks every page of `endRecap` and `endLong` in all three themes, 75 pages, into
    `plans/S17/shots/layout-recap-pages.json`. New check 7b holds each page to the same rules plus the page counts.
  - e2e test 25's `recapLayout` now also returns `spill`, and the test fails on any spill.
- **Risk B.** Test 20's exact-line clause was seen failing with the terminal line removed from the history-write
  failure (`tests-red.txt` section 6: "expected +0 to be 1"); the code was restored.
- **Risk C.** Check 8 computes each profile's count from the three history fixtures (1, 2 and 3). For each count it
  requires the exact «n بازی» text (`god.history.games` with Persian digits) in `god-phone-add-history`, `-a` and `-c`.
- fa.json unchanged; no Persian in any file touched this round (perl scan).

### Results after fix round 2 (real output)
- `npm run typecheck`, `npm run lint`: clean. `npm test`: `Test Files 46 passed (46)`, `Tests 385 passed (385)`.
- `SHOTS_DIR=plans/S17/shots npm run shots`: `shots: 206 images`, plus the 75 measured recap pages.
- `scripts/checks/S17.sh`: every check ok (7, 7b, 7c included), then `ok: S17 checks`.
  - e2e `@S17` in Chromium and WebKit: `28 passed (1.0m)`.
  - Earlier UX1 and secrecy cases of S14–S16: `18 passed (47.1s)`.
- Global checks run one by one: strings-static, strings-rendered (206), secrecy, integrity and offline, all ok.

## Fix round 3 (verifier round 3 regression; UI review round 3, finding 1)
- **Night regression.** God's console sets `html[data-night]`, which redefines `--accent-dim` as a dim border tone.
  - The theme-C colour rules from fix round 2 now start with `:where(html:not([data-night]))[data-theme='c']`:
    `.conn`, `.sheet__label`, `.profile__games`, `.history__role`, `.history__count`, `.history__theme` in
    `god.css`, and `.conn` in `c.css`.
  - `:where()` keeps the old weight, so the laptop's own `.c-tv .topbar .conn` still wins.
  - Every other fix-round-2 theme-C colour rule was checked.
    - The recap rules in `recap.css` only show on ended games. God's console turns night off once a game has ended.
    - `[data-layout='c'] .avatar` (`c.css`) is on player and laptop screens only. Neither sets `data-night`.
- **The new night measure found more.** Before S17, theme C's God night texts were already under 4.5:1. The muted ink
  #7c7262 measured 3.93:1 on the page and 3.65:1 on a card: «وصله», the ribbon's step and side counts, seat numbers,
  the sheet label, «بی‌گوشی». The night avatar initials measured 2.01:1 (night ink on the manila tile, at 60 % opacity).
  These are fixed only for theme C at night, at the top of `god.css`:
  - `--muted: var(--night-ink)`: 5.0:1 on the page and 4.7:1 on a card. The UX spec says God's night screens use
    `night-bg` and `night-ink`. A's muted and night ink are already nearly equal.
  - `.avatar { color: var(--night-bg) }`: 5.3:1 through the 60 % opacity. The manila tile itself is unchanged
    (pre-existing; outside this fix).
- **Measure gap.**
  - New states `god-phone-night-c` (night step, night on) and `god-phone-night-show-c` (the menu's show-one-role
    sheet) in `tests/shots/states/recap.ts` (`godNightStatesC`).
  - Both are added to the run list and to the contrast measure in `tests/shots/run.ts`.
  - Check 7c lists both. Check 6 requires both PNGs.
  - `measureContrast` was also wrong in two ways, now fixed. Both fixes make it stricter:
    - It read only `rgb()`. `color-mix()` computes to `color(srgb …)`, so such a text counted as black and such a
      background as transparent. It now reads `color(srgb …)`. Any other format is listed as unreadable, never skipped.
    - It applied ancestor opacity to the text only. It now composites the text and the background beside it through
      every ancestor's background and opacity, as the browser draws an opacity group.
  - The 8 earlier entries still have `low: []`.
- **Winners' line (UI round 3 finding 1).**
  - `measureRecap` records `winner`, the on-screen box of `[data-recap-item="winner"]`. `getBoundingClientRect`
    includes the tilt.
  - Check 7 requires the line on each `public-tv-recap-last*` shot. Check 7b requires it on each last page and on no
    earlier page.
  - Both checks require its top at or below the lowest column bottom + 8 px, and its bottom at or above the footer top.
  - Theme C gets `margin-block: 16px` on `.recap--tv .recap-finale`, which keeps the −5° stamp. C's last page now:
    columns end 537.8, line 550.8 to 658.1, footer 671. Before: 566.8 to 674.1 against 569.8 and 671.
    The last pages still have about 108 px spare under their rows.
- **Red** (`tests-red.txt` section 7): the round-2 CSS was restored for one filtered run. Checks 7, 7b and 7c fail on it:
  - the C stamp: 566.8 < 569.8 + 8, and 674.1 > 671;
  - «وصله» at 1.52:1 and the sheet label at 1.41:1 (the verifier's figures), plus the earlier 3.93, 3.65 and 2.01 texts.
  The fix was then put back.
- Not taken: UI round 3 findings 2 to 4 (for `/tweak`). Decision 3 unchanged. fa.json unchanged. No Persian in any
  file touched this round, comments included (perl scan). Two apostrophes in new check comments broke the shell
  quoting; they were reworded before the run.

### Results after fix round 3 (real output)
- `npm run typecheck`, `npm run lint`: clean. `npm test`: `Test Files 46 passed (46)`, `Tests 385 passed (385)`.
- `SHOTS_DIR=plans/S17/shots npm run shots`: `shots: 208 images`, plus the 75 recap pages (11 and 14 per theme).
  `contrast-c.json`: 10 entries, all `low: []`. The night entries measure 43 and 38 texts.
- `scripts/checks/S17.sh`: every check ok (6, 7, 7b, 7c included), then `ok: S17 checks`.
  - e2e `@S17` in Chromium and WebKit: `28 passed (1.1m)`.
  - Earlier UX1 and secrecy cases of S14–S16: `18 passed (47.3s)`.
- `scripts/verify.sh S17` was not run here (the coordinator runs it).
