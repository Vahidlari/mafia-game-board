# S14 build notes

**Result.** All 18 `@S14` e2e tests pass in Chromium and WebKit (36 of 36). Typecheck, lint and vitest (349) are
clean. `scripts/checks/S14.sh` passes when run by hand (not `verify.sh`). The whole earlier e2e suite passes (198).
Red run: `tests-red.txt` (the first run, and a second run of the three tests that passed at first with only a
guard, after a positive assertion was added to each).

## What changed
- Strings: 59 keys in `src/client/fa.json`, text for text from the plan table. No Persian written by me.
- Shared: `useRemaining.ts`, `phaseTitle.ts`, `content.ts` `cardPublic`.
- Theme B: `Ring.tsx`; phone `Head`, `Turn`, `Speaking`, `LastMove`, `End`, `Night` (dim number), `Home` (uses `Head`,
  `Speaking`, a `top` slot); laptop `Day`, `Vote`, `Outcome`, `Midday` + `midday.ts`, `Lottery`, `PublishedCard`,
  `End`; `Board` and `Morning` use `phaseTitle` (no `n`); inquiry emblems 88 px with names. `b.css` additions.
- `player/PlayerApp.tsx` routing, `player/useBuzz.ts`; `public/PublicApp.tsx` routing.
- Tests: `player-day`, `public-day`, `day-end`, `simple-game` specs, `s14-helpers.ts`; `fixtures.ts` gets a `game`
  option (loads a fixture game before the server starts); `build.ts` adds `dayTimer` (`dayTenGame(publish)`, the
  earlier `dayTen.json` is byte-identical); shot states in `tests/shots/states/day.ts`.
- `scripts/checks/S14.sh` as planned.

## Decisions followed as picked
2 dim night number; 3 card flips by itself once (600 ms) and stays; 4 midday inferred (`midday.ts`); 5 «نوبتِ» the
turn owner; 6 new `Ring`, `TimerRing` untouched; 7 numbers from `dayNumber`/`nightNumber` only; 8 name chips plus text;
9 end scene about 4 s, reduced motion fades.

## Deviations and things to know
- **Earlier S10 test changed:** `[UX4] at night the phone shows only the dark screen @S10` expected no text at night.
  Decision 2 (S19 request) puts the dim night number there, so it now expects exactly «شب معارفه» and still no
  button, input or image. The roster test in the same file kept passing by giving the phone's end rows the same
  `data-roster-row` attribute.
- **`simpleSix` fixture not built.** Test 16 builds its game over real commands (lobby to end), so nothing uses it.
- **`dayTimer` is built on `dayTen` with the morning items published** (a silenced player's phone needs «silenced»
  published). The shots for the day use it; the vote, card and lottery shots drive it with real commands.
- **Own paused turn shows «نوبتت نگه داشته شده؛ بعد از چالش ادامه می‌دی.» also when God pauses by hand:** the player
  view cannot tell a challenge pause from a manual pause (no `challenged` in it). Needs a view field if it matters.
- **Closed elimination vote exists only with two or more accused** (engine default); a single-defender elimination
  vote is open and shows no midday scene (decision 4 says two or more).
- **Posted tally shows only players with counted votes** (zero rows hidden: the accusation vote lists every living
  player as accused).
- The laptop uses `data-screen="board"` (with `data-stage`) for the day so the S11 test still holds; the midday and
  end scenes have their own `data-screen`.
- WebKit: `navigator.vibrate` is stubbed by the test; real iPhones never buzz (not supported), as the plan says.
- Shots: the timer shots rely on the fixed server clock, so they show a paused or just-resumed timer; timer shots
  are `day-turn` (0:31), `day-last10` (saffron). `player-phone-night` and `public-tv-dawn` are the existing states,
  now with «شب ۱» and «صبح روز ۲».

## Fix round 1
strings-static flagged Persian in a doc comment in `shared/phaseTitle.ts`. The comment is now English; no string, key or fa.json change.

