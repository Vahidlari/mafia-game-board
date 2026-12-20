# S13 build notes (2026-12-20)

## State
Built, not committed, `scripts/verify.sh` not run. After fix round 1: `scripts/checks/S13.sh` all `ok` (both browsers);
`npx playwright test --project=chromium`: 101 passed; vitest, typecheck and lint clean.

## Fix round 1
- «تمومش کن» dropped by the user's decision (no God command ends a timer early; the server refuses `timerElapsed`,
  S8 decision 10). Removed the button, `god.day.endTurn`, its plan row, and the last step of test 4 (retitled without
  it, in the spec and in `S13.sh`). Recorded in the plan under "Changed after approval". Earlier history of the
  block is below as the reason.
- Screen review items 1, 2, 6, 7, 8, 9, 10 fixed; 3, 4, 5 left open (no new string).
  1 vote row: name no-wrap, tag on its own line. 2 card: the draw or publish button moves into the bottom bar as the
  primary (a portal), «شب کن» shows only once no card is left to draw or publish. 6 challenge icon and counter
  buttons 56 px. 7 whole `.avatar` dimmed on dark screens; `dayTen` has avatars. 8 shot starts at the roles
  heading; the name touching its side pill is theme CSS (`themes/b/b.css`), not an S13 path: reported. 9 normal tile
  radius; lottery cards pushed to the bottom. 10 `lobbyAvatars` and `dayTen` avatars matched to the names.
- Shots regenerated and looked at.

## Earlier block (resolved by the decision above): «تمومش کن» (`god.day.endTurn`)
`src/server/game/room.ts` line 227 refuses `timerElapsed` from God with `notAllowed`. Proof it was the only cause of
test 4's failure: with that line removed for one run the test passed; it was put back (`src/server` clean).

## Tests first
Base build (no S13 code, strings already in `fa.json`), Chromium, `--grep @S13`: **15 failed, 4 passed**.
```
✘   1 [chromium] › [R3] a vote that reaches a win shows the banner before any card; God draws Beautiful Mind, guesses right, publishes, th
  ✘   2 [chromium] › [R20] the role picker lists every role in the game for any drawer; a mafia role for a mafia drawer is refused with «این
  ✘   3 [chromium] › [UX1] holding «پایان بازی» ends the game; God's console shows the winners and every role @S13 (12.6s)
  ✓   4 [chromium] › [SECRECY:public] through a whole day the public page holds no role name except public roles, and nothing of the Mayor c
  ✓   5 [chromium] › [SECRECY:player] through a whole day no phone holds a role name other than its own and the public ones @S13 (1.3s)
  ✘   6 [chromium] › [R21] with 9 living the sheet reads «۵ رأی از ۹ نفر لازمه»; 5 hands send a player to defense, 4 do not; one Apply sends
  ✘   7 [chromium] › [R27] with the Mayor in defense the midday screen is dark, names the Mayor and shows the no-effect chip; «کاری نکرد» op
  ✘   8 [chromium] › [R22] with 7 eligible voters, 3 and 3 entered shows «۶ رأی از ۷ وارد شده» and the tie; Apply starts the lottery @S13 (1
  ✘   9 [chromium] › [R23] app cards: shuffle, tap the called numbers until the red one; exactly one player is out @S13 (1.5m)
  ✘  10 [chromium] › [R23] paper cards: God taps the player who drew red @S13 (1.5m)
  ✓  11 [chromium] › [UX14] every key the engine exports (refusal, warning, registration, disabled, fake, chip, line, outcome) has Persian t
  ✘  12 [chromium] › [R26] the round runs clockwise from the start seat, skips the silenced player with his chip, and Next names the followi
  ✘  13 [chromium] › [R26] a challenge pauses the long turn and it resumes with the same remaining time on screen; the icons then give the s
  ✘  14 [chromium] › [R26] pause, «۱۵ ثانیه بیشتر» and «تمومش کن» change the timer on God's screen @S13 (1.5m)
  ✘  15 [chromium] › [UX6] no role name or secret-state word is in the DOM of the speaking, vote, defense, lottery and day-end screens; the 
  ✘  16 [chromium] › [UX5] undoing an applied vote or a called night needs the 1.5 s hold and a short press does nothing; a speaker start un
  ✘  17 [chromium] › [UX5] night-choice rows in the event log carry no step number @S13 (811ms)
  ✘  18 [chromium] › [F2] fast mode switched on from the menu during the day advances the next night's steps @S13 (10.3s)
  ✓  19 [chromium] › [UX11] with art the role card shows the role's emblem and its name @S13 (415ms)
```
Why four passed at the base: `[SECRECY:public]` and `[SECRECY:player]` (nothing at the base shows a day, so nothing can
leak; same as S11's one pass), `[UX11] with art...` (S12 already built the art and the emblem; the failing counterpart
was the removed S10 test, which S12 skipped by name), and `[UX14]` (I added the `fa.json` rows before the run). I ran
`[UX14]` again with the base `fa.json` put back and it failed (`missing` list), then restored the rows.
After the code: Chromium 18 passed, 1 failed (the blocked title); WebKit the same. `S13.sh` run: 36 passed, 2 failed
(the same title, both browsers). `npm test` 336 passed, `typecheck` and `lint` exit 0, `strings-static` and
`strings-rendered` ok on the S13 shots.

