# S17 verifier

Written by the coordinator from the verifier agent's report (read-only; evidence from the diff from `6bbdb48`, the code, tests,
`plans/.gate-verify-S17.log`, `reports/*.xml`, `layout-recap.json`; nothing re-run). Round 1.

**Verifier:** PASS

- Owned paths: all 62 changed files are inside `plans/ACTIVE`; outside them only the new `scripts/checks/S17.sh`. No diff in `tests/helpers`
  (`leaks.ts` frozen and unchanged), `src/engine` except `recap.ts`, `src/protocol`, `src/client/shared`, content, assets, `tests/review`,
  `package.json`; no earlier e2e spec changed.
- The 32 tests match the plan's titles word for word; vitest 383, 0 failures; `e2e-s17-a.xml` 28 tests, 0 failures (Chromium and WebKit);
  18 earlier UX1 and SECRECY cases of S14–S16 pass. Seen red first: 20 of the 22 vitest tests and all 14 e2e cases failed before the code; tests
  12 and 13 are guards, shown failing on a deliberate leak (13,650 and 1,208 problems); e2e 31 and 32 fail at their positive control after the end.
- Engine tests 1–11 encode the rule examples with exact `toEqual` per round (R6, R8, R10, R11, R13, R19, R26 challenges before the first
  speaker, between turns and during a turn naming only the challenger, A1).
- Secrecy before the end: `recap` is set only inside `if (game.ended)` in `player.ts` and `public.ts` and only when `game?.ended` in `god.ts`;
  `room.ts` `currentRecap()` returns undefined until the end; tests 12 and 13 cover every event prefix of two games (over 2000 phone views);
  21 and 22 check real-server frames; 31 and 32 check the DOM in all three themes; history and counts go to God only (test 16).
- Secrecy after the end (R16, R19, decision 3): `roomRecap` drops `act:'dizziness'`, every `void` act and every Mayor call except an
  effective cancel; the Dizziness card has `choice:'none'`; a dizzy player produces no death line; test 14 checks night 7 of `endRecap`
  exactly; e2e 27 checks phones and every laptop page; God has the full recap.
- Build-note deviation (`save`, `sacrifice`, cause `power`): mapped in `rows.ts` to the Persian rows; no client code switches on the old
  values, so nothing shown changes and no rule is hidden.
- History (decision 7): written before the game file; refused `saveFailed` with nothing changed if it fails (test 20); removed (`dropHistory`)
  if the game file write fails; undoing `GameEnded` deletes the file and the in-memory entry; every field of decision 7 present (test 18); zod
  skips bad files; newest first; the view shows the last 50; counts cover all files.
- No check weakened: the 20 px change is only the laptop end roster tags (B `.b-end__roster .b-tag` 17 to 20 px, A `.a-end__roster .a-tag--over`
  18 to 20 px), no earlier assertion loosened; `run.ts` changes are additions only.
- Strings: the table has 55 rows, one of them the month row, so 54 + 12 = 66 keys; `fa.json` adds exactly those 66, text for text; no
  Persian in any changed source file or comment. Dates: `jalali.ts` has no `Intl` and matches Node's Persian calendar for all 5844 days
  from 2020 to 2035; 2026-12-21 is ۳۰ آذر ۱۴۰۵; T0 is ۲۵ دی ۱۴۰۵.
- Recap content is a faithful fold: nights and days in order, acts in script order without fake wakes, the Detective's confirmed answer, deaths
  and saves from the death lines, the accusation outcome including the Red Carpet player, stays, tie, lottery, no elimination and out with its
  cause, cards with their targets, Beautiful Mind only right or wrong.
- Layout: all 12 entries in `layout-recap.json` are 1280×720, bottom at most 720, scrollHeight 720, nothing under 20 px, at most 6 lines a
  column, the hint covers nothing.

Leak and rule risks (none breaks the plan as approved):
1. Inference by absence: night n+1 lacks the dizzy role's usual act (endRecap night 7 has no Detective question), so readers could guess the
   Dizziness pick. Decision 3 accepted dropping the acts; the user should know the channel exists.
2. Card names: the room recap names every drawn card even if God never published it during play (R16). Decision 2 covers this; R34 still has
   no end clause (plan Reported 1).
3. Sleepwalker nights: Dr. Lecter's save and the Joker's mark on a sacrifice night appear as normal acts with no "no effect" note, even for
   God; `void` marks only dizzy acts as planned (fidelity gap, not a leak).
4. Untested: removing the history file after a failed game-file write, and skipping unreadable history files.
5. Test 20's `srv.lines.some(l => l.length > 0)` passes on any line; the refusal and not-ended assertions carry the test.

