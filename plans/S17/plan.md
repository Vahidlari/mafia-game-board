# S17 plan — Recap and session history

## Summary
**What you get.** After «پایان بازی» every screen still shows the winners and every role. It can now also show a timeline
of the game, night by night and day by day: shots and whether they landed, saves and how, the Detective's questions with
the answers he got, silences, purchases, Joker marks, the Sleepwalker, challenges, defenses, who went out and why, the
Mayor's call, and cards with their choices. On the laptop, the end scene gets a hint; a key or a click opens pages that
fit 1280×720, and the arrows or a click turn them. Nothing turns by itself. A phone opens a scrolling timeline from a
button, and God's end screen lists the timeline too. Finished games are saved in `data/history/`. God's new-game screen
lists them, and each profile shows how many games it has finished. All of this works in themes A, B and C.
**What you do.** Decide 1–3 (needed to build), approve the rest, and review the strings table (no narration changes). The
device check is batched into M6 (S18).
**Risky.** (1) Secrecy: the timeline holds night actions. Frame-level tests check that it reaches no phone and no laptop
before `GameEnded`. (2) Size: engine, store, views, room, God and six theme screens, with about 14 new shots per run on
8 GB. (3) The 720 px laptop, which broke in S14, S15, S16 and S22, is measured from the start. (4) Undoing «پایان بازی»
must delete the history file.

**Decisions (my pick in bold).**
1. **Needs you. Widen the owned paths by `src/server/game/room.ts`.** It appends events (`run()`, l. 99) and builds
   `ViewCtx` (l. 206), so the history write, its undo and the recap for the views go there. If not, the build stops
   `BLOCKED:`.
2. **Needs you (Reported 1). After `GameEnded`, the recap with night actions goes to phones and the laptop**, as ux-spec
   F5 and "Screens", architecture "Audience filtering" and spec 8 say. R34 lets only roles out, so you would add an end
   clause to R34 later. The other option: the recap goes to God only.
3. **Needs you (Reported 2). The Dizziness choice stays hidden after the end (R16, R19 as written).** Phones and the
   laptop get no Dizziness act, no "dizzy" mark, none of the dizzy player's acts from that night, and no Mayor call
   that had no effect. God sees all of it. The other option: reveal it once you change R19.
4. **The laptop's recap is a separate paged timeline, turned from the laptop.** Space, Enter, an arrow or a click opens
   it. ArrowLeft or a click goes to the next page (RTL), ArrowRight to the previous one, and after the last page the end
   scene comes back. Each page has two columns, the earlier round on the right. A column holds a round header and up to
   6 lines; a longer round continues in the next column with «(ادامه)». Rejected: a timer (motion budget); God turning
   pages (a new protocol command, outside the owned paths); one scrolling area (unreadable, taller than 720 px).
5. **Phone: a «خلاصهٔ بازی رو ببین» button on the end screen opens a scrolling page with «برگرد»** (like the reference page).
6. **The room computes `recap(events)` once the game has ended and passes it in `ViewCtx.recap`.** Views add it only if
   `game.ended`, through an allow-list copy: full for God, filtered per decision 3 for the others. What it holds: acts with
   a target (no "no action" line, no fake wake), deaths, saves with how, challenges, vote outcomes (no hand counts),
   eliminations with cause, Mayor calls, cards with choices, and Beautiful Mind right or wrong (without the named role).
   Rejected: keeping the recap in `Game` (`evolve` is not owned and the state would grow).
7. **The end command writes history before the game file.** If that write fails: refused `saveFailed`, and nothing
   changes. If the game file then fails: the history file is removed. Undoing `GameEnded` deletes
   `data/history/*-<gameId>.json`. The file holds `{format:1, gameId, date:'YYYY-MM-DD' (server local), endedAt, theme,
   winner, players:[{id, profileId, name, avatar, seat, alive, role}], recap}`: the architecture's fields plus ids for
   the count and the list (Reported 3). Unreadable files are skipped.