## What changed
- Day: `god/day/` (Day, Speaking, Tile, Clock, Vote, Defense, Midday, Lottery, Over, LastMove, bits), `End.tsx`, `Eye.tsx`,
  `fast.ts`, `shared/ui/CardArt.tsx`; `Console.tsx`, `Menu.tsx`, `Ribbon.tsx`, `EventLog.tsx`, `undo.ts`,
  `night/Overview.tsx` (day mode), `night/Step.tsx` (fast mode from the device switch), `god.css`; `shared/content.ts`
  gains `cardEffect` and `cardTodo` (existing content text).
- `fa.json`: the plan table, the S6 rows and `chip.mayorDizzy`, copied by script from the plan files. No other string.
- Tests: `god-day.spec.ts`, `god-day-vote.spec.ts`, `god-day-end.spec.ts`, `s13-helpers.ts`; S10's no-art test replaced in
  `player-card.spec.ts`; fixtures `lobbyAvatars.json`, `dayTen.json` (earlier JSONs byte-identical); 13 God shot states
  and 3 other shots; `scripts/checks/S13.sh`.

## Differences from the plan
- **`tests/e2e/god-play.spec.ts` line 60** (an S9 test, not named in the plan) expected the «not ready» placeholder after
  «day 1». The day is built now, so the last line expects `[data-screen="day"]` and no placeholder. The title is unchanged.
- `lobbyAvatars`: the plan says 12 players with 10 portraits and 2 drawn, one with none (that is 13). Built: 12 players,
  10 portraits, 1 drawn (`set:cat`), 1 with none.
- The clock and its three buttons sit in the bottom bar (thumb reach), not above the list; the list then scrolls clear.
- The lottery's cards stay on the end-of-day screen, flipped and read-only, after the red one (the engine moves the
  stage on at once, so the flip would not be seen otherwise).
- The log: only `NightInputSet` rows lost the step number. `NightStepAdvanced` rows keep it (S11's test needs it to tell
  them apart); the plan says "night-choice rows".
- Playwright treats `aria-disabled` as disabled, so test 3 taps the greyed icons with `click({ force: true })`.
- The test for `[UX6]` reads `data-dizzy` on the voter dot (an attribute, no text) to find the dizzy voter.

## Reported, not adapted
- `scripts/checks/S10.sh` still names the replaced test title (as in the plan).
- Day, public and dizzy day-number items, the avatar picker columns, the laptop inquiry emblem: as in the plan.
- Real-device checks (M2, M3) are still pending; nothing here needs a device.
- Theme gap for review item 8: in `themes/b/b.css` the role name touches its side pill in the reference list (`.b-roles`); a gap is needed there (not an S13 path).
