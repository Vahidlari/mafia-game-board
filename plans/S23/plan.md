# S23 plan — God reveals the full recap after the end

## Summary
**What you get.** After «پایان بازی», phones and the laptop show the same recap as S17: no Dizziness pick, none of the
dizzy player's acts that night, no Mayor call except a cancel that took effect. God's end screen gets one button,
«همه‌چی رو به همه نشون بده». One tap and every phone and the laptop get the same full recap as God: who made whom
dizzy, the dizzy player's acts marked «گیج بود؛ اثری نداشت», and every Mayor call. The button then goes away. Undo works
as for any public action (the toast, with a hold). Reconnecting phones get whatever is current. Nothing changes before
the end, and God's own recap does not change.
**What you do.** Decide 1–3 (needed to build), approve 4–8, and review the one new string.
**Risky.** (1) Secrecy: the full recap now goes to phones, so frame-level tests check every prefix of three games.
(2) The no-effect notes have never been drawn on the laptop or phones. They make rows longer (columns must stay inside
1280×720) and need contrast in theme C. (3) Undo order: the reveal has to be undone before «پایان بازی».

**Decisions (my pick in bold).**
1. **Needs you. Widen the owned paths by `src/client/themes/recap/rows.ts` and `src/client/themes/recap/recap.css`.**
   `rows.ts:48` drops the no-effect note for any audience but God (`if (row.suffix && audience === 'god')`). Without the
   change, a revealed phone shows the dizzy Detective's question as a real act. That would be wrong, and the step's "out
   of scope: screens render whatever arrives" would not hold. `recap.css` needs the room's note at least 15 px on the
   phone and readable in theme C (`[data-layout='c'] .recap-line__note`, today `--caution` on paper). If not, the build
   stops `BLOCKED:`.
2. **Needs you. Widen by `docs/architecture/architecture.md`, one row: the "End" row of the Events table (l. 134) becomes
   `GameEnded{winner}`, `RecapRevealed{}`.** Documents are the only memory. The other option is to record it as a
   deviation in `verification.md`.
3. **Needs you (Reported 1). Before the reveal, the recap keeps naming every drawn card, as S17 does, and R16 is worded to
   allow it.** The other option is to drop cards God never published until the reveal, which changes S17's output.
4. **One plain tap reveals; undoing it needs the hold (UX5: "toast for everything, press-and-hold once it is public").**
   `revealRecap` joins `HOLD_COMMANDS` and `RecapRevealed` joins `HOLD_EVENTS`. Rejected: a hold to reveal. It is slower,
   and the end of the game is no place for caution.
5. **After the reveal the button is hidden, not greyed.** One control and no extra state. It comes back if the reveal is
   undone.
6. **No new refusal text.** Before the end the reveal is refused `wrongPhase` («الان وقت این کار نیست.»). After a
   reveal it is refused `gameOver` («بازی تموم شده.»), like every other command after the end. A phone or the laptop gets
   `notAllowed` from the gateway, as today.
7. **The event log labels `RecapRevealed` with the existing `god.event.other` («یه کار دیگه»).** A label of its own would
   be a second new string.
8. **Names: command `revealRecap` (empty payload), event `RecapRevealed {}`, state `Game.ended?: {winner; revealed?:
   true}`. The step key stays `<id>:ended`.** Old logs fold to `ended` without `revealed`. The room needs no logic
   change: the recap memo already follows `events`, `recap()` skips unknown events (its `default`), and no history write
   happens (only `GameEnded` writes one).

## Prerequisites and traced facts (checked 2026-12-22, HEAD `d379118`)
- V(S17) and V(S18) are PASS. H(S18) is deferred; the M4 and M5 device checks are waived. There is no `plans/ACTIVE`,
  the tree is clean, and plan line 1 reads S18. Node is `v24.24.0`, Chromium-1259 and WebKit-2405 are installed,
  13 GiB is free, and the eight global checks are armed.
- `decide.ts:102` refuses every command once `state.ended`, so the reveal is the one exception and has to sit before
  that guard. `evolve.ts:336` sets `ended: {winner}`.
- The gateway (`gateway.ts:161`, not owned and unchanged) refuses any command from a non-God binding with `notAllowed`.
  Commands reach the engine through `ENGINE_PAYLOADS` in `protocol/game.ts`, whose `satisfies` forces the new schema.
- `player.ts:36` and `public.ts:73` copy `ended` as `{winner}` only, so `revealed` never reaches a room view. They call
  `roomRecap(ctx.recap)`. `god.ts:41` calls `godRecap`.