8. **God's history sits on the create screen.** Newest first, the last 50; each row shows the date, theme, winners and
   player count, and expands to the roster with roles. It is in `GodView` only when no game is open. The add-player sheet
   shows «n بازی» per profile, counted over all files.
9. **Solar Hijri dates come from our own `src/client/god/jalali.ts`** (no `Intl` in the client, A7). It is tested against
   Node's Persian calendar: 2026-12-21 is ۳۰ آذر ۱۴۰۵; T0 is ۲۵ دی ۱۴۰۵.
10. **Theme-neutral code goes in `src/client/themes/recap/` (rows and pages; God imports it).** The other option is to
    widen to `src/client/shared/recap/`. **`content/narration.json` stays untouched**: all new text is in `fa.json`.

## Prerequisites and traced facts (checked 2026-12-21, HEAD `d64829d`)
- V(S14) is PASS. The M4 and M5 human checks are deferred. No `plans/ACTIVE`, the tree is clean, plan line 1 reads S16.
  Node `v24.24.0`, Chromium-1259 and WebKit-2405 are installed, 13 GiB free, and the eight global checks are armed.
- `viewFor(game, audience, ctx)` sees no events (`ctx.log` is `[]` for non-God), so the recap has to arrive in `ViewCtx`.
  Existing `tests/views/` build `ViewCtx`, so the new fields are optional.
- `scanGames` never reloads an ended game: after a restart God is on the create screen. `tests/shots/ctx.ts` loads an
  ended fixture without its last event and sends a real `endGame` (it needs `winHint`, `day/decide.ts:177`).
- `undoPlan` can undo `GameEnded` (only `GameCreated` is protected), so decision 7 deletes the file.
- `ChallengeStarted{playerId}` holds only the challenger, and `DayRecord.granted` is always empty (S22). The recap names
  the challenger only, never a speaker.
- `tests/helpers/leaks.ts` is not owned and stays unchanged. It flags role ids outside `ownRole`/`publicRole` even after
  the end, and keys such as `choice, counts, mayor, effective, spent, lines, inputs, marks, dizzy, step, seq, actor` at
  any depth. So recap items carry no role id: screens read the actor's role from the roster's `publicRole`, which is
  complete after the end. Their keys are only `kind, act, by, target, who, answer, how, pick, cause, card, right, void,
  phase, n, insomnia, items, rounds, winner`. Those detectors match key names only. Night actions after the end rest on
  decision 2. The new tests also assert that no `recap` key exists before the end.
- Lint: theme, player and public code may not import the engine, so recap types for them live in `src/views/types.ts`.

