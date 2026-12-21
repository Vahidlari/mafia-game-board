# S14 plan — Player and public day, cards and end (theme B)

## Summary
**What you get.** The day, as the room and each phone see it, in theme B:
- **Phone:** the header says «روز ۲», «صبح روز ۲», and at night a dim «شب ۲» (or «شب معارفه») on the dark screen.
  On your own turn you get a big arched ring: «نوبت توست», «وقت چالش توئه» or «نوبت دفاع توئه». It turns saffron
  in the last 10 s and the phone buzzes at zero where the phone allows it. While someone else talks: «نوبتِ علی».
  If you are silenced today, the phone tells you. When you draw a last-move card it flips on your phone only, with
  what to do. When you are out: the «you are out» line. At the end: your role, who won, and every role.
- **Laptop:** «روز ۲» with the stage («دور صحبت · ۸ نفر در بازی»), the speaker in the arched ring with his seat,
  the challenge panel, the queue, the roster; posted tallies; outcomes; a dark midday-sleep scene; the lottery
  cards flipping; the published card; the end scene of the winning side with every role. The dawn screen now
  says «صبح روز n». A phoneless player's timer is on the laptop like everyone's.

**What you do.** Approve decisions 2 to 9 and the string table. Decision 1 is settled: you chose (a), and S20
(commit `ae22ef9`) is built and verified. The M4 device session at the end of this step is the trial dress rehearsal (at least 8 people or several
phones, about an evening).

**Risky.** (1) The midday sleep is not in the server state; the laptop infers it (decision 4). (2) The lobby-to-win
e2e run is long in two browsers on 8 GB. (3) Timer agreement within 300 ms in e2e, and about 0.5 s on real phones
(fact 3).

**Changed since the first draft (after S20).** S14 now depends on S20. Decision 1 is no longer blocked. The laptop
draws the card whenever the view carries it, and test 11 checks S20's rule on screen. Prerequisites were re-checked
at `ae22ef9`. The check script's condition on test 11 is gone, and the Reported item about the card is closed.
Decisions 2 to 9 and the string table are unchanged.

**Decisions (my pick in bold).**
1. **Settled (you chose (a); S20 built it): the laptop shows the published card exactly when `view.card` is
   present.** Since S20 the public view carries `card` only by day, and only while today's draw is published. It is
   gone at night, in the morning and on later days, and stays on the end screen when the game ends by day. The
   client adds no stage condition and no memory of its own.
2. **Phone at night: a dim «شب n» in `night-ink` at the top of the dark screen, nothing else** (S19 decision 3,
   your request). The ux-spec says "no content, no light"; see Reported. Or: keep the night screen empty.
3. **The last-move card flips by itself once (≤ 600 ms) and stays face up** on the drawer's phone, with the card
   emblem, name, `todo_fa` and «فقط تو و خدا این کارت رو می‌بینید». After publishing: «خدا کارت رو اعلام کرد.»
   Or: press and hold like the role card (more private, one more thing to learn).
4. **Midday sleep on the laptop is inferred from the public view:** stage `defense`, empty queue, no timer and a
   published `defense` outcome with two or more players; and while a closed elimination vote is open. It shows
   a dark scene «خواب نیم‌روز». No server change. Or: a core step adds a `midday` flag (God's midday is a client
   state today, `god/Console.tsx`).
5. **Others' turn on the phone: «نوبتِ {name}» from `speaker`.** During a challenge that is the turn owner, not the
   challenger (the player view has no `challenged`). The mockup's «بعد از تو: لیلا» is dropped (no queue in the
   player view). No view change.