- `undoPlan` (`store/game.ts:85`) removes the newest command only. The reveal is therefore undone first, then
  `GameEnded`, which deletes the history file as S17 does (`room.ts:221`).
- `scanGames` never reloads an ended game. After a restart God is on the create screen, and the reveal lives only in the
  game file. "Restart works" means that file still reads and the history entry is unchanged.
- `endRecap` (279 events) holds a Dizziness act on night 7 (p8 on p6), the dizzy Detective's `void` ask, Mayor passes on
  days 2 and 6, and cards on days 1, 2, 5, 6, 7 and 9. No fixture holds a dizzy Mayor's `void` call; test 10 builds one
  with the existing builders.
- `useRecapPages` clamps the page index (`public/useRecapPages.ts` last line), so a recap that shrinks on undo is safe
  and `src/client/public/` stays untouched. `tests/helpers/leaks.ts` has no `revealed` or `void` key, and the full recap
  has no role id. The leak checks stay unchanged.

**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`, `src/views/`, `tests/views/`, `src/protocol/`,
`tests/protocol/`, `src/server/game/room.ts`, `src/server/store/`, `docs/design/rules.md`, `src/client/god/`,
`src/client/fa.json`, `tests/e2e/`, `tests/shots/`, plus `src/client/themes/recap/rows.ts`,
`src/client/themes/recap/recap.css` (decision 1) and `docs/architecture/architecture.md` (decision 2). No gate changes
and no new npm dependency.

## Files and interfaces
- **Rules** (`rules.md`, first): the text in "Rules text" below. R16, R19 and R34 only.
- **Engine.**
  - `commands.ts`: `revealRecap: Empty`.
  - `events.ts`: `RecapRevealed: Record<string, never>` under "End".
  - `types.ts`: `ended?: { winner: Side; revealed?: true }`.
  - `decide.ts`: if `state.ended`, accept `revealRecap` only when the end is not yet revealed (one draft `RecapRevealed`),
    otherwise `gameOver`. In play, `revealRecap` is `wrongPhase`, and a non-object payload is `badCommand`.
  - `evolve.ts`: `RecapRevealed` adds `revealed: true` to `ended`; with no `ended` the state is unchanged.
  - `recap.ts` is unchanged.
- **Protocol.** `ENGINE_PAYLOADS.revealRecap = empty`.
- **Views.**
  - `recap.ts`: export `fullRecap` (today's `godRecap` body; `godRecap` stays as an alias).
  - `player.ts`, `public.ts`: inside the `ended` branch only, `game.ended.revealed ? fullRecap : roomRecap`.
  - No new view field.
- **Room / store.** No change expected. The comment line in `room.ts:1-4` gets the reveal added.
- **Client.**
  - `god/End.tsx`: in `.god-actions`, above the toast slot, `<button data-action="reveal-recap">{t('god.end.reveal')}</button>`,
    shown only when `god.view.recap` is set and `!game.ended?.revealed`. It sends `revealRecap`.
  - `god/undo.ts`: the two hold entries (decision 4).
  - `god/god.css`: the button is full width with a target of at least 48 px and text of at least 15 px; it uses logical
    properties only. Any theme-C colour rule starts with `:where(html:not([data-night]))[data-theme='c']`.
  - `themes/recap/rows.ts`: the note is kept whenever the item carries `void`, for any audience. The `audience`
    parameter stays (its call sites in `public/` are not owned).
  - `recap.css`: the phone note is at least 15 px, and the theme-C room note uses the colour God's theme-C note has
    (`--danger`), measured at 4.5:1 or more. Nothing animates.
- **Fixtures.** No new file. Tests append `RecapRevealed` to `end`, `endRecap` and `endLong` in code.
- **Shots** (`tests/shots/states/recap.ts`, `ctx.ts`, `run.ts`):
  - the God console end screen sends a real `revealRecap` after `endGame`;
  - states, for B, `-a` and `-c`: god `end-reveal` (button shown), god `end-revealed`, player `end-recap-revealed`
    (scrolled to night 7), public `recap-revealed` (the page holding night 7);
  - `layout-recap-pages-revealed.json` measures every revealed page of `endRecap` in each theme, like
    `layout-recap-pages.json`;
  - `dom-s23.json` counts `[data-act=dizziness]`, `[data-recap-void]` and `[data-action=reveal-recap]` per S23 state;
  - `layout-s23.json` lists every phone text under 15 px in the S23 player and God states (whole page).

## Tests first (each seen failing before the code)
Engine, `tests/engine/reveal.test.ts`:
1. `[R34] the reveal is refused wrongPhase on every prefix of end and endRecap before GameEnded, and emits nothing`
2. `[R34] after GameEnded the reveal emits one RecapRevealed and marks the end revealed with the winner unchanged`
3. `[R34] a second reveal is refused gameOver, and every other command after the reveal is still refused gameOver`
4. `[R34] folding the log without the reveal gives the unrevealed end again, field for field`
5. `[A1] every fixture game folds as before with no revealed mark, and recap() is the same with or without RecapRevealed`

Views, `tests/views/reveal.test.ts`:

6. `[SECRECY:player] on every prefix of end, endRecap and endLong, and each ended one plus the reveal: no recap key without GameEnded even with the whole game's ctx.recap, exactly roomRecap before the reveal, exactly God's recap after it, and leaks() is empty`
7. `[SECRECY:public] on every prefix of end, endRecap and endLong, and each ended one plus the reveal: no recap key without GameEnded even with the whole game's ctx.recap, exactly roomRecap before the reveal, exactly God's recap after it, and leaks() is empty`
8. `[R19] before the reveal night 7 of endRecap has no Dizziness act and no act of the dizzy Detective for a phone or the laptop; after it both have the pick and the void ask`
9. `[R16] before the reveal a phone and the laptop see every drawn card with its open choice and no Dizziness pick`
10. `[R34] the reveal changes God's view only in game.ended.revealed, and a dizzy Mayor's void cancel and every pass reach a phone and the laptop only after it`
11. `[R19] recapRows gives a room row the no-effect note when its item is void and never otherwise`

Protocol, `tests/protocol/reveal.test.ts` (real server, temporary `DATA_DIR`, `endRecap` loaded without its last event,
every frame recorded):

12. `[R34] revealRecap from a phone or the laptop is refused notAllowed, from God before the end wrongPhase, after a reveal gameOver, and a refusal sends no new frame`
13. `[SECRECY:player] over a real game no phone frame before the reveal holds a Dizziness act, a void mark or a Mayor pass, and every phone frame after it holds God's recap`
14. `[SECRECY:public] over a real game no laptop frame before the reveal holds a Dizziness act, a void mark or a Mayor pass, and every laptop frame after it holds God's recap`
15. `[R34] a phone and the laptop that reconnect after the reveal get the full recap in their first frame; after the reveal is undone every frame has the S17 recap and God's undo then removes GameEnded`
16. `[A6] the reveal leaves the history file byte for byte; after a restart the game file ending in RecapRevealed reads, is not reloaded, and God's history lists the game`
17. `[A3] revealRecap with any payload key is refused badCommand`