**Owned paths:** `src/engine/recap.ts`, `tests/engine/recap/`, `src/views/`, `src/server/store/`, `src/client/god/`,
`src/client/player/`, `src/client/public/`, `src/client/themes/`, `src/client/fa.json`, `content/narration.json`
(unchanged), `tests/views/`, `tests/protocol/`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`, and
`src/server/game/room.ts` (only with decision 1). No gate changes and no new npm dependency.

## Files and interfaces
- **Engine.** `src/engine/recap.ts`: `recap(events): Recap`, pure. It evolves the log and reads each night before its
  `NightConfirmed` (`validInputAt`, `stepStatus`, `holderOf`). It is imported directly, and `index.ts` is unchanged.
  `Recap = {winner: Side|null; rounds: {phase:'night'|'day'; n; insomnia?: true; items: RecapItem[]}[]}`. `RecapItem`:
  - `act{act: mafiaShot|finalShot|dizziness|save|mark|ask|shoot|silence|buy|sacrifice|inquiry; by?; target?; answer?;
    void?}`: script order; no `by` for the mafia team; `answer` as confirmed; `void` when the step was dizzy;
  - `died{who}` and `saved{who; how: doctor|lecter|shield|sleepwalker|god}` from the confirmed death lines (a killing
    reason confirmed as `lives` gives `god`);
  - `challenge{who}`, `defense{who[]}` (an empty list means nobody), `stays{who}`, `tie{who[]}`, `noElimination`,
    `out{who; cause}`, `mayorCall{pick: pass|cancel|eliminate; target?; void?}` and `card{who; card; target?; right?}`.
- **Views.**
  - `src/views/recap.ts`: `godRecap` copies field by field. `roomRecap` drops Dizziness acts, `void` acts and every
    `mayorCall` except an effective cancel.
  - `types.ts`: `RecapView`; `recap?` on `PlayerView`, `PublicView` and `GodView`; `GodView.history?: {gameId, endedAt,
    theme, winner, players:{name, avatar, seat, alive, role}[]}[]`; `GodView.profiles[].games?`; `ViewCtx.recap?`,
    `history?` and `gamesByProfile?`.
  - `recap` is set only if `game.ended && ctx.recap`. `history` is set only if `game` is null.
- **Store.** `src/server/store/history.ts`: `writeHistory` (atomic), `removeHistory(dir, gameId)`, `loadHistory(dir)` (zod,
  newest first) and `localDate(ms)`.
- **Room.** `room.ts`: a decision that includes `GameEnded` writes history, then the game file (decision 7). An undo that
  removes `GameEnded` deletes the file. History loads at start. `viewCtx` passes the memoized `recap`, the first 50
  entries and `gamesByProfile`.
- **Client.**
  - `themes/recap/rows.ts`: `recapRows(round, roster, audience)` returns `{key, params, role?}[]`, with names in
    `<Name>` via `Text`, lists joined with `recap.sep`, and `cardName()`.
  - `themes/recap/pages.ts`: `recapPages(rounds, 6)`.
  - `PlayerLayouts` and `PublicLayouts` gain `Recap`. Each theme adds `player/Recap.tsx` and `public/Recap.tsx`
    (`data-screen="recap"`, its `data-layout`, `data-recap-round="night-2"`, `data-recap-item=<kind>`).
  - Each `End` shows the hint (public) or the button (phone; props gain `onRecap`) when `view.recap` is set.
    `public/useRecapPages.ts` handles keys and clicks and resets when `ended` goes; plus `player/useRecap.ts`.
  - God: a recap section in `End.tsx` with God's marks, `History.tsx` on `Create.tsx`, the count in `AddSheet.tsx`, and
    `jalali.ts`.
  - CSS: logical properties; laptop rows ≥ 24 px and all text ≥ 20 px; a fixed-height flex page (`min-height: 0`) with
    no page scroll.
- **Fixtures** (`build.ts`, `S17_FIXTURES`):
  - `endRecap`: 12 players, every role and card, every item kind (save, shield, Sleepwalker, Joker self-mark, Godfather
    check, Final Shot, Dizziness, Insomnia, lottery, Mayor cancel and pass, Beautiful Mind right and wrong, Green Path,
    Red Carpet, challenges before the first speaker and between turns);
  - `endLong`: 20 players, ≥ 6 nights, everyone challenging each day;
  - `history/`: 3 seeded entries.

## Tests first (each seen failing before the code)
Engine, `tests/engine/recap/recap.test.ts` (frozen input):
1. `[S17] the recap of the S8 end fixture and of endRecap lists every item kind in the right night or day`
2. `[R5] [R6] [R7] [R10] shots give an act and «died», or «saved: doctor | shield»; the Bodyguard taking the shot dies`
3. `[R8] [R9] the Professional's act, his own death on a citizen, and a Lecter save as «saved: lecter»`
4. `[R11] [R12] [R25] the Detective's act carries the answer given (Godfather, Joker mark); mark, buy and silence acts`
5. `[R13] the sacrifice act, the Sleepwalker's death and the voided shot as «saved: sleepwalker»`
6. `[R14] [R15] [R30] the Final Shot act opens night n+1; Insomnia is flagged with no items; night 0 has no items`
7. `[R19] the Dizziness act, and void on the dizzy player's acts and on a spent Mayor call`
8. `[R26] each challenge is a day item naming only the challenger, before the first speaker and between turns`
9. `[R21] [R22] [R23] [R27] defense, stays, tie, noElimination, out (vote, lottery, mayor) and every Mayor call, by day`
10. `[R17] [R18] [R20] card items: Green Path and Red Carpet targets, Beautiful Mind right and wrong, no role named`
11. `[A1] an overridden death line shows as confirmed; recap is pure (same output twice, input unchanged)`

