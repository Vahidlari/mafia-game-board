# S13 plan — God day console

## Summary
**What you get.** God runs the whole day from his phone, one hand, with hints he can ignore:
- **Speaking:** the start seat (S11's picker), then «شروع با …». One tile per living player in seat order from the
  start seat, with a small avatar and icons for spoke, challenge taken and silenced. «بعدی: …» starts the next timer
  and names the one after. Pause, «۱۵ ثانیه بیشتر». The timer icon on a tile starts a challenge; the
  long turn waits and comes back with the same time. A greyed icon says why when tapped.
- **Votes:** a counter per player (− n +), the live threshold («۵ رأی از ۹ نفر لازمه»), a voter strip (in defense =
  not voting; the dizzy voter has a plain dot, no words), «علنی / چشم‌بسته», «آرا رو روی لپ‌تاپ نشون بده», the
  sum warning, and the outcome as one «تأیید نتیجه» tap.
- **Defense, midday, Mayor, lottery:** defense timers in seat order (Red Carpet player tagged). With two or more,
  «خواب نیم‌روز»: a dark screen for the Mayor's call, then the eyes-closed vote. Tie: the death lottery (app
  cards or paper cards).
- **End of day:** the narrator line, the last-move card (draw, the drawer's choice, publish), «شب کن». The win
  banner (S11) stays on top and never blocks. After «پایان بازی»: winners and every role.
- **Eye:** hold the eye in the top bar (day and morning) to see roles and secret state; let go and it is gone.
- **Avatars:** new shots show the portrait avatars in the lobby on God's phone, the laptop and a phone.

**What you do.** Approve decisions 1 to 10 and the string table.
**The M2 device check (S10) is still pending** (you deferred it on 2026-12-20). The M3 device session (S11, the
device part of S12) is pending too. D13 says M4 starts after both, unless you waive them. Can you do them now, or
should I ask again at S14?

**Risky.** (1) The biggest God step: about 10 new screens and 17 browser tests, run in two browsers on 8 GB.
(2) The timer tests compare times on screen, and WebKit needs the display awake. (3) Decision 3 departs from
the wording of R20 example 2.

**Decisions (my pick in bold; the simplest that keeps God in charge).**
1. **Fast mode during play is a switch in the menu, stored on God's phone for this game and starting from the
   setup value.** The engine refuses `changeSettings` after dealing (S11 report). Fast mode only drives the
   night console, so a device setting is enough. Rejected: an engine change (a core step).
2. **Midday sleep is a dark screen, like the night (everyone's eyes are shut).** It shows the Mayor holder's name,
   the engine chips (`mayorCall`, and `mayorNoEffect` or `mayorDizzy` when the call is fake), one tile per
   defendant ("he pointed at"), «رأی‌گیری رو لغو کرد» and «کاری نکرد». Rejected: an empty screen where God holds
   the eye.
3. **Beautiful Mind role picker: every role in the game, all alike.** For a mafia drawer, the engine refuses a
   mafia role with the toast «این نقش رو نمی‌شه حدس زد». A list of citizen roles only (R20 ex. 2 read literally)
   would tell anyone glancing at God's phone that the drawer is mafia (UX6). See Reported.
4. **Challenges never block on advice.** A greyed icon (`disabled.*` from `dayTiles`) can still be tapped: it
   sends nothing and shows its reason in the hint panel. A player who already spoke has an amber dot: the tap
   starts the challenge at once and the panel shows `chip.challengeAfterSpoke`.
5. **Each counter tap is saved at once (`setVoteCounts`).** The engine's outcome and «تأیید نتیجه» stay at the
   bottom. «آرا رو روی لپ‌تاپ نشون بده» shows only for open votes. Switching open/closed re-opens the vote (the
   engine clears the counts), so the toggle shows only while no count is entered.
6. **Hold to undo (1.5 s) is added for:** `callNight`, `postTally`, `applyVote`, `callMayor`, `pickLottery`,
   `drawCard`, `publishCard` and `endGame`. A plain tap undoes speakers, challenges, timers, opening a vote,
   counts, the shuffle and the card choice. This also closes S11's open point that undoing a called night needed
   no hold.
7. **Eye: press and hold in the top bar, by day and in the morning.** The night overview sheet is mounted only while
   held, with a by-day chip «امروز گیجه». At night the S11 overview button stays.
8. **Day tiles show the player's avatar (28 px).** On dark screens (night, midday) `.avatar__img` is dimmed to 60 %
   (S12 hand-off 6).
9. **Event log:** night-choice rows show the night only, with no step number (S11 open point: a step number
   hints at the role). Day events get plain labels with no names or roles.
10. **«شب کن»** is the primary button at the end of the day and on the introduction day. By day it is also in the
    menu, so God can cut a day short (the engine allows it, except during an unfinished lottery). Not built: a
    player leaving the table (`eliminate` with cause `other`).

## Prerequisites and traced facts (checked 2026-12-20)
- HEAD `06845c1`, tree clean, no `plans/ACTIVE`. V(S11): `**Verifier:** PASS`. H(S12): `**Human check:** done`
  (art part). Armed checks: integrity, toolchain, offline, screenshots, strings-static, strings-rendered,
  rules-coverage, secrecy (T7, T11 unchanged). S13's Rules line is "—": the R16 to R27 examples are engine tests
  (S6, S7). The e2e tests below carry the `[R#]` tag of the rule they show on screen.
- **Engine (read only, from `src/engine/index.ts`):** `dayTiles`, `speakingOrder`, `nextSpeaker`, `defenseOrder`,
  `voteSheet` (rows, needed, notEligible, uncounted, sum, outcome, notes), `thresholds`, `mayorCall`,
  `dayPowerHolder`, `cardOffer`, `cardPending`, `nextCard`, `todaysDraw`, `dizzyToday`, `silencedToday`.
  `callNight` is refused `cardPending` until the card is done; `endGame` works whenever `winHint` is set;
  `CardPublished` re-runs the win check, so a right guess can clear the hint (R3 ex. 3).
- **Server:** undo removes the last command, `GameEnded` included. An ended game is not reloaded after a restart.
- **Client now:** phase `day` and ended games fall through to «این صفحه هنوز آماده نیست.» (`Console.tsx`). Already
  there: `WinBanner`, `HoldButton` (1.5 s), `UndoToast` with `HOLD_COMMANDS`, `EventLog` with `HOLD_EVENTS`, night
  `Overview`, `StartSeat`, `NarrationLine`, and `Avatar`/`Emblem` in `shared/ui/`. No card-art component exists.
  `t()` turns number params into Persian digits.
- **fa.json** lacks `disabled.{speakerGranted,challengeTaken,silencedToday,isSpeaker}`, `chip.{threshold … mayorNoEffect}`
  (S6 table) and `chip.mayorDizzy` (S7). S13 copies them exactly. The day narration exists: `middaySleep`,
  `lotteryStart`, `elim.*`, `cardDraw`, `end.*`.
- **Handed to S13:** S12 skips `[UX11] with no art the role card shows the fallback frame…` by name
  (`tests/e2e/player-card.spec.ts:44`), and S13 replaces it. S12 also asks for shots with portrait avatars and a
  shot of the reference role list. S11 hands over fast mode, the NightCalled hold and the God end screen.

**Owned paths:** `src/client/god/`, `src/client/shared/` (not `src/client/shared/net/`; S13.sh checks it), `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`

No gate changes. No new npm dependency. No change to the engine, views, server, content, assets, player, public or themes.

## Files and interfaces
- **`god/Console.tsx`:** phase `day` → `day/Day.tsx`; `game.ended` → `End.tsx`. The eye goes in the top bar by day
  and in the morning. `data-night` is also set while the midday screen is open (`useMidday` state lifted here).
  The clock offset is passed down from `snapshot.offsetMs`.
- **`god/day/`:** `Day.tsx` (screen by `day.stage`; intro day = speaking only); `Speaking.tsx`; `Tile.tsx` (seat,
  `Avatar`, `<Name>`, icons, public role tag, challenge icon with `aria-disabled` and `data-reason`); `Clock.tsx`
  (compact ring from `game.timer` and `remainingMs`; `data-remaining-ms`, `data-paused`, `data-last10`; shows the
  waiting long turn during a challenge); `Vote.tsx` with `Counter.tsx` and `Voters.tsx`; `Defense.tsx`;
  `Midday.tsx`; `Lottery.tsx` (cards `data-card=n`, `data-red` after the flip; the caller is the first tied player
  without a pick, tap another to switch; paper path); `Over.tsx` (narration `elim.*`) with `LastMove.tsx` (draw,
  card art and text, player and role pickers, publish, result).
- **`god/Eye.tsx`:** pointer and Space hold; renders `Overview` only while held. `night/Overview.tsx` gains a
  `day` mode (chip `god.overview.dizzyToday` from `dizzyToday`).
- **`god/End.tsx`:** narration `end.citizens|mafia`, winners, every player in seat order with emblem, role name
  and «بیرون».
- **`god/fast.ts`:** `useFastMode(game)` → `[on, toggle]`, stored in `localStorage` under the game id.
  `night/Step.tsx` reads it in place of `settings.fastMode`. `Menu.tsx` gets the switch and, by day, «شب کن».
- **`god/undo.ts`** (decision 6); **`EventLog.tsx`** (decision 9); **`Ribbon.tsx`:** day stage label (`god.stage.*`).
- **`god/god.css`:** day layouts, avatar dimming under `html[data-night]`, no white (S11 rule).
- **`shared/ui/CardArt.tsx`:** a card emblem from `artUrl('cards', id)`, masked like `Emblem`, with the card name.
  The fallback is the name in a frame. S14 reuses it.
- **Tests:**
  - `tests/fixtures/games/build.ts` adds `S13_FIXTURES`; the earlier JSONs stay byte-identical:
    - `lobbyAvatars`: 12 players, 10 portrait and 2 drawn `set:` avatars, one with none.
    - `dayTen`: day 2, 10 players with the Mayor and Psychiatrist, one silenced, a Dizziness draw from day 1 → one
      dizzy player, Beautiful Mind left in the deck.
  - Shot states in `tests/shots/states/{god,public,player}.ts` (`ctx.ts` accepts the names); e2e specs
    `god-day.spec.ts`, `god-day-vote.spec.ts`, `god-day-end.spec.ts`, helpers `s13-helpers.ts`.

## Tests first (tag `@S13`; each seen failing before the code)
1. `[UX14] every key the engine exports (refusal, warning, registration, disabled, fake, chip, line, outcome) has Persian text in fa.json` (browserless)
2. `[R26] the round runs clockwise from the start seat, skips the silenced player with his chip, and Next names the following speaker`
3. `[R26] a challenge pauses the long turn and it resumes with the same remaining time on screen; the icons then give the speaker-granted, challenge-taken, is-speaker and silenced reasons and send nothing`
4. `[R26] pause and «۱۵ ثانیه بیشتر» change the timer on God's screen`
5. `[R21] with 9 living the sheet reads «۵ رأی از ۹ نفر لازمه»; 5 hands send a player to defense, 4 do not; one Apply sends two to defense`
6. `[R27] with the Mayor in defense the midday screen is dark, names the Mayor and shows the no-effect chip; «کاری نکرد» opens the eyes-closed vote`
7. `[R22] with 7 eligible voters, 3 and 3 entered shows «۶ رأی از ۷ وارد شده» and the tie; Apply starts the lottery`
8. `[R23] app cards: shuffle, tap the called numbers until the red one; exactly one player is out` · `[R23] paper cards: God taps the player who drew red`
9. `[R3] a vote that reaches a win shows the banner before any card; God draws Beautiful Mind, guesses right, publishes, the drawer is back and the banner is gone` (R20 ex. 1)
10. `[R20] the role picker lists every role in the game for any drawer; a mafia role for a mafia drawer is refused with «این نقش رو نمی‌شه حدس زد»`
11. `[UX1] holding «پایان بازی» ends the game; God's console shows the winners and every role`
12. `[UX6] no role name or secret-state word is in the DOM of the speaking, vote, defense, lottery and day-end screens; the dizzy voter has only a dot; holding the eye shows the roles and «امروز گیجه», and letting go removes them`
    - Allowed: public roles and the Beautiful Mind role picker while open.
    - Secret-state words: the texts of `god.overview.*`, `disabled.selfSaveUsed|citizenMarkUsed|mafiaMarkUsed`, `fake.*`,
      `chip.mayorNoEffect|mayorDizzy`.
13. `[UX5] undoing an applied vote or a called night needs the 1.5 s hold and a short press does nothing; a speaker start undoes with one tap`
14. `[UX5] night-choice rows in the event log carry no step number`
15. `[F2] fast mode switched on from the menu during the day advances the next night's steps`
16. `[SECRECY:public] through a whole day the public page holds no role name except public roles, and nothing of the Mayor call, the dizzy voter or the card's choice before publishing`
17. `[SECRECY:player] through a whole day no phone holds a role name other than its own and the public ones`
18. `[UX11] with art the role card shows the role's emblem and its name` (replaces the S10 test in `player-card.spec.ts`; the S10 title is removed)

## `scripts/checks/S13.sh` (frame of `S11.sh`; toolchain already ran typecheck, lint and vitest)
1. `npm run build`, then `caffeinate -d -i -u npm run e2e -- --grep @S13`. Every title above, as a literal list,
   passed in Chromium and WebKit (test 1 needs at least one run).
2. Every `t('…')`, `k="…"` and `titleKey` in `src/client/` exists in `fa.json`. `data-latin` is only `name` or
   `address`.
3. `fa.json` holds these rows text for text: the table below, the S6 rows (`disabled.*` four, `chip.threshold` to
   `chip.mayorNoEffect`) and `chip.mayorDizzy`. Every key present at the base commit is unchanged.
4. Unchanged since the base commit: `src/client/shared/net/`, `src/client/{player,public,themes}/`, `src/engine/`,
   `src/views/`, `src/protocol/`, `src/server/`, `content/`, `assets/`, and every earlier fixture JSON.
5. These shots exist: `god-phone-day-{start,speaking,challenge,accusation,defense,midday,elimination,lottery,card,over,eye}`,
   `god-phone-end`, `god-phone-lobby-avatars`, `public-tv-lobby-avatars`, `player-phone-lobby-avatars`,
   `player-phone-reference-roles`.
6. `visible-text.json`: no `name_fa` in `god-phone-day-{start,speaking,challenge,accusation,defense,elimination,lottery,over}`
   or the three `*-lobby-avatars`; at least one in `god-phone-day-eye` and `-midday`; every role of its game in
   `god-phone-end`; all 14 in `player-phone-reference-roles`.
7. `tests/e2e/` no longer contains "with no art the role card shows the fallback frame".
8. In `src/client/`: logical CSS only, no `Intl` digits, no `confirm(`/`alert(`/`prompt(`. `god.css` has no
   `#fff`, `#ffffff` or `white`.

## Persian strings (`src/client/fa.json`)
Copied unchanged: the S6 and S7 rows named in check 3. Reused: `god.setup.fast`, `god.setup.fastHint`, `common.on`,
`common.off`, `god.night.out`, `god.phase.ended`, `god.win.*`, `god.holdUndo`, `refusal.*`.
`{name}`/`{names}` are rendered as `<Name>`.

| Key | Persian text | Shown |
|---|---|---|
| `god.stage.speaking` / `.accusation` / `.defense` | صحبت‌ها / رأی‌گیری دفاع / دفاع | ribbon by day |
| `god.stage.elimination` / `.lottery` / `.over` / `.intro` | رأی‌گیری خروج / قرعهٔ مرگ / آخر روز / روز معارفه | ribbon by day |
| `god.day.start` / `god.day.next` / `god.day.after` | شروع با {name} / بعدی: {name} / بعدش: {name} | primary / preview |
| `god.day.allSpoke` | همه حرفشون رو زدن. | end of the round |
| `god.day.toVote` | شروع رأی‌گیری دفاع | primary after the round, secondary before |
| `god.day.introHint` | روز معارفه‌ست: فقط معرفی و چالش؛ رأی‌گیری نداریم. | introduction day |
| `god.day.pause` / `god.day.resume` | مکث / ادامه | timer |
| `god.day.extend` | ۱۵ ثانیه بیشتر | timer |
| `god.day.challenge` / `god.day.challengeOf` | چالش / چالشِ {name} | tile icon / above the timer |
| `god.day.waiting` | نوبت {name} نگه داشته شده | under a challenge timer |
| `god.day.spoke` / `god.day.took` / `god.day.silenced` | حرفش رو زده / چالش گرفته / ساکت | tile icons |
| `god.day.night` | شب کن | end of day, menu by day |
| `god.vote.open` / `god.vote.closed` | علنی / چشم‌بسته | vote toggle |
| `god.vote.count` | دست‌های بالا رو بشمر و عددش رو بزن. | vote sheet |
| `god.vote.voters` | رأی‌دهنده‌ها | voter strip |
| `god.vote.post` / `god.vote.posted` | آرا رو روی لپ‌تاپ نشون بده / آرا روی لپ‌تاپه | open votes |
| `god.vote.apply` | تأیید نتیجه | primary |
| `god.vote.toDefense` / `god.vote.nobody` | {names} می‌رن دفاع / کسی دفاع نمی‌ره | outcome line |
| `god.vote.out` / `god.vote.stays` / `god.vote.tie` | {name} بیرون می‌ره / {name} می‌مونه / مساوی شد: {names} | outcome line |
| `god.defense.next` / `god.defense.card` | دفاع {name} / با کارت فرش قرمز | primary / defendant tag |
| `god.defense.midday` / `god.defense.toVote` | خواب نیم‌روز / شروع رأی‌گیری خروج | primary |
| `god.mayor.holder` / `god.mayor.pick` | شهردار: {name} / اگه به کسی اشاره کرد، همون رو بزن: | midday (dark) |
| `god.mayor.cancel` / `god.mayor.pass` | رأی‌گیری رو لغو کرد / کاری نکرد | midday buttons |
| `god.lottery.shuffle` / `god.lottery.paper` | کارت‌ها رو بُر بزن / کارت کاغذی داریم | lottery |
| `god.lottery.paperHint` / `god.lottery.call` | هر کی کارت قرمز کشید رو بزن. / {name} یه شماره بگه؛ همون رو بزن. | lottery |
| `god.lottery.red` / `god.lottery.safe` | قرمز / سالم | flipped card |
| `god.card.draw` / `god.card.none` | کارت حرکت آخر رو بکش / کارتی توی دسته نمونده. | end of day |
| `god.card.of` / `god.card.atNight` | کارتِ {name} / انتخاب این کارت اول شب انجام می‌شه. | card panel |
| `god.card.pickPlayer` / `god.card.pickRole` | کسی که گفت رو بزن. / نقشی که گفت رو بزن. | card choice |
| `god.card.publish` / `god.card.published` | کارت رو اعلام کن / کارت اعلام شد | card panel |
| `god.card.back` / `god.card.wrong` | {name} برگشت به بازی. / حدسش درست نبود. | after publishing |
| `god.eye` / `god.overview.dizzyToday` | نقش‌ها (نگه دار) / امروز گیجه | top bar / eye sheet |
| `god.end.citizens` / `god.end.mafia` / `god.end.roles` | شهروندان بردن! / مافیا بردن! / نقش همه | end screen |
| `god.end.close` | هر وقت خواستی، از «منو» بازی رو ببند. | end screen |
| `god.event.SpeakerStarted` / `.ChallengeStarted` | نوبت صحبت شروع شد / چالش شروع شد | log |
| `god.event.TimerPaused` / `.TimerResumed` / `.TimerExtended` / `.TimerElapsed` | تایمر مکث کرد / تایمر دوباره راه افتاد / وقت اضافه شد / وقت تموم شد | log |
| `god.event.VoteOpened` / `.VoteCountsSet` / `.VoteApplied` / `.TallyPosted` | رأی‌گیری باز شد / تعداد رأی ثبت شد / نتیجهٔ رأی اعمال شد / آرا نشون داده شد | log |
| `god.event.MayorCalled` / `.LotteryShuffled` / `.LotteryPicked` | خواب نیم‌روز تموم شد / کارت‌های قرعه بُر خورد / یه کارت قرعه رو شد | log |
| `god.event.Eliminated` / `.CardDrawn` / `.CardChoiceSet` | یه نفر بیرون رفت / کارت حرکت آخر کشیده شد / انتخاب کارت ثبت شد | log |
| `god.event.CardPublished` / `.GameEnded` | کارت اعلام شد / بازی تموم شد | log |

## Reported, not adapted
- **Gates (D13):** M4 starts while the M2 device check (H(S10)) and the M3 device session are pending. You allowed
  S11 to S13 to start this way. I will ask again at S14.
- **R20 ex. 2 against UX6** (decision 3): "only citizen-side roles are offered" makes a mafia drawer visible on God's
  screen. The engine still offers only those roles. Please confirm, or re-word R20 ex. 2 as "only those are accepted".
- **Acceptance "no role name on a day screen":** decision 2 treats midday sleep as an eyes-shut screen that shows
  the Mayor's name. Two more exceptions: the Beautiful Mind role picker (the roles are said aloud) and the
  `elim.mayor*` narrator lines (R27's public "by the Mayor's decision").
- **Fast mode during play:** settled in the client (decision 1). The ux-spec F1 still lists it under setup only.
- **`scripts/checks/S10.sh`** names the replaced test title. Re-verifying S10 would fail unless its title list
  changes (a gate change, not made here). S12.sh's `--grep-invert` stays harmless.
- **Not S13's paths:** the day number on the dawn screen and phone (`src/views`: S14 or core); the avatar picker
  columns (`player/`: `/tweak` or S14); the laptop inquiry emblem size (S14); paper cards with registration skipped
  on night 1 (the engine refuses `startDay`, the morning has no registration tiles: `/tweak` or core).
- **Left open from S11 and S12:** the night step still scrolls at 390x664; the who-wakes wording and the minaret
  line; `hushed` resembles the psychiatrist emblem; emblem detail at 48 px; English captions on the role portraits
  (`assets/portraits/`, unused); the title of S12's art test 5.

## Changed after approval
- The user dropped «تمومش کن» (round 1). No God command ends a timer early (the server refuses `timerElapsed` from
  God, S8 decision 10). Removed: the button, the key `god.day.endTurn`, its string-table row, and the last step of
  test 4 (retitled: pause and «۱۵ ثانیه بیشتر» change the timer). Pause and extend stay. This is a requested change,
  not a weakened test.
- Open point: no early-end command for timers (engine has none).