E2e, `@S23`, Chromium and WebKit (`tests/e2e/reveal.spec.ts`, `s23-helpers.ts`):

18. `[R34] in theme {a|b|c} after «پایان بازی» the phone and the laptop show no Dizziness pick; God taps «همه‌چی رو به همه نشون بده» and both show the pick and the no-effect note, the button is gone, a reloaded phone still shows them, and holding undo takes them off and brings the button back` (×3)

S17's tests 14, 15 and e2e 27 stay word for word and still pass: they never reveal.

## Rules text (implementer copies it)
- **R16**, last bullet: "…Secret choices (Dizziness, R19) are never published **while the game runs**." Add the bullet
  "After the end, the recap on every screen names every drawn card, its drawer and its open choice (R34); the Dizziness
  pick waits for God's reveal (R19)." Change from spec: add "The recap after the end and God's reveal are new (S17, S23)."
  Example: "Given Green Path and Dizziness were drawn and the game has ended, when a phone shows the recap before God
  reveals everything, then it shows both cards and the Green Path choice but not the Dizziness pick."
- **R19**, first bullet: "nothing is ever published about the choice" becomes "nothing is published about the choice
  while the game runs. After the end it stays off the phones and the laptop until God reveals everything (R34); then
  every screen's recap shows the pick and marks the dizzy player's acts and calls as having no effect." Change from spec:
  add "The reveal after the end is new (S23)." Examples:
  - "Given the Detective was dizzy on night 7 and the game has ended, when the laptop shows the recap before God reveals
    everything, then night 7 has no Dizziness line and no line for the Detective."
  - "Given the same game, when God reveals everything, then night 7 shows who made the Detective dizzy and his
    question, marked as having no effect."