Views, `tests/views/recap.test.ts` and `jalali.test.ts`:

12. `[SECRECY:player] on every event prefix before GameEnded of end and endRecap, no phone view has a recap key, even with ctx.recap set, and leaks() is empty`
13. `[SECRECY:public] on every event prefix before GameEnded of end and endRecap, the public view has no recap key, even with ctx.recap set, and leaks() is empty`
14. `[SECRECY:player] after GameEnded a phone's recap has no Dizziness act, no void, no ineffective Mayor call, no role id, and leaks() is empty`
15. `[SECRECY:public] after GameEnded the public recap has no Dizziness act, no void, no ineffective Mayor call, no role id, and leaks() is empty`
16. `[S17] God's view holds the full recap after the end, history only with no game open, and each profile's games count`
17. `[UX9] the God console's Solar Hijri dates match Node's Persian calendar for every day from 2020 to 2035`

Protocol, `tests/protocol/history.test.ts` (real server, temporary `DATA_DIR`, every frame recorded):

18. `[A6] GameEnded writes data/history/<date>-<gameId>.json with theme, winner, every player's role and the recap; God's history lists it after a server restart`
19. `[A6] undoing GameEnded deletes the history file and takes the recap off every frame; ending again writes one file`
20. `[A6] when the history file cannot be written, endGame is refused saveFailed and the game is not ended`
21. `[SECRECY:player] over a real game no phone frame before GameEnded holds a recap key; every phone frame after it does`
22. `[SECRECY:public] over a real game no public frame before GameEnded holds a recap key; every public frame after it does`

E2e, `@S17`, Chromium and WebKit (`recap.spec.ts`, `history.spec.ts`, `s17-helpers.ts`):

23. `[UX10] in theme {a|b|c} the laptop's end scene shows the recap hint; a key opens the timeline drawn by that theme; ArrowLeft and clicks page on, ArrowRight back, and after the last page the end scene returns` (×3)
24. `[UX10] in theme {a|b|c} the phone's end screen opens the timeline drawn by that theme and «برگرد» returns` (×3)
25. `[UX10] in every theme the laptop's recap pages of the 20-player game stay inside 1280×720: no scroll, nothing below 720, no text under 20 px, at most 6 lines per column`
26. `[R26] the recap lists each challenge under its day with only the challenger's name`
27. `[R19] after the end no phone and not the laptop shows the Dizziness target; God's recap shows it`
28. `[A6] a finished game is in God's «بازی‌های قبلی» after a server restart with its winners and every role; the add-player sheet shows «۱ بازی»`
29. `[UX5] undoing «پایان بازی» takes the recap off every screen and the game out of God's history`
30. `[UX9] recap round and page numbers, history dates and games counts use Persian digits; the history date is ۲۵ دی ۱۴۰۵ for T0`
31. `[SECRECY:player] in every theme, before «پایان بازی» no phone's DOM holds a recap item or a role name other than its own and the public ones`
32. `[SECRECY:public] in every theme, before «پایان بازی» the laptop's DOM holds no recap item and no role name except public ones`

**Shots** (`tests/shots/states/recap.ts`, for B, `-a` and `-c`):
- player: `end-recap`;
- public: `recap`, `recap-last` and `recap-long`;
- God: `end-recap` and `history`.

The public `recap*` and `end` states are measured into `plans/S17/shots/layout-recap.json` as `{name, viewport, bottom,
scrollHeight, small[], lines[]}`.

