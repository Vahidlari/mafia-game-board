# S11 plan — Night and morning screens

## Summary
**What you get.** God runs every night from his phone in the dark, and the laptop plays the night and the morning.
- **God, at night** (near-black, no white): one step per screen. The narrator line, who wakes (name, seat, role),
  the target tiles in seat order, «بدون اقدام» (or «بدون شلیک» for the mafia), «بعدی». Greyed tiles say why. A tap
  on a tile shows its advisor hint (for example the Die-hard's shield). The Detective's answer is shown large. Fake
  wakes say so and show a 5 to 9 s pause bar. «نگاه کلی» lists every player with role and state.
- **Resolution:** each outcome with its reason. Tap a line to flip it (dies/lives, …), then «تأیید شب».
- **Morning:** the items in order (end of night, the dead, the silenced, the bought, the inquiry), one tap each,
  each with the line to read aloud. Then the start seats for the day. An Insomnia night goes straight there.
- **Win:** a banner with the winning side; hold «پایان بازی» to end. Nothing else changes until then (UX1).
- **Undo:** the toast as today; what the laptop or phones already show needs a 1.5 s hold. «رویدادها» (menu) lists
  recent actions without names or roles, safe by day.
- **Laptop (theme B):** night sky, a 3 s dawn, then each item as published. **Phones:** dark all night; in the
  morning only the roster changes. The app hints, God decides; only engine refusals block.

**What you do.** Approve decisions 1 to 10 and the string table. The device check comes later, in M3 after S12.
**M2 device check (S10) is still pending.** You deferred it on 2026-12-20. Can you do it now, or later again?

**Risky.**
1. The main e2e test plays two full nights in two browsers on 8 GB (slow; WebKit needs the display awake).
2. Fast mode races a timer against undo.
3. Decision 10 changes S10's night sky (the stars stop twinkling after 4 s).

**Decisions (my pick; simplest thing that looks like a game).**
1. **Hints show for the selected tile only**, in a fixed panel above «بعدی» (spec 6A). Step notes (inquiries left,
   who decides the shot) sit under who wakes; a greyed tile shows its reason inside.
2. **Fast mode:** 1.2 s after a choice on a real step the console sends «بعدی»; the toast's undo cancels it. Not on
   fake wakes (God waits the pause), the Detective's step (God gestures the answer) or registration steps.
3. **Fake wake:** the bar fills over `fakeWakePausesMs[i]` from when the step opens. «بعدی» is never disabled.
4. **Overrides flip a line** to its other allowed outcome; answer and Dizziness lines are not tappable (engine
   refuses). Not built: reopening an earlier step from the resolution (undo or override instead).
5. **Morning:** absent items are skipped (`morningItems`). The start seats appear after the last item (the engine
   allows earlier; this keeps God from forgetting one).
6. **Hold-to-undo** (toast and log) covers what the laptop or phones already show: `deal` (as today), `startNight`,
   `confirmNight`, `publishMorningItem`, `startDay`. S13 adds its own.
7. **Event log:** a menu sheet, last 10 events as plain labels («شب تأیید شد»), no names or roles; undo on the
   newest only (UX5).
8. **Overview: night phase only.** Seat, name, role, «بیرون», chips: shield broken, bought, dizzy tonight, uses
   left, self-save and marks used (`disabled.*`). By day it is S13's eye hold.
9. **End game needs a 1.5 s hold:** it reveals every role and cannot be taken back (S8 open point). The banner
   sits above every God screen while `winHint` is set and the game has not ended; S13 reuses it.
10. **Laptop motion:** dawn 3 s, items enter with a 400 ms scale-and-fade, reduced motion gives fades. Stars twinkle
    for the first 4 s only, then stay still (changes S10's endless loop, see Reported).

## Prerequisites and traced facts (checked 2026-12-20)
- **Repository:** HEAD `d22f6f4`, tree clean, no `plans/ACTIVE`. V(S10) PASS. **H(S10) is not met:** S10's
  `**Human check:** pending`, and the user deferred it on 2026-12-20, recorded in `plans/S10/verification.md`.
  S11 starts on the user's decision, not on the gate (D13). Armed: integrity, toolchain, offline, screenshots,
  strings-static, strings-rendered, rules-coverage, secrecy. T7 to T11 are unchanged (the shots runner skips only
  `[data-latin]`, `tests/shots/run.ts:33`).
- **Engine, read only:** `advise(game, i)` (tiles, disabled, chips, notes, `fake`, `pauseMs`, `answer`);
  `resolveNight(game).lines` (overrides applied); `morningItems(game)`. `overrideOutcome` accepts death
  dies/lives, shield shieldBreaks/shieldHolds, silence silenced/none, purchase bought/none, inquiry
  inquiryGiven/none (`ALLOWED`, not exported). `endGame` works whenever `winHint` is set, morning included.
  Manual dealing with a `full` first night (or night 1 after an intro day) puts `introMafia`/`introRole` steps
  first in night 1 (`nightStarted`). Insomnia: `callNight` writes `NightStarted{insomnia}` + `NightConfirmed`,
  so the phase is `morning` with no items.
- **Views, read only:** player and public at night are `{theme, phase:'night'}` (public adds `n`). In the morning
  `roster[].alive` keeps the night's dead alive until «dead» is published; `morning[]` holds published items.
  `GodView.undo.type` is the first event type of the undoable command.
- **God console now:** night n ≥ 1 and the morning fall through to «این صفحه هنوز آماده نیست.»
  (`Console.tsx`). `Ribbon` already shows step n of m and the living count per side. `HoldButton` is 1.5 s.
  `Register` lives inside `Intro.tsx`.
- **Narration** (`content/narration.json`, three variants each): `nightFall`, `wake.*`/`sleep.*`, `ask.mafia`,
  `ask.cardDrawer`, `insomniaNight`, `morning`, `deaths.one|many|none`, `silenced`, `bought` and `inquiry` cover
  every screen. There are no new content keys.
- **fa.json** has no `disabled`, `fake`, `chip`, `line` or `outcome` groups yet. Their text is in
  `plans/S4/plan.md` and `plans/S7/plan.md` (night rows), which S11 copies exactly.
- **Earlier open points:** S4 (an override to off keeps the use spent; live answer after a Joker change) are
  engine behaviour, shown as is. S9 setup scrolling goes to the M2 check. S10 day number: see Reported.

**Owned paths:** `src/client/god/`, `src/client/player/`, `src/client/public/`, `src/client/themes/b/`, `src/client/shared/` (not `src/client/shared/net/`; S11.sh checks it), `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`

No gate changes. No new npm dependencies. S12 runs in parallel and owns only `assets/` and `tests/assets/`.

## Files and interfaces
- **`god/Console.tsx`:** night n ≥ 1 → `night/Night.tsx`; morning → `Morning.tsx`; `WinBanner` above any screen.
- **`god/night/`:**
  - `Night.tsx`: the step, or `Resolution` once `cursor === steps.length`. Intro kinds render `Register`.
  - `Step.tsx`: narration, who wakes, notes, tiles, no-action or option tiles, hint panel, sleep line, «بعدی».
  - `PauseBar.tsx`: `data-pause-ms`, a CSS animation of that duration.
  - `Resolution.tsx`: lines, flip on tap (`data-line`, `data-outcome`), «تأیید شب».
  - `Overview.tsx`: a sheet, night only.
  - `fast.ts`: `useFastAdvance(god, step)`.
  - `overrides.ts`: `OTHER_OUTCOME: Record<lineKind, [Outcome, Outcome]>`.
  - `narrate.ts`: `variantFor(gameId, key)`, a stable string hash, so a reload keeps the same line.
- **`god/` (other):** `Register.tsx` (moved out of `Intro.tsx`, unchanged); `Morning.tsx` (rows, «اعلام کن», then
  `StartSeat`; Insomnia shows its line and the seats at once); `NarrationLine.tsx` (`{name}`/`{names}` as `<Name>`);
  `WinBanner.tsx`; `EventLog.tsx`; `Menu.tsx` (+ «رویدادها»); `undo.ts` (`HOLD_COMMANDS`, `HOLD_EVENTS`, used by
  `UndoToast.tsx` and the log); `god.css` night rules only under `html[data-night]` (`night-bg`, `night-ink`, `caution`).
- **`public/PublicApp.tsx`:** morning → `themes/b/public/Morning.tsx` (the dawn scene while no item is published,
  then the items stacked, with the roster strip below). Inquiry roles use `Emblem` + role name, with no names.
- **`themes/b/b.css`:** dawn, item entry and the finite twinkle; reduced motion gives fades only.
- **`player/`:** no change planned. The S10 dark night and roster already do it; the tests prove it.
- **Tests:**
  - `tests/fixtures/games/build.ts` adds `S11_FIXTURES` (engine helpers in `tests/fixtures/{engine,night}.ts`, read
    only; the ten existing JSONs stay byte-identical): `nightTwelve` (12 players, automatic dealing, night 1 step 0:
    Godfather, Dr. Lecter, Joker, Simple mafia, Doctor, Detective, Professional, Die-hard, Psychiatrist, Seller, two
    Simple citizens), `nightCard` (Final Shot drawer's step), `dayInsomnia` (day 2, Insomnia published),
    `dealtManualFull` (paper cards, full first night).
  - `tests/shots/ctx.ts` accepts the new names; states go in `states/{god,public,player}.ts`.
  - The e2e specs are `tests/e2e/god-night.spec.ts`, `god-morning.spec.ts` and `public-morning.spec.ts`, plus
    `s11-helpers.ts` (view-frame counter: counts only frames whose JSON `type` is `view`).

## Tests first (tag `@S11`; each seen failing before the code; rules are engine-tested, S11 has no `R#`)
1. `[UX14] every night key the engine returns (disabled, fake, chip, line, outcome; day keys left to S13) has Persian text in fa.json` (browserless; the day keys are listed in the test as an explicit list)
2. `[F2] the God override options match what the engine accepts for each line kind` (browserless; `decide` accepts both outcomes of every pair)
3. `[F2] two scripted 12-player nights: Die-hard shield, Joker mark and flipped answer, Seller purchase, then a Doctor save and the fake wakes they cause`
   - Night 1: the mafia shoot the Die-hard (the amber chip shows; he lives, shield breaks). The Joker marks
     citizen C; the Detective asks about C and the screen shows «جوابی که می‌دی: مافیا» large. The Seller buys the
     Professional; the Psychiatrist silences P; the Die-hard asks for an inquiry.
   - Morning and day: publish, start the day, then `callNight` over the Node God.
   - Night 2: the Joker's citizen tiles are greyed with «علامت روی شهروند رو قبلاً زده». The Seller's and the
     Professional's steps are fake wakes. The mafia shoot S, the Doctor saves S, and the resolution reads
     «مافیا شلیک کرد، دکتر نجاتش داد» and «زنده می‌مونه».
4. `[F3] the morning is published item by item, each with its narrator line, and the start seats come after the last item`
5. `[SECRECY:public] nobody shows as dead on the public page until God publishes «dead»; the inquiry list shows roles and no names` (the public roster always lists every name; "no death name" means nobody is out or listed dead)
6. `[SECRECY:player] no player page receives a view frame during the night steps; at morning the phone shows the roster and no role name`
7. `[UX6] a fake-wake step shows the pause bar for the duration stored in NightStarted, and Next is not blocked`
8. `[UX5] overriding a death line changes the morning's dead list`
9. `[UX5] undoing a published morning item needs a 1.5 s hold; a short press does nothing; the public page returns to the earlier state`
10. `[UX6] God's night screens show no white text or background` (computed `color`, `background-color` and `border-color` of every element on the step, fake, overview and resolution screens; none is `rgb(255, 255, 255)`)
11. `[UX6] the night overview shows every role and state; the morning panel shows no role name and no overview`
12. `[F2] fast mode advances 1.2 s after a tap on a real step; undo in the toast keeps the step; fake wakes and the Detective's step wait for Next`
13. `[F2] a Final Shot night starts with the drawer's step offering every living player; the mafia step says there is no shot`
14. `[F2] with paper cards and a full first night, night 1 starts with the registration steps`
15. `[F2] an Insomnia night takes God straight to the start seats; no step is shown`
16. `[UX1] a win after the night shows the banner on God's console only; holding «پایان بازی» ends the game`
17. `[UX4] the player and public pages send no command frame through night and morning`

## `scripts/checks/S11.sh` (frame of `S10.sh`; toolchain already ran typecheck, lint, vitest)
1. `npm run build`, then `npm run e2e -- --grep @S11`. Every title above (a literal list) passed in Chromium and
   WebKit; tests 1 and 2 need at least one run.
2. Every `t('…')`, `k="…"` and `titleKey` in `src/client/` exists in `fa.json`. `data-latin` is only `name` or
   `address`.
3. These rows are in `fa.json` text for text (` / ` rows split in order):
   - every row of the table below;
   - from `plans/S4/plan.md` and `plans/S7/plan.md`, every row of the groups `disabled` (selfSaveUsed,
     citizenMarkUsed, mafiaMarkUsed), `fake`, `chip` (except `mayorDizzy`), `line` and `outcome`.
   - Every key present at the base commit is unchanged.
4. Unchanged since the base commit: `src/client/shared/net/`, `src/client/themes/{a,c}/`, `src/engine/`,
   `src/views/`, `src/protocol/`, `src/server/`, `content/`, the ten earlier fixture JSONs. (`assets/` is left to
   integrity: S12 merges in parallel.)
5. Shots exist: `god-phone-{night-step,night-fake,night-detective,night-card,night-option,night-overview,night-resolution,morning,morning-win,insomnia,log}`,
   `public-tv-{dawn,morning-dead,morning-none,morning-inquiry}`, `player-phone-morning` (`.png`).
6. `visible-text.json`: no `name_fa` (`content/roles.json`) in any `public-*` entry except
   `public-tv-morning-inquiry` (which holds the inquiry's roles), nor in `player-phone-morning` or
   `god-phone-{morning,morning-win,insomnia,log}`; `god-phone-night-step` holds at least one.
7. No `.command(` in `src/client/player/`, `public/` or `themes/b/` (UX4).
8. Logical CSS only, no `Intl` digits, no `confirm(`/`alert(`/`prompt(` in `src/client/` (as in S10).
9. No `infinite` in `src/client/themes/b/b.css` and no `#fff`/`#ffffff`/`white` colour value in
   `src/client/god/god.css` (decision 10, UX6).

## Persian strings (`src/client/fa.json`)
Copied unchanged: the night rows of `plans/S4/plan.md` and `plans/S7/plan.md` (check 3). Reused: `god.next`,
`god.undo`, `god.done`, `god.intro.*`, `god.startDay`, `phase.morning`, `player.roster.out`, `disabled.*` (overview).

| Key | Persian text | Shown |
|---|---|---|
| `god.night.noAction` / `god.night.noShot` | بدون اقدام / بدون شلیک | last tile; mafia and Final Shot steps |
| `god.night.useSacrifice` / `god.night.useInquiry` | خودش رو فدا می‌کنه / استعلام می‌خواد | Sleepwalker / Die-hard tile |
| `god.night.card` | کارت {card} | card step, under the drawer's name |
| `god.night.pause` | بیداری نمایشیه؛ بذار نوار پر شه، بعد بزن «بعدی». | under the pause bar |
| `god.night.out` | بیرون | who wakes, overview |
| `god.night.overview` / `god.overview.title` | نگاه کلی / همهٔ بازیکن‌ها | night button / sheet title |
| `god.overview.shieldBroken` / `god.overview.bought` | سپرش شکسته / خریده شده | overview chips |
| `god.overview.dizzy` / `god.overview.usesLeft` | امشب گیجه / {n} بار دیگه داره | overview chips |
| `god.resolve.title` / `god.resolve.hint` | نتیجهٔ شب / هر خط رو بزنی، نتیجه‌اش برعکس می‌شه. | resolution |
| `god.resolve.changed` / `god.resolve.empty` | دستی عوض شد / امشب هیچ اتفاقی نیفتاد. | line mark / no lines |
| `god.resolve.confirm` | تأیید شب | resolution, primary |
| `god.morning.title` | اعلام‌های صبح | morning heading |
| `god.morning.end` / `god.morning.dead` / `god.morning.silenced` | پایان شب / رفتگان دیشب / ساکتِ امروز | item rows |
| `god.morning.bought` / `god.morning.inquiry` | خریده‌شده / استعلام | item rows |
| `god.morning.publish` / `god.morning.published` | اعلام کن / اعلام شد | primary / done row |
| `god.win.citizens` / `god.win.mafia` | شهروندان بردن؛ هر وقت خواستی بازی رو تموم کن. / مافیا بردن؛ هر وقت خواستی بازی رو تموم کن. | win banner |
| `god.win.end` / `god.win.hold` | پایان بازی / نگه دار؛ نقش همه روی همهٔ صفحه‌ها رو می‌شه. | banner button / hint while held |
| `god.holdUndo` | این رو لپ‌تاپ یا گوشی‌ها دیدن؛ برای واگرد نگه دار. | undo toast, log |
| `god.log.open` / `god.log.empty` | رویدادها / هنوز خبری نیست. | menu / empty log |
| `god.event.NightStarted` / `god.event.NightCalled` | شب شروع شد / شب شد | log |
| `god.event.NightInputSet` / `god.event.NightStepAdvanced` | انتخاب شب ثبت شد / رفتی گام بعد | log |
| `god.event.OutcomeOverridden` / `god.event.NightConfirmed` | یه نتیجه رو دستی عوض کردی / شب تأیید شد | log |
| `god.event.MorningItemPublished` / `god.event.RoleRegistered` | یه اعلام صبح / نقش ثبت شد | log |
| `god.event.DayStarted` / `god.event.other` | روز شروع شد / یه کار دیگه | log |
| `public.morning.end` | شب تموم شد. | laptop, first item |
| `public.morning.deadOne` / `public.morning.deadMany` | دیشب از پیش ما رفت / دیشب از پیش ما رفتن | under the names |
| `public.morning.deadNone` | دیشب کسی از پیش ما نرفت! | laptop, nobody died |
| `public.morning.silenced` | امروز ساکته؛ حرف نمی‌زنه، ولی رأی می‌ده. | under the name |
| `public.morning.bought` | دیشب خریده شد. | under the name |
| `public.morning.inquiry` | استعلام: این نقش‌ها تا حالا از بازی بیرون رفتن | above the role list |

## Reported, not adapted
- **Gate:** S11 depends on H(S10) (matrix, D13), which is pending by the user's deferral. Ask about the M2 device
  check again at S12 and S13.
- **Motion:** ux-spec "Motion" says nothing loops and S18 requires no public animation without a God command, but
  B's "slow star twinkle at night" is built by S10 as `b-twinkle 6s infinite`. Decision 10 makes it finite. Please
  confirm or re-word the ux-spec.
- **Day number on the phone** (S10 open point, "S11"): this needs a `PlayerView` field in `src/views/` (core), which
  is neither S11's path nor S11's scope. Proposal: the S14 plan, or a core step.
- **S13 "settings during play (fast mode)":** the engine refuses `changeSettings` after dealing (`dealtAlready`).
  S13 needs an engine change or a re-scope.
- **"The S9 test now covers the night list":** test 1 is a separate `@S11` test so S9's title stays true.
- **UX5 names only published results for the hold;** decision 6 adds `startNight`, `confirmNight`, `startDay`.
- **God end screen:** after «پایان بازی» the console falls back to «این صفحه هنوز آماده نیست.» until S13 builds
  the end (S13 acceptance).