---

# Round 2 (after fix round 1)

Written by the coordinator from the verifier agent's report (read-only; only the fix-round changes; nothing re-run).

**Verifier:** PASS (round 2)

- New protocol tests (`tests/protocol/history.test.ts`): "history file removed" (l.178) makes `games/` read-only so `saveGame` fails while `writeHistory`
  still writes; asserts the ack refused `saveFailed`, the history folder holds no files, `ended` unset, no `GameEnded` in the game file, no frame with
  a recap, and that the end writes one file once the folder is writable again; seen red with the removal taken out (`tests-red.txt` section 5).
  "unreadable files" (l.207): bad JSON, a wrong shape and format 2 beside a good file; God's history is exactly the good one, the raw file unchanged,
  all 4 files on disk; seen red without the zod check. Test 20 now asserts exactly one more line equal to `content/terminal.json` `saveFailed`; its
  refusal, `ended`, game-file and no-recap assertions are unchanged. `vitest.xml`: 385 tests, 0 failures, 0 skipped.
- `S17.sh` check 2 adds the two titles; check 6 adds `god-phone-add-history` for B, A and C; check 8 adds a count check; nothing removed or loosened;
  no e2e, views or engine test changed in this round; every changed file is inside `plans/ACTIVE` except `scripts/checks/S17.sh`.
  `layout-recap.json`: 12 entries, all 1280×720, bottom at most 720, scrollHeight 720, `small` empty, at most 6 lines a column, hints cover nothing.
- `fa.json` unchanged by the fix round; Persian in changed non-fa files only in the planned e2e titles and expected values.
- Secrecy: `history` and `gamesByProfile` go to God only; `roomRecap`, `player.ts` and `public.ts` unchanged this round; the recap is still set
  only inside `if (game.ended)`, with no Dizziness act, no void act and no void Mayor call after the end.
- Theme A end scene: the «بیرون» change is scoped to `.a-end__roster .a-tag--over`; no earlier assertion changed; the sticky «برگرد» sits after
  the last item, so at full scroll it covers nothing.

Risks (none breaks the plan):
- A. Layout gap: `measureRecap` and e2e 25 measure only the lowest box (at most 720); a column whose rows run past its frame by about 24 to 64 px over the
  footer would pass. The "worst 0.0 px over 25 pages × 3 themes" claim comes from a scratch script with no saved output. A per-column check (each
  item's bottom at most its `[data-recap-col]` bottom) would close this.
- B. Test 20's exact-line clause was never seen red (removing the line would plainly break it).
- C. Check 8's add-history clause accepts any text with «بازی» and a Persian digit; the real texts show «۳ بازی», «۲ بازی» and «۱ بازی».

---

# Round 3 (after fix round 2)

Written by the coordinator from the verifier agent's report (read-only; nothing re-run).

**Verifier:** FAIL (round 3; one contrast regression from fix round 2 that nothing measures; everything else holds)

- Risk A closed: `measureRecap` records, for each `[data-recap-col]`, the lowest bottom of all its visible descendants, the column's own bottom and
  the footer's top; `layout-recap-pages.json` holds 75 entries (11 pages of endRecap and 14 of endLong per theme); worst case: rows end 89.6 px above
  their column and columns end 12 px above the footer; check 7 only gained the `cols`/`footTop` block, check 7b enforces the same on every page plus
  the page counts; e2e 25 fails on any `spill`. (Never seen failing; correct by reading.)
- Risk B: `tests-red.txt` section 6 shows "expected +0 to be 1" at `history.test.ts:170` with the terminal line removed. Risk C: check 8 requires the
  exact `god.history.games` text with Persian digits in `god-phone-add-history`, `-a` and `-c`.
- Contrast measure honest for the 8 shots (walks `backgroundColor` up the tree, blends translucent layers, applies ancestor opacity, skips only text
  covered at its centre or outside the viewport; 358 texts, `low: []`). Limits: gradients, `::before`/`::after` layers and `pointer-events:none`
  overlays are not seen; skipped texts are not logged.
- **Regression (FAIL):** `[data-theme='c'] .conn` (`god.css:1743`, `c.css:2997`) and `[data-theme='c'] .sheet__label` also apply on God's console at night,
  where `html[data-night]` (`god.css:16`) redefines `--accent-dim` as `color-mix(night-ink 30%, night-bg)` = #38352d: God's topbar «وصله» label (always
  shown, `Console.tsx:88`) drops to 1.52:1 on #14130f (was 3.93:1 with `--muted`); the `ShowRole` sheet label opened from the menu drops to 1.41:1 on the
  night card (was 3.65:1). No theme-C God night shot exists and check 7c covers only S17 shots. Players and the laptop are unaffected. Fix: limit both
  rules to `html:not([data-night])`, or keep `--muted` at night; and add a theme-C God night shot (and ShowRole sheet) to the contrast measure.
