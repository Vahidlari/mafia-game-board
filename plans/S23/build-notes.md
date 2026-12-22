# S23 build notes — God reveals the full recap after the end

Base `8633e6a`. Built against `plans/S23/plan.md` with decisions 1–8 as picked and the string «همه‌چی رو به همه نشون بده»
for `god.end.reveal`. Nothing committed; `scripts/verify.sh` was left to the coordinator.

## What was built
- **Rules and architecture.** `rules.md` R16, R19 and R34 carry the plan's text: changed bullets, new bullets, "Change
  from spec" sentences naming S23, and the seven examples. In `architecture.md`, the End row of the Events table now
  reads `GameEnded{winner}`, `RecapRevealed{}`.
- **Engine.**
  - `commands.ts`: `revealRecap: Empty`.
  - `events.ts`: `RecapRevealed: Record<string, never>`.
  - `types.ts`: `ended?: { winner; revealed?: true }`.
  - `decide.ts`: `revealRecap` is handled before the `gameOver` guard. A payload that is not an empty object gives
    `badCommand`; before the end the answer is `wrongPhase`; after a reveal it is `gameOver`; otherwise one
    `RecapRevealed`.
  - `evolve.ts`: `RecapRevealed` sets `ended.revealed`. With no `ended`, the state does not change.
  - `recap.ts` is unchanged.
- **Protocol.** `ENGINE_PAYLOADS.revealRecap = empty` (strict).
- **Views.**
  - `recap.ts` exports `fullRecap`; `godRecap` is now an alias for it.
  - `player.ts` and `public.ts`, inside the `game.ended` branch only:
    `game.ended.revealed ? fullRecap(ctx.recap) : roomRecap(ctx.recap)`.
  - `view.ended` is still `{ winner }`, so `revealed` never reaches a phone or the laptop.
- **Room.** The only change is the header comment. No logic changed: undo goes one command at a time, and the reveal
  writes no history.
- **Client.**
  - `god/End.tsx`: in `.god-actions`, above the toast, a `btn btn--primary` button
    (`data-action="reveal-recap"`, `t('god.end.reveal')`). It shows only while `god.view.recap` is set and the end
    is not revealed, and it sends `revealRecap`.
  - `god/undo.ts`: `revealRecap` is added to `HOLD_COMMANDS` and `RecapRevealed` to `HOLD_EVENTS`.
  - The event log labels the new event with the existing «یه کار دیگه», because the event is not in `LABELLED`.
  - `themes/recap/rows.ts`: the note follows the item's `void` mark for any audience. `recapRows` is now a `const`
    whose type keeps the `audience` parameter, so the call sites in `public/` (not owned) are unchanged and lint has
    no unused parameter.
  - `recap.css`: notes and roles on the phone and on God's console are at least 15 px; the header's seat and
    connection labels on the phone's recap are 15 px. In theme C the room note uses `--danger` on the laptop and
    `--accent-dim` in bold on the phone (see deviation 2). Both rules start with
    `:where(html:not([data-night]))[data-theme='c']`. Nothing animates.
  - `god/god.css`: on God's end screen, nothing is under 15 px (see deviation 3). Out rows are dashed and their avatars
    grey, not faded. The reveal button is full width and at least 48 px tall, with 20 px text.
- **Shots.**
  - `tests/shots/states/recap.ts`: `god-phone-end-reveal`, `god-phone-end-revealed` (God's console taps the real
    button), `player-phone-end-recap-revealed` and `public-tv-recap-revealed` (both after a real `revealRecap`
    through `ctx.god`), each in B, `-a` and `-c`.
  - `run.ts` writes `dom-s23.json`, `layout-s23.json` (every phone text under 15 px over the whole page) and
    `layout-recap-pages-revealed.json`. The revealed laptop states also go into `layout-recap.json`.
- **Check.** `scripts/checks/S23.sh` holds checks 1–11 of the plan. It reads the titles and the string from the plan
  and from `fa.json`, so it holds no Persian. Every node block runs with `2>&1` and ends with
  `|| fail "check crashed"`.

## Deviations, and why
1. **`tests/protocol/game-schemas.test.ts` (an earlier vitest file) changed one line.** It pins the number of engine
   commands: 38 became 39, because the plan adds a command. The plan missed this test. Without the change the file
   fails (`expected 39 to be 38`). The pin is just as strict as before, now on the new number. Check 6 says "no
   earlier e2e or vitest file has changed". `S23.sh` allows exactly this file, and only the diff `toBe(38)` to
   `toBe(39)`. Any other change to it, or to any other earlier test file, fails the check.