## Fix round 2 (UI review 1 to 11, verifier risks 1 and 2)
- Risk 1: `PublicApp` and `PlayerApp` route `ended` before night; new e2e `[R34] a game ended right after the night call ...`
  (added to `S14.sh` titles). Risk 2: `useBuzz` buzzes only when the own timer vanishes at its end, never on pause,
  extend or replacement; new e2e `[UX4] pausing or extending ... does not buzz` (added to `S14.sh`).
- 1: the ring shows in the speaking round, and in defense only while a defense timer runs; the tally only while a
  vote is open; the outcome is one compact row; the defense-outcome shot now has no stale ring or tally.
- 2: «بیرون» is a badge over the portrait inside its own roster tile.
- 3: the speaker's name (display face, 56 px) and seat (22 px) are inside the arch; header centred; challenge panel on
  the right, queue on the left (three-column grid; with no side panels the main column is centred and full width).
  The mockup's seat size (14 px) is overridden by the review's 20 px minimum.
- 4/5: tally rows 32 px, queue 22 px, card text 24 px, lottery cards 160 px, end role names 24 px, out players dimmed
  on the portrait only; column centred.
- 6: end scene has a backdrop: the dawn sun for the citizens, a dim crimson sky and moon for the mafia.
- 7: dawn title large and centred, roster more transparent. 8: word-spacing on titles. 
- 9: `data-speaking` only while a timer runs. 11: the last-move card has its own dashed turquoise frame.
- 10: not a defect: the arc divides by the current total (60 s + 20 s extension = 80 s, 31 s left = 39 %), as the shot
  state sets it. No code change.
- Not changed: the reviewer's one sparkle near the midday text (decorative, not a finding to fix).

## Fix round 3 (UI review round 2: N1 to N6 and finding 7; verifier weakness on the no-buzz test)
- N1: the day roster portrait is 60×66 px; «بیرون» (`.b-tag--over`) sits inside it (20 px to 48 px from the top, 60 px
  wide), so the name below is never covered. An out player's portrait is dimmed (0.35); the name stays at 0.8 and the
  tile itself is no longer faded, so the name and seat read at TV size.
- N2 / 9: `public/Day.tsx` marks `data-speaking` on `view.timer.playerId` only while that timer runs (`endsAt` set, no
  `pausedRemainingMs`), never `day.speaker`. Covered by new assertions inside the `[R26] during a challenge ...` test
  (speaker lit while his turn runs, the challenger lit during the challenge, nobody once paused); title unchanged.
- 7: in the morning the sun rises to 200 px above the bottom, clear of the roster.
- N3: the citizens' end glow sits behind the title (35 % sun, a faint warm gradient at the top, no brightness filter on
  the table); out players' names at full ink, only the portrait dimmed.
- N4: TV ring text 22 px. N5: day panels 22 px, laptop hints 22 px in the normal ink; the outcome text 36 px in a row
  (chips 28 px, up to 1100 px wide) when it shares the stage, and 48 px in the display face in an arch-shaped panel when
  it is alone on the stage (the ring's slot).
- N6: the TV card body drops its leading «<card name>:» (cut from `publish_fa` at display time when it starts with the
  card's name and a colon; no fa.json key, no content change). The `[R16] only the drawer's phone ...` test now checks
  the name in the heading exactly and the body exactly as `publish_fa` without that prefix (it asserts the prefix exists
  first), in place of one `toContainText(publish_fa)` on the whole panel.
- No-buzz test tightened: 5 s turn, the ring polled every 20 ms until under 450 ms left (and checked above 150 ms),
  then extend and pause; no buzz within 1.5 s.
- Red run against the old code appended to `tests-red.txt`: the no-buzz test, the `[R34] ended right after the night
  call` test and the `[R26]` highlight assertions each fail; the files were restored byte for byte (shasum checked).
  The old `useBuzz` is reconstructed as the round-2 code without the `&& !timer` guard (no copy of round 1 exists).
- Results: typecheck and lint clean; vitest 349/349; `@S14` e2e 40/40 (Chromium and WebKit). Shots regenerated in
  `plans/S14/shots` (99 images). No fa.json change (59 keys).