- Winners' line: moved into `.recap-finale` on the last page, still after the columns in the DOM; e2e 23 asserts the last `[data-recap-item]` contains
  `end.citizens`; phone and God recaps unchanged. Low risk: nothing measures the finale's box (C's tilted stamp reaches y≈672 past the footer top 671,
  no text covered).
- Hygiene: `fa.json` base keys unchanged, new keys match the plan; no Persian outside fa.json; no skip/only; no test or check loosened; `S16.sh`
  unchanged; the only changed file outside the owned paths is `scripts/checks/S17.sh`; `vitest.xml` 385 tests, 0 failures; secrecy unchanged; no new leak
  paths. The Dizziness-by-absence inference remains the user's decision (plan decision 3).

---

# Round 4 (after fix round 3, by a fresh agent on the stronger setting)

Written by the coordinator from the verifier agent's report (read-only; nothing re-run; gate log ends in `PASS: S17`).

**Verifier:** PASS (round 4)

- Regression fixed: the only theme-C text rules using `--accent-dim` are the six `:where(html:not([data-night]))[data-theme='c']` selectors in `god.css`
  (`.conn`, `.sheet__label`, `.profile__games`, `.history__role`, `.history__count`, `.history__theme`), the same `.conn` selector in `c.css`,
  `[data-layout='c'] .avatar` (no God file uses `data-layout`) and the recap rules in `recap.css`. Specificity unchanged (`:where()` counts 0); they still
  match in the daytime (`Shell.tsx:41` and `Console.tsx:63` set `data-theme` and `data-night` on the same element); the God recap is never on a night surface
  (`Console.tsx:57-58` turn night and midday off when `game.ended`); history is on the Create screen, outside the console.
- New night values (`html[data-night][data-theme='c'] { --muted: var(--night-ink) }` and its `.avatar { color: var(--night-bg) }`, `god.css:28-36`) apply
  only to theme C at night; only God's console sets `data-night`; inside the owned paths; `git diff 6bbdb48 -- scripts/` is empty so `S16.sh` is unchanged;
  no earlier theme-C state shows God, so no S16 shot expectation changes.
- Contrast measure honest: reads `color(srgb …)`, reports any other format as an "unreadable" low entry instead of skipping, composites through every ancestor's
  background and opacity, skips only text covered at its centre or outside the viewport; the 8 earlier entries still `low: []` (358 texts);
  `god-phone-night-c` (43 texts) and `god-phone-night-show-c` (38) `low: []`; check 7c's list grew from 8 to 10 names, check 6 requires both PNGs.
- Winners' line: post-transform `getBoundingClientRect` of `[data-recap-item="winner"]`; check 7 requires it on every `public-tv-recap-last*` shot, 7b on
  each last page and on no earlier page (0 of 75); top at least the lowest column bottom + 8, bottom at most the footer top (A 567.8–659 against 555.8 and
  671; B 558.2–659 against 546.2; C 550.8–658.1 against 537.8); the C stamp passes through `[data-layout='c'].recap--tv .recap-finale { margin-block: 16px }`.
- Red run genuine (`tests-red.txt` section 7): checks 7, 7b and 7c fail with the old CSS (stamp at 566.8 < 569.8 + 8 and 674.1 > 671; «وصله» 1.52:1, sheet
  label 1.41:1, `color(srgb 0.2208 0.2075 0.1753)` = #38352d; the 3.93, 3.65 and 2.01 texts); the fix was restored.
- Hygiene: files changed after round 3 are only `god.css`, `c.css`, `recap.css`, `tests/shots/run.ts`, `tests/shots/states/recap.ts`, `scripts/checks/S17.sh` and
  the plan notes; `fa.json` last written before round 3; no Persian in any file touched this round; vitest 385, e2e 28 and 18, 0 failures; no views, room
  or engine file changed, so secrecy is unchanged.

Limits that remain: the contrast measure ignores gradients, `::before`/`::after` layers and `pointer-events:none` overlays and does not log skipped texts; the
manila night avatar tile predates this round; the Dizziness inference by absence is still the user's decision (plan decision 3); UI round 3 findings 2 to 4
and the two round-4 Lows are for `/tweak`.