2. **The theme-C phone note is `--accent-dim` in bold, not `--danger`.** The plan asked for God's colour, `--danger`,
   measured at 4.5:1 or more. On the laptop it measured clean. On the phone, the rounds sit on `--surface` (#d6bd86),
   where #b3261e measured 3.57:1 (`player-phone-end-recap-revealed-c`). The phone therefore uses the dark pencil
   ink that the S17 recap already uses for roles, in bold to set the note apart from the role. It is now clean.
3. **The 15 px and 4.5:1 checks covered older text on the S23 pages, so I fixed that text too, inside owned files.**
   `layout-s23.json` measures the whole page. The first run listed 11–14 px text on God's end screen (topbar
   connection label, ribbon, seat numbers, avatar initials, «بیرون», role names, labels, the hint, the undo toast)
   and on the phone's recap header (seat label, connection label). The God end screen in themes A and B was also at
   2.52 and 3.25:1, from the 0.6 opacity on out rows. S18 had left these "open for /tweak".
   - **God's end screen (`god.css`).** The fixes are scoped to `.end`, `.page:has(> .end)` and
     `.end ~ .god-actions`, so other God screens are unchanged. Out rows are no longer faded; they are dashed with
     grey avatars, as in theme C since S18.
   - **The phone (`recap.css`).** Scoped to `.recap--phone > header`, so only the recap page changes.
   - The S17 God end-recap shots of A and B improve as a side effect.
   - No file outside the owned paths was edited.
4. **The reveal button uses the existing `btn btn--primary`.** The extra `god.css` rule only makes sure of the plan's
   minimum sizes on this button. It adds no new look.
5. **Test fix after the first green run (protocol test 15).** The test expected God's `undo.type` to be
   `'revealRecap'`. The view reports the first removed event's type (`undoPlan`), which is `'RecapRevealed'`. The
   assertion is the same; only the name is now right. This is recorded in `tests-red.txt`.

## Not red first, or red for a lesser reason
- **Test 9 (`[R16]`).** It checks behaviour that S17 already had and decision 3 keeps: cards are named before the
  reveal. Its red run failed in the shared helper that builds the revealed state (`revealRecap refused: gameOver`).
  Its own assertions would have passed before the code. That is expected for a "keep as is" test.
- **Test 17 (`[A3]`).** Before the code, the gateway refused the unknown type `badCommand`, so the payload-key part
  alone would have passed. The test also sends the empty payload and expects it to be accepted. That part was red
  (`revealRecap refused: badCommand`), which shows the refusals came from the keys.
- **E2e red.** The red run was in Chromium only, to save time on this Mac. All three themes failed: no
  `[data-action="reveal-recap"]` element.
- **Deliberate leak.** After the code, `player.ts` and `public.ts` were changed for one run to always send
  `fullRecap` after the end. All four secrecy tests failed: views 6 and 7, protocol 13 and 14. Both files were then
  restored. Details are in `tests-red.txt`.

## Results (real output)
- `npm run typecheck`, `npm run lint`: no output (clean).
- `npm test`: `Test Files 49 passed (49)`, `Tests 402 passed (402)`; JUnit in `reports/vitest.xml`.
- `SHOTS_DIR=plans/S23/shots npm run shots`: `shots: 253 images in plans/S23/shots`. That includes the 12 S23 states
  and 11 revealed laptop pages per theme. Every S23 entry has 0 low-contrast texts and 0 phone texts under 15 px.
  The revealed laptop pages: bottom 696, scrollHeight 720, no text under 20 px, 1–6 lines a column, no row past its
  column.
- Global checks, run one at a time with `S23`:
  - `ok: integrity (28 changed file(s) since 8633e6a)`
  - `ok: strings-static (290 files)`
  - `ok: strings-rendered (253 view renders)`
  - `ok: offline (290 source, 13 built files)`
  - `ok: rules-coverage (34 of 34 rules due)`
  - `ok: secrecy`
  - `screenshots` and `toolchain` were left to `verify.sh`.
- `bash scripts/checks/S23.sh`, run directly:
  - e2e `@S23`: `6 passed (25.4s)` (title 18 in three themes, Chromium and WebKit).
  - S17 cases and the earlier UX1 and secrecy cases: `46 passed (1.7m)`.
  - All eleven checks printed `ok`, then `ok: S23 checks` (exit 0).
- Persian scan (U+0600–U+06FF) over `S23.sh`, the shot files and every changed `src/` file except `fa.json`: nothing
  found.

## Fix round 1
- Verifier Low (rules.md R34, third bullet): "It never receives a dizzy player, ... or a night input" now begins "Until
  God reveals the recap after the end," so it agrees with the new R34 bullet. Only R34 changed; its Change from spec
  line still names S23. Checks rerun: rules-coverage and S23.sh check 5 (run alone), both ok.