## `scripts/checks/S17.sh`
1. `npm run build`; e2e `--grep @S17`, then `--grep "\[UX1\].*@S1[456]|\[SECRECY:.*@S1[456]"`. Titles 23–32 must pass in
   both browsers (JUnit parse as in S16), and every earlier case that runs must pass.
2. `reports/vitest.xml` holds titles 1–22, all passed.
3. Every string used exists, and `data-latin` is only `name` or `address`. The base `fa.json` keys are unchanged. The new
   keys are exactly the table rows, text for text (the month row expands to `god.month.1`–`12`, in order).
4. Frozen since the base commit: `src/engine/` except `recap.ts`, `src/protocol/`, `src/server/` except `store/` and
   `game/room.ts`, `src/client/shared/`, `content/`, `assets/`, `tests/helpers/`, `tests/fixtures/` except `games/`, and
   `tests/review/`.
5. Every e2e title at the base commit is still there word for word, and no earlier spec file has changed.
6. The listed shots exist for B, `-a` and `-c`, and the six base images still exist.
7. In `layout-recap.json`, every entry is 1280×720 with `bottom ≤ 720`, `scrollHeight ≤ 720`, `small` empty and each
   column ≤ 6 lines. The three `end` entries fit with the hint.
8. In `visible-text.json`, the `recap*` shots show «شب», «روز» and a role name. `god-phone-history` shows «بازی‌های قبلی»
   and «دی». No pre-end shot shows a role name it may not show (as S16 check 10).
9. `src/client` has no `Intl.`, `toLocaleString`, physical CSS, `confirm(` or `alert(`. In `src/views/player.ts` and
   `public.ts`, `recap` is assigned only inside an `ended` branch.

## Reported
1. R34 says a phone gets nothing about other players' night actions, and its end exception covers roles only. F5,
   "Screens", architecture ("recap and all roles only after GameEnded") and spec 8 put the recap on every screen
   (decision 2).
2. R16 and R19 say the Dizziness choice is "never published". The step says "cards and their choices" for every audience.
   The rules win (decision 3).
3. The architecture's history shape `{date, theme, winner, players:[{name, avatar, role}], recap}` lacks `profileId`
   (needed for the per-profile count) and player ids (needed by the recap); the plan adds them.
4. The matrix leaves out `src/server/game/room.ts` (decision 1). The step's UX line lists only UX8, but the recap flow is
   F5.

## New Persian strings (`src/client/fa.json`)
`{who}`, `{by}` and `{target}` are names in `<Name>`. `{names}` is names joined by `recap.sep`. These keys are reused:
`phase.night`, `phase.day` and `phase.introNight` (headers), `end.citizens` and `end.mafia` (last line), `side.*` (answer)
and `player.ref.back`.

