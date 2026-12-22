# S26 plan: confirm the night shot

## Summary
**What you get.** On the mafia step a tap on a name only selects. The big button then says «تأیید شلیک به سارا», or
«تأیید: بدون شلیک» after a tap on "no shot". If the mafia change their mind, God taps another name and the button changes with
it. The night moves on only when God presses that button, in fast mode too. With nothing selected the button is
«بعدی», as today. All other steps stay as they are, and so do the phones and the shared screen.
**What you do.** Approve decisions 1 to 5 (one yes covers all) and read the three Persian strings below.
**What is risky.** Little: one button, one condition and three strings, on God's console only. Two earlier tests expect fast mode
to leave the mafia step by itself. UX16 now says the opposite, so their bodies must change (decision 4).

**Decisions (my pick in bold).**
1. Button words. **«تأیید شلیک به {name}» and «تأیید: بدون شلیک»**, in line with «تأیید شب» and «تأیید نتیجه» elsewhere on the
   console. Alternative: «به {name} شلیک کن», which sounds like an order to God.
2. Long names. **The button keeps its height (62 px) and its text size (20 px); a long name goes whole onto a second
   line.** Without this the button grew to 70 px for long names and moved under the thumb. Alternative: smaller text for everyone.
3. The fast-mode hint in the settings («شب‌ها بعد از انتخاب، خودش می‌ره گام بعد.») is no longer true for the shot. **Add
   «شلیک مافیا رو خودت تأیید می‌کنی» to it.** Alternative: leave the hint as it is.
4. The two earlier fast-mode tests. **Keep their titles and every `expect` line; the mafia part now waits for the button,
   and the "moves on by itself after 1.2 s" part is measured on Dr. Lecter's step.** There is no alternative that keeps UX16.
5. An earlier test fails now and then without any change of ours (see "Reported", 2). **Add one waiting line to it in this
   step**, because this step's check runs it. Alternative: a separate `/tweak` first.

## Prerequisites and traced facts (checked 2026-12-22, HEAD `4f979e4`)
- S25 has `PASS` and `**Verifier:** PASS` in `plans/S25/verification.md`. No `plans/ACTIVE`, clean tree. Chromium-1259 and
  WebKit-2405 are installed, 11 GiB is free, all eight global checks are armed.
- `src/client/god/night/Step.tsx` draws every night step. A tap sends `setNightInput`; the button (`data-action="next"`)
  sends `advanceStep` and always reads `god.next`. A second tap already replaces the first.
- `fast.ts` exists twice: `god/night/fast.ts` (`useFastAdvance`, 1.2 s) and `god/fast.ts` (the switch). The condition to
  change is the third argument of `useFastAdvance` in `Step.tsx`. Neither `fast.ts` changes.
- `validInputAt(game, i)` is the choice the engine will use: `undefined` means nothing chosen, `target: null` means no
  shot. The label reads it, so it survives a reload and follows undo.
- The introduction night with the "intro" start is `Intro.tsx`; the `introMafia` step is another step kind. Neither is touched.
- `Text` in `shared/i18n.ts` puts a `<Name>` (isolated `bdi`) inside a sentence. Nothing in `shared/` changes.
- The review recording and all test helpers find the button by `data-action="next"`, so that attribute stays.
- **Trial in a scratch copy** (nothing in the repo was touched):
  - Button at 390 px in themes A, B and C, both browsers, with 12-character names (Persian, `WWWWWWWWWWWW`,
    «سسسسسسسسسسسس»): 271 px wide, always 62 px high with decision 2, text inside, no sideways scroll.
  - 260 earlier e2e runs (tags @S9, @S11, @S13, @S17, @S18, @S22 to @S25): 255 passed. The 5 failures are the two tests
    of decision 4 in both browsers and the one of decision 5 in WebKit.
  - With the edits of decisions 4 and 5 those passed: the two fast-mode tests in both browsers, the start-seat test 12 of 12 in WebKit.
    Typecheck was clean.

**Owned paths:** `src/client/god/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`

No gate changes, no new npm dependency, no engine, protocol, view or server change.