6. **New ring component, the netcheck `TimerRing` untouched** (God's netcheck uses it and `god/` is not owned):
   `shared/useRemaining.ts` (rAF from `TimerView` and the offset) and `themes/b/Ring.tsx` (arch, label, seat,
   `data-remaining-ms`, `data-last10`, `data-paused`). The colour has no transition, so the test reads it exactly.
7. **Numbers come from `dayNumber`/`nightNumber` only.** Board and Morning stop reading `n` (S19 open point).
   Night 0 is «شب معارفه». The introduction day shows «روز ۱» (the views do not say it is the intro day).
8. **Outcome lines are name chips plus a short text**, singular and plural apart («می‌ره دفاع» / «می‌رن دفاع»),
   like the morning items. This avoids S13's «علی می‌رن دفاع».
9. **End scene ≤ 4 s:** a soft scale-and-fade of the winner title, then the roster with every role emblem and
   name, the winners marked «برنده». Reduced motion: a plain fade. Recap stays in S17. Also in scope (handed by
   S13): the inquiry emblems on the laptop grow to 88 px with the role name under each.

## Prerequisites and traced facts (checked 2026-12-21)
- HEAD `ae22ef9`, tree clean apart from this draft. V(S13), V(S19) and V(S20): `**Verifier:** PASS`. M2 and M3 checks are
  done (S10, S11 verification). Armed: integrity, toolchain, offline, screenshots, strings-static,
  strings-rendered, rules-coverage, secrecy. S14's Rules line is "—"; `[R#]` tags in e2e titles are labels.
- `src/views/types.ts`: `PlayerView` has `dayNumber?`, `nightNumber?`, `me.ownRole`, `roster[].publicRole`
  (every role after the end), `speaker`, `timer` (own only; a long turn paused by a challenge comes as
  `resumes`), `card {card, published}` (today's draw, day only), `morning`, `ended`. `PublicView` has
  `dayNumber`, `nightNumber`, `day {stage, speaker, challenged, queue, vote}`, `timer`, `tally` (posted only;
  the engine refuses to post a closed vote, `voteClosed`), `outcome`, `lottery {tied, picks}` (never `redIndex`),
  `card`, `ended`. A timer that elapses is removed (`elapseTimer`).
- S20 (`src/views/public.ts`, re-read at `ae22ef9`): `card` is set only when `phase === 'day'` and
  `todaysDraw(game)?.published`. The engine still keeps `published.card` all game, and only the God view sees that
  record. S20 changed nothing else in `src/views/`, and no field types; the player view is unchanged.
- Client today: player `Home.tsx` has no day title; public `Board.tsx` titles by `n`, `Morning.tsx` says «صبح».
  `TimerRing` has the fixed label «تایمر آزمایشی». God's `day/Clock.tsx` carries `[data-clock][data-remaining-ms]`.
  `shared/ui/CardArt.tsx` exists (S13). `content.ts` has `cardName`, `cardEffect`, `cardTodo`; `cards.json` also
  has `publish_fa` (no accessor yet). `tests/e2e/fixtures.ts` has `endEstimate` and `visibleText`.
- Narration for God exists (`elim.*`, `end.*`, `middaySleep`, `lotteryStart`); the laptop uses its own lines.

**Owned paths:** `src/client/player/`, `src/client/public/`, `src/client/themes/b/`, `src/client/shared/` (not
`src/client/shared/net/`; S14.sh checks it), `src/client/fa.json`, `tests/e2e/`, `tests/shots/`,
`tests/fixtures/games/`

No gate changes. No new npm dependency. No change to the engine, views, protocol, server, content, assets, God
console or themes A and C.

## Files and interfaces
- `shared/useRemaining.ts`: `useRemaining(timer?: TimerView, offsetMs)` → `{ left, paused, last10 }` on rAF.
- `shared/content.ts`: add `cardPublic(id)` → `publish_fa`.
- `shared/phaseTitle.ts`: `phaseTitle(view)` → `phase.*` text from `ended`, `phase`, `dayNumber`, `nightNumber`
  (night 0 → `phase.introNight`; morning → `phase.morningOf` with `dayNumber`).
- `themes/b/Ring.tsx`: arched ring (props: timer, offsetMs, size `phone|tv`, label, who?, seat?). Vibration lives
  in `player/useBuzz.ts`: `navigator.vibrate?.(400)` once when the own running timer's `left` crosses 0.
- `themes/b/player/`: `Home.tsx` (header title from `phaseTitle`), `Turn.tsx` (own timer, kinds, waiting, silent
  defense), `Speaking.tsx` (others' turn line, silenced-today line), `LastMove.tsx` (flip, decision 3), `End.tsx`,
  `Night.tsx` (dim number, decision 2). `player/PlayerApp.tsx` picks: night → Night; ended → End; own timer →
  Turn; card → LastMove over Home; else Home.
- `themes/b/public/`: `Day.tsx` (header, ring, challenge panel, queue, roster with `data-alive`, `data-speaking`),
  `Vote.tsx` (vote banner, posted tally `data-tally`), `Outcome.tsx`, `Midday.tsx` (decision 4), `Lottery.tsx`
  (cards `data-card=n`, `data-red` / `data-safe` after the flip; paper picks by name), `PublishedCard.tsx`
  (`CardArt`, name, `cardPublic`; drawn whenever `view.card` is set, decision 1), `End.tsx`, `Morning.tsx` («صبح روز n», inquiry 88 px with names).
  `public/PublicApp.tsx` routes ended → End, day → Day. Exactly one `[data-remaining-ms]` per page.
- `themes/b/b.css`: logical properties only; `[data-last10]` stroke `#f3a542`, otherwise `#36c2b7`; no
  transition on the stroke colour; `prefers-reduced-motion` fades.
- Fixtures (`build.ts` adds `S14_FIXTURES`; earlier JSONs byte-identical): `dayTimer` (dayTen's day, p3's long
  turn paused with 11 000 ms left), `simpleSix` (6 seated players, 2 Simple mafia, deck off, setup confirmed, one
  phoneless).
- Specs: `player-day.spec.ts`, `public-day.spec.ts`, `day-end.spec.ts`, `simple-game.spec.ts`, helpers
  `s14-helpers.ts`. Shot states in `tests/shots/states/{player,public}.ts`.

## Tests first (tag `@S14`; each seen failing before the code)
1. `[UX9] the phone header reads «روز ۲» by day, «صبح روز ۲» in the morning, «شب ۲» at night and «شب معارفه» on night 0; the laptop dawn reads «صبح روز ۲»`
2. `[A5] the remaining time on the speaker's phone, God's console and the laptop agree within 300 ms` (`endEstimate` on each; also after pause, +15 s and a reload of the phone)
3. `[UX4] the ring turns saffron at 10 s: turquoise at 11 s, saffron at 9 s` (`dayTimer`, computed `stroke` read paused at 11 s, then resumed until `data-remaining-ms` ≤ 9 300)
4. `[UX4] the phone vibrates once when its own timer reaches zero` (`navigator.vibrate` stubbed by an init script)
5. `[R26] during a challenge the challenger's phone shows «وقت چالش توئه», the speaker's phone shows his turn waiting, others show «نوبتِ» the speaker; the laptop shows the challenge panel`
6. `[R25] a silenced player's phone says so; in defense his ring runs with «امروز ساکتی؛ این وقت بی‌حرف می‌گذره.»`
7. `[R24] an open accusation tally reaches the laptop only after God posts it; a closed vote never shows counts, only its outcome`
8. `[R27] with two in defense the laptop shows the midday scene after the last defense and during the closed vote; it ends with the outcome`
9. `[R23] the laptop shows one face-down card per tied player, flips each called number, and exactly one is red`
10. `[R16] only the drawer's phone shows the card before God publishes it; after publishing the laptop shows its name and text; other phones never show it`
11. `[R16] the laptop shows a published card only on its day: not before God publishes it, gone at night, in the next morning and the next day; a new draw stays hidden until God publishes it`
12. `[R20] after a right Beautiful Mind guess the named player's role is a tag on every phone and the laptop`
13. `[UX8] a phoneless player's timer is on the laptop with his name and seat`
14. `[R34] an eliminated player's phone shows «این بازی برای تو تموم شد…» and the roster, and no more roles than before`
15. `[UX1] after «پایان بازی» the laptop plays the end scene of the winners and every page shows every role; each phone shows its own role and the winners`
16. `[R32] a game with only Simple citizens and Simple mafia runs from lobby to the citizens' win` (God in the browser, 2 browser phones, 3 Node phones, 1 phoneless; deck off; the test learns the mafia from the phones' own roles)
17. `[SECRECY:player] from dealing to before the end no phone's DOM holds a role name other than its own and the public ones, nor a card it did not draw before publishing`
18. `[SECRECY:public] from dealing to before the end the laptop's DOM holds no role name except public ones, no closed-vote count and no unpublished card`

## `scripts/checks/S14.sh` (frame of `S13.sh`; toolchain already ran typecheck, lint, vitest)
1. `npm run build`; `caffeinate -d -i -u npm run e2e -- --grep @S14`; every title above, as a literal list,
   passed in Chromium and WebKit.
2. Every `t('…')` and `k="…"` in `src/client/` exists in `fa.json`; `data-latin` is only `name` or `address`.
3. `fa.json` holds the rows below text for text; every key at the base commit is unchanged.
4. Unchanged since the base commit: `src/client/shared/net/`, `src/client/god/`, `src/client/themes/{a,c}/`,
   `src/client/shared/TimerRing.tsx`, `src/engine/`, `src/views/`, `src/protocol/`, `src/server/`, `content/`,
   `assets/`, and every earlier fixture JSON.
5. Shots exist: `player-phone-{day-turn,day-last10,day-other,day-silenced,card,card-published,out,end,night}` and
   `public-tv-{day-speaking,day-challenge,day-tally,day-outcome,midday,lottery,lottery-flipped,card,end,dawn}`.
6. `visible-text.json`: no role `name_fa` in the day, card, out, midday and lottery shots except the shot's public
   roles; every role of the game in `player-phone-end` and `public-tv-end`; `public-tv-dawn` contains «صبح روز».
7. `src/client/themes/b/public/` and `player/` never read `view.n` or `day.n` (grep).
8. Logical CSS only, no `Intl` digits, no `confirm(`/`alert(`/`prompt(`.

## Persian strings (`src/client/fa.json`)
Reused: `phase.day`, `phase.dealt`, `phase.ended`, `player.seat`, `player.out`, `player.roster.*`, `timer.paused`,
`side.*`. `{name}` is rendered as `<Name>`; numbers become Persian digits.

| Key | Persian text | Shown |
|---|---|---|
| `phase.morningOf` / `phase.night` / `phase.introNight` | صبح روز {n} / شب {n} / شب معارفه | phone header, phone night, laptop dawn |
| `player.turn.long` / `.challenge` / `.defense` | نوبت توست / وقت چالش توئه / نوبت دفاع توئه | own ring title |
| `player.turn.hint` | چالش رو با صدای بلند بده؛ خدا ثبتش می‌کنه. | own long turn |
| `player.turn.waiting` | نوبتت نگه داشته شده؛ بعد از چالش ادامه می‌دی. | own turn paused by a challenge |
| `player.turn.silent` | امروز ساکتی؛ این وقت بی‌حرف می‌گذره. | silenced in defense |
| `player.turn.over` | وقتت تموم شد! | own ring at zero |
| `player.speaking` | نوبتِ {name} | someone else's turn |
| `player.silenced` | امروز ساکتی؛ نوبت حرف نداری، ولی رأی می‌دی. | silenced today |
| `player.lastMove.title` / `.secret` / `.published` | کارت حرکت آخرت / فقط تو و خدا این کارت رو می‌بینید. / خدا کارت رو برای همه اعلام کرد. | card on the drawer's phone |
| `player.end.won` / `.lost` | بردی! دمت گرم. / این دست رو باختی؛ دست بعد جبران کن! | phone end |
| `player.end.mine` | نقش تو | phone end |
| `end.citizens` / `end.mafia` | شهروندان بردن! / مافیا بردن! | phone and laptop end |
| `end.roles` / `end.winner` | نقش همه / برنده | end roster |
| `public.end.citizens` / `public.end.mafia` | شهر پاک شد؛ آفرین به شهروندا! / شهر افتاد دست مافیا؛ دست مریزاد مافیا! | laptop end scene line |
| `public.stage.speaking` / `.accusation` / `.defense` | دور صحبت / رأی‌گیری دفاع / دفاع | laptop header |
| `public.stage.elimination` / `.lottery` / `.over` | رأی‌گیری خروج / قرعهٔ مرگ / آخر روز | laptop header |
| `public.alive` | {n} نفر در بازی | laptop header |
| `public.timer.long` / `.challenge` / `.defense` | نوبت اصلی / چالش / دفاع | under the ring |
| `public.day.idle` | یه لحظه؛ خدا نفر بعدی رو صدا می‌زنه. | ring with no timer |
| `public.challenge.title` / `.during` | چالش / توی نوبت {name} | challenge panel |
| `public.queue` | نوبت‌های بعد | queue panel |
| `public.vote.open` / `.closed` | دست‌ها بالا؛ خدا داره می‌شمره. / چشم‌ها بسته؛ فقط خدا دست‌ها رو می‌بینه. | vote banner |
| `public.tally.title` / `.votes` | آرای شمرده‌شده / {n} رأی | posted tally |
| `public.outcome.defenseOne` / `.defenseMany` / `.nobody` | می‌ره دفاع / می‌رن دفاع / امروز کسی به دفاع نرفت. | outcome |
| `public.outcome.eliminated` / `.stays` / `.tie` | با رأی شهر بیرون رفت. / رأی کافی نیاورد و موند. / رأی‌ها مساوی شد؛ می‌ریم سراغ قرعه. | outcome |
| `public.outcome.mayorEliminated` / `.mayorCancel` | به تصمیم شهردار بیرون رفت. / به تصمیم شهردار، امروز کسی بیرون نمی‌ره. | outcome |
| `public.midday.title` / `.line` | خواب نیم‌روز / چشم‌ها بسته، سرها پایین؛ شهر یه چرت کوتاه می‌زنه. | midday scene |
| `public.lottery.title` / `.hint` | قرعهٔ مرگ / هر کی یه شماره بگه؛ یکی از کارت‌ها قرمزه. | lottery |
| `public.lottery.red` / `.safe` / `.paper` | قرمز / سالم / با کارت کاغذی | lottery cards |
| `public.lottery.out` | کارت قرمز بهش رسید و بیرون رفت. | lottery result |
| `public.card.title` | کارت حرکت آخر | published card |

## Reported, not adapted
- **Published card never cleared:** settled by S20 for the public view (decision 1). The engine's record stays all
  game (S20 open point: a later engine step).
- **ux-spec "Player phone → Night: no content, no light"** against the plan's "night by night" header and S19
  decision 3. Decision 2 follows your S19 request; the ux-spec line needs a `/tweak` if you keep it.
- **ux-spec "Public screen: midday sleep scene"** has no server state; decision 4 infers it. If God skips the midday
  screen, the laptop still shows the scene until the vote outcome.
- **Player view gaps:** no `challenged`, queue or stage; mockup «بعد از تو» dropped (decision 5). No intro-day flag
  in either view: the introduction day reads «روز ۱» (decision 7).
- **Architecture "Audience filtering"** still says a night phone gets "nothing more" (S19 open point; `/tweak`).
- **Not S14's:** the avatar picker columns (S13 hand-off; `/tweak`); the God outcome line «علی می‌رن دفاع»
  (`god/`, `/tweak`); the timer early-end command (core).

## M4 device session (human check, after the build)
A full game on theme B with at least 8 people (or the user with several phones), lobby to end: iPhone and Android
phones, God on a phone, laptop as the public screen on the real Wi-Fi. Check: three screens' countdowns agree
within about 0.5 s (fact 3); colour change and buzz at the end of an own turn; lock and unlock phones mid-day;
restart the server once mid-day; a card flip on the drawer's phone only; the end scene and every role. Compare the
WebKit shots with an iPhone (fact 8). Write what felt slow or confusing; small points go to `/tweak`.