| Key | Persian | Where |
|---|---|---|
| `recap.title` | خلاصهٔ بازی | recap header (phone, laptop), God end section |
| `recap.open` | خلاصهٔ بازی رو ببین | phone end screen button |
| `recap.hint` | برای دیدن خلاصهٔ بازی، یه کلید بزنید یا روی صفحه کلیک کنید | laptop end scene |
| `recap.flip` | با کلید یا کلیک ورق بزنید | laptop recap footer |
| `recap.page` | صفحهٔ {n} از {total} | laptop recap footer |
| `recap.cont` | (ادامه) | round header continued in the next column |
| `recap.sep` | ، | between names; the value is «،» plus one space (the check compares it trimmed) |
| `recap.intro` | مافیا هم‌تیمی‌هاشون رو شناختن و شهر خوابید | night 0 |
| `recap.insomnia` | بی‌خوابی: امشب هیچ‌کس بیدار نشد | Insomnia night |
| `recap.quiet` | خبر خاصی نشد | round with no items |
| `recap.act.mafiaShot` | مافیا {target} رو نشونه گرفت | night |
| `recap.act.finalShot` | {by} با شلیک نهایی، {target} رو نشونه گرفت | night |
| `recap.act.dizziness` | {by} با کارت گیجی، {target} رو گیج کرد | night, God only |
| `recap.act.save` | {by} هوای {target} رو داشت | night (Doctor, Dr. Lecter) |
| `recap.act.saveSelf` | {by} هوای خودش رو داشت | night |
| `recap.act.ask` | {by} دربارهٔ {target} پرسید؛ جوابش «{answer}» بود | night |
| `recap.act.shoot` | {by} به {target} شلیک کرد | night |
| `recap.act.mark` | {by} روی {target} علامت گذاشت | night |
| `recap.act.markSelf` | {by} روی خودش علامت گذاشت | night |
| `recap.act.silence` | {by} {target} رو ساکت کرد | night |
| `recap.act.buy` | {by} {target} رو خرید | night |
| `recap.act.sacrifice` | {by} خودش رو فدا کرد | night |
| `recap.act.inquiry` | {by} استعلام خواست | night |
| `recap.void` | گیج بود؛ اثری نداشت | after an act, God only |
| `recap.noEffect` | ولی اثری نداشت | after a Mayor call, God only |
| `recap.died` | {who} از بازی رفت | night |
| `recap.saved.doctor` | {who} زنده موند؛ دکتر نجاتش داد | night |
| `recap.saved.lecter` | {who} زنده موند؛ دکتر لکتر نجاتش داد | night |
| `recap.saved.shield` | {who} زنده موند؛ سپرش تیر رو گرفت و شکست | night |
| `recap.saved.sleepwalker` | {who} زنده موند؛ فداکاری خوابگرد شلیک رو بی‌اثر کرد | night |
| `recap.saved.god` | {who} زنده موند؛ خدا این‌طور تصمیم گرفت | night |
| `recap.challenge` | {who} چالش گرفت | day |
| `recap.defense` | رفتن دفاع: {names} | day |
| `recap.noDefense` | کسی به دفاع نرفت | day |
| `recap.stays` | {who} با رأی شهر موند | day |
| `recap.tie` | رأی‌ها مساوی شد: {names} | day |
| `recap.noElimination` | رأی‌گیری خروج کسی رو بیرون نکرد | day |
| `recap.out.vote` | {who} با رأی شهر بیرون رفت | day |
| `recap.out.mayor` | {who} با تصمیم شهردار بیرون رفت | day |
| `recap.out.lottery` | قرعهٔ مرگ به اسم {who} دراومد | day |
| `recap.out.other` | {who} از بازی بیرون رفت | any round |
| `recap.mayor.cancel` | شهردار رأی‌گیری امروز رو لغو کرد | day |
| `recap.mayor.eliminate` | شهردار تصمیم گرفت {target} رو بیرون کنه | day, God only |
| `recap.mayor.pass` | شهردار از قدرتش استفاده نکرد | day, God only |
| `recap.card.drew` | {who} کارت «{card}» رو کشید | day |
| `recap.card.greenPath` | مسیر سبز به {target} رسید | day |
| `recap.card.redCarpet` | فرش قرمز برای {target} پهن شد | day |
| `recap.card.right` | {who} نقش {target} رو درست حدس زد و برگشت به بازی | day |
| `recap.card.wrong` | {who} نقش {target} رو حدس زد، ولی اشتباه بود | day |
| `god.history.title` | بازی‌های قبلی | God create screen |
| `god.history.empty` | هنوز بازی‌ای تموم نشده؛ تاریخچه از اولین بازی شروع می‌شه. | God create screen |
| `god.history.players` | {n} بازیکن | history row |
| `god.history.date` | {day} {month} {year} | history row |
| `god.history.games` | {n} بازی | profile in the add-player sheet |
| `god.month.1`–`12` | فروردین، اردیبهشت، خرداد، تیر، مرداد، شهریور، مهر، آبان، آذر، دی، بهمن، اسفند | history date, one key each in order |