## Files and interfaces
- **`src/client/god/night/Step.tsx`**
  - `useFastAdvance(…)`: the condition also requires `step.kind !== 'mafia'`; the comment above it says why (UX16).
  - The button's text, only when `step.kind === 'mafia'`: `input` with a target gives `god.night.confirmShot` with the name in
    `<Name>`; `input` without a target gives `god.night.confirmNoShot`; no `input` gives `god.next`. Any other step gives
    `god.next`. Same `data-action`, same `advanceStep`.
  - The label follows the tap on every mafia step, void nights included (Final Shot night, Sleepwalker's sacrifice): the
    existing banner or note already tells God the shot does not count, and R13 has God record the choice.
- **`src/client/god/god.css`**: `.shot-label` with line height 1.25, its `bdi` on one line (`white-space: nowrap`).
- **`src/client/fa.json`**: the three strings below.
- **`tests/e2e/confirm-shot.spec.ts`** (new), `tests/e2e/s26-helpers.ts` if needed (a game with given names).
- **`tests/shots/states/confirmShot.ts`** (new) and `run.ts`: God, phone, on the mafia step of a game whose players all
  have 12-character names (built by commands, not a fixture; `tests/fixtures/` is not owned). States: `night-shot` in B,
  `-a` and `-c` (a player selected), `night-no-shot` in B. `layout-s26.json` records for each: viewport, button box,
  label text, box and size, name on one line, sideways scroll, and the label's contrast measured as in `run.ts` today.

## Tests first (e2e, Chromium and WebKit, seen failing before the code except 6, which guards what must not move)
The step lists no `R#`, so there are no `[R]` titles.

1. `[UX16] fast mode on: the mafia step stays after each tap until God presses the button, and the last player tapped is the one shot @S26`
2. `[UX16] fast mode off: the mafia step stays after each tap until God presses the button, and the last player tapped is the one shot @S26`
3. `[UX16] the button says next with nothing selected, names the tapped player, follows another tap, no shot, an undo and a reload @S26`
4. `[UX16] undo after confirming returns to the mafia step with the same player on the button, and fast mode does not move it on @S26`
5. `[UX16] with 12-character names in themes A, B and C the button keeps its size and place, holds the whole label and nothing scrolls sideways at 390 px @S26`
6. `[UX16] other steps keep the plain next button after a tap, and fast mode still moves on the Final Shot drawer's step and Dr. Lecter's @S26`
7. `[UX16] on a Final Shot night the mafia button says next until God taps no shot; on a Sleepwalker night it names the tapped player @S26`

Tests 1 and 2 wait 2 s after each of two taps (longer than the 1.2 s of fast mode), check the step is still 0, press the
button, then read the stored choice from God's view and see the death of the last player tapped on the resolution screen.

**Secrecy.** No new `[SECRECY:…]` case: no client receives anything new. The selection was already in God's view only, and
`src/views/`, `src/protocol/` and `src/server/` stay equal to the base. The global `secrecy` check still runs.

**Edited earlier tests** (titles and every `expect` line kept):
- `god-night.spec.ts`, `[F2] fast mode advances 1.2 s after a tap on a real step; …`: after the mafia tap it waits 2 s, is
  still on the mafia step, presses the button; the 1.2 s are then measured on Dr. Lecter's step, after the undo part.
- `god-day.spec.ts`, `[F2] fast mode switched on from the menu …`: after the mafia tap the cursor stays 0 for 2 s; the button
  makes it 1; a tap on Dr. Lecter's step makes it 2 by itself.
- `god-morning.spec.ts`, `[R26] a player who is out cannot be picked …`: one added line that waits for the first morning
  row before the rows are counted.

## New and changed Persian strings
| Key | Persian text | Where shown |
|---|---|---|
| `god.night.confirmShot` | تأیید شلیک به {name} | God, mafia step: main button when a player is selected |
| `god.night.confirmNoShot` | تأیید: بدون شلیک | God, mafia step: main button when "no shot" is selected |
| `god.setup.fastHint` (changed) | شب‌ها بعد از انتخاب، خودش می‌ره گام بعد؛ شلیک مافیا رو خودت تأیید می‌کنی. | God, settings: the hint under «حالت سریع» |

## `scripts/checks/S26.sh` (titles and strings are read from this plan; each node block ends `|| fail "check crashed"`)
1. `npm run build`, then e2e `--grep "@S26|@S11|@S13"`. Titles 1 to 7 pass in both browsers; every earlier case that runs
   passes; at least one @S11 and one @S13 case ran in each browser.
2. `fa.json`: exactly two new keys and one changed value, with the table's text; everything else equals the base.
3. Unchanged since the base: `src/` except `src/client/god/` and `src/client/fa.json`; `content/`, `assets/`, `docs/design/`,
   `tests/engine/`, `tests/views/`, `tests/protocol/`, `tests/fixtures/`, `tests/review/`; and `src/client/god/fast.ts`,
   `src/client/god/night/fast.ts`, `src/client/god/Intro.tsx`.
4. Earlier files under `tests/e2e/` are unchanged except the three named above; in those, every test title and every
   `expect(` line of the base is still present.
5. `layout-s26.json`: all four states and their PNGs exist; viewport 390×844; the button is 62 px high (±0.5) and inside the
   viewport; label box inside the button; name on one line; label at least 20 px; contrast at least 4.5:1; no
   sideways scroll; the three `night-shot` labels contain a 12-character name.

## Order of work
The three edits to earlier tests and the new spec, run and saved to `tests-red.txt` → strings → `Step.tsx`, `god.css` → tests green → shots →
`scripts/checks/S26.sh` → verify.

## Reported
1. **Earlier tests against UX16.** The two fast-mode tests (S11, S13) contradict UX16 and this step's acceptance. UX16 is the newer,
   approved text, so the tests change (decision 4). The rules, UX5, UX16, flow F2 and the step agree with each other.
2. **An unstable earlier test.** `[R26] a player who is out cannot be picked as the start seat…` (`god-morning.spec.ts`) failed 6 of
   15 runs in WebKit with the original `Step.tsx` put back. It counts the morning rows before the page has drawn them, gets 0 and
   never publishes. The app is not at fault.
3. **Not part of this step.** On the night tiles a very long name is broken inside the word («ابوالفضل‌جو / ن»). It is older
   than S26 and could be a `/tweak`.