- **R34**, new bullet after the second: "After the end, every screen also gets the recap of the game, night actions
  included, except the Dizziness pick, the dizzy player's acts and every Mayor call but a cancel that took effect. God's
  end screen then offers one action, «reveal everything», accepted once and only after the end; from then on every
  screen gets the same full recap as God. God can undo it like any public action. Before the end none of this reaches
  any screen but God's." Change from spec: add "The recap on every screen after the end (S17) and God's reveal (S23) are
  new; the user asked for both." Examples:
  - "Given the game has not ended, when God sends the reveal, then it is refused and no screen changes."
  - "Given God revealed everything, when he sends it again, then it is refused."
  - "Given God revealed everything, when a phone reconnects, then its recap equals God's."
  - "Given God revealed everything, when he undoes it, then phones and the laptop get the recap without the Dizziness
    pick again."

## `scripts/checks/S23.sh` (titles read from this plan, so the script holds no Persian; each node block ends `|| fail "check crashed"`)
1. `npm run build`. Then e2e `--grep @S23`, then `--grep "@S17|\[UX1\].*@S1[456]|\[SECRECY:.*@S1[456]"`. Title 18 (×3)
   must pass in both browsers (JUnit parse as in S18), and every earlier case that runs must pass.
2. `reports/vitest.xml` holds titles 1–17, all passed, plus every vitest title present at the base commit, all passed.
3. `fa.json`: exactly one new key, `god.end.reveal`, with the table's text. Every other key and value is unchanged since
   the base. Every `t('…')` key used exists, and `data-latin` is only `name` or `address`.
4. Frozen since the base: `src/engine/{night,day,cards}/`, `src/engine/recap.ts`; `src/server/` except
   `game/room.ts`; `src/client/` except `god/`, `fa.json`, `themes/recap/rows.ts`, `themes/recap/recap.css`;
   `content/`, `assets/`, `tests/helpers/`, `tests/review/`; `docs/` except `rules.md` and the one architecture row.
5. `rules.md` changes only inside R16, R19 and R34, and each of the three has a "Change from spec" line naming S23.
6. Every e2e title at the base is still there word for word, and no earlier e2e or vitest file has changed.
7. The 12 S23 shots exist for B, `-a` and `-c`, and so do the six base images.
8. Layout: the `recap-revealed*` entries in `layout-recap.json` and every entry of `layout-recap-pages-revealed.json`
   are 1280×720 with `bottom ≤ 720`, `scrollHeight ≤ 720`, `small` empty (20 px), at most 6 lines a column, and no row
   past its column. `layout-s23.json` has no phone text under 15 px.
9. Contrast: no S23 shot of any theme has an entry below 4.5:1 in `contrast-{a,b,c}.json`.
10. `dom-s23.json`: the `*-revealed` room states have at least one `[data-act=dizziness]` and one `[data-recap-void]`. The
    S17 `end-recap` and `recap` states have neither. `god-phone-end-reveal*` has the button and `god-phone-end-revealed*`
    does not. `visible-text.json`: the reveal states show the new string's text (read from `fa.json`). No pre-end shot
    shows a role name (as S17 check 8).
11. Source: in `player.ts` and `public.ts`, `fullRecap` appears only inside the `game.ended` branch and only on the
    `revealed` side. The changed client files have no `Intl.`, `toLocaleString`, `confirm(`, `alert(`, physical CSS,
    `infinite`, or animation or transition over 4 s. Every new theme-C colour rule is scoped with
    `html:not([data-night])`.

## Reported
1. R16 says a card's name reaches the public screen only when God publishes it. S17's room recap (`roomMay` returns
   true for `card`) names every drawn card after the end, published or not. The S23 step text implies cards arrive
   only after the reveal (decision 3).
2. The step says the recap screens "render whatever recap arrives", but `rows.ts` hides the notes from non-God
   audiences (decision 1).
3. The architecture's Events table lists only `GameEnded` under End (decision 2).
4. R34 has had no end clause for night actions since S17 (S17 Reported 1). The R34 text above settles it.
5. "Undoing «پایان بازی» removes the reveal": undo goes one command at a time, so the reveal is undone first (test 15).

## New Persian strings (`src/client/fa.json`)
| Key | Persian | Where |
|---|---|---|
| `god.end.reveal` | همه‌چی رو به همه نشون بده | God's end screen, the one button (an alternative, if you prefer it: «خلاصهٔ کامل رو برای همه باز کن») |
