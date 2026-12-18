# S9 plan — God console: pairing, lobby, setup, seating, dealing (and closing a game)

## Summary
**What you get.** God takes a game from the start up to day 1 on his phone:
- he pairs and approves other God phones;
- he creates a game, theme first;
- he runs the lobby on three tabs: Players, Settings, Seats;
- he deals automatically, or registers paper cards on the introduction night;
- he picks the seat where day 1 starts.

Every screen has a menu with **Close game** (hold 1.5 s) and **Show one role** (for a phoneless player), and every action
shows a 5 s undo toast. After dealing, a phone that claims a player brings God a hint naming him. It is not an approval.

Night 1 onward, the morning, the day and the end show only the ribbon, the menu and «این صفحه هنوز آماده نیست.» Phones
and the public screen come in S10.

**What you do.** Approve decisions 1 to 9 and the string table, then look at the God shots.

**Risky.**
1. e2e in two browsers plus the shots: run them one at a time.
2. Canvas photo resizing is untried in WebKit.
3. The claim hint diffs `claimed` in the browser. A claim made while God's page is closed shows only as the phone mark.

**Decisions (my pick in bold; each follows "hints over blocks, the simplest screen").**
1. **The lobby is one screen with three tabs: بازیکن‌ها · تنظیمات · صندلی‌ها,** and God moves between them freely. The
   bottom button is «تأیید تنظیمات» on Settings and «پخش نقش‌ها» elsewhere. Rejected: a forced wizard.
2. **A button is disabled only where the engine would refuse, with the reason in words beside it.** That covers the R32
   refusals, dealing before the setup is confirmed or everyone is seated, and day 1 during an R31 mismatch. Everything
   else is a hint: warnings, the suggested mafia count, who has no phone, mismatch chips, and the claim hint. There are
   no confirm dialogs.
3. **The undo toast «انجام شد · واگرد» lasts 5 s, and shows only while `view.undo.commandId` is God's own last
   command.** So a phone's join is never undone by mistake (S8 open point). Undoing a **deal** needs a 1.5 s hold, with
   a hint that the phones already showed the roles and undo means a fresh deal.
4. **The menu (top bar «منو»):**
   - **Close game:** any phase, a 1.5 s hold, then a toast (S8 "For S9").
   - **Show one role:** from dealing on. It lists the players with a role, unclaimed first. A tap opens a full-screen
     card; holding it shows the role name and `card_fa`. Release or 4 s hides it and returns to the console (UX8).
5. **Claim hint (accepted by the user).** After dealing, a player id newly in `view.claimed` gets a card with «باشه»:
   «{name} با یه گوشی وصل شد؛ نقشش رو روی همون گوشی می‌بینه.»
   - Nothing is sent and nothing waits on it; God can still release the claim.
   - The server does not change: `GodView.claimed` already carries the data.
   - The page's first view is the baseline.
6. **Not built:**
   - a night-order editor: the default order always passes R32;
   - drag and drop: taps instead (UX3);
   - an avatar-set picker: no art before S12, so a photo or the first letter;
   - renaming a player already in the game: S8 has no event for it, so God removes and re-adds him.
7. **After dealing:**
   - the intro night is built, and ends in the start-seat chooser;
   - with `introDay`, the dealt screen offers that chooser;
   - with `full`, it starts night 1, which is an S11 screen.
8. **The new fixtures go in a separate `S9_FIXTURES` list.** S8's `[D9]` test pins exactly seven phases, and
   `tests/views/` is not S9's.
9. **The fa.json-vs-engine-keys test is a browserless spec in `tests/e2e/`.** S9 owns no unit-test folder; S2's
   `format.spec.ts` is the precedent.

## Prerequisites and traced facts (checked 2026-12-18)
- **Repository:**
  - HEAD is `074465f`, the tree is clean, and there is no `plans/ACTIVE`.
  - V(S5) and V(S8) are PASS; H(S2) is done. The S8 human check is batched into M2 at S10.
  - T7 armed checks: `integrity toolchain offline screenshots strings-static strings-rendered rules-coverage secrecy`.
  - T8 to T10 are unchanged.
- **Lint:** `src/client/god/` may import engine values (`validateSetup`, `registrationIssues`, `roleOf`, `sideOf`,
  `suggestedMafia`, `FIXED_ROLE_ORDER`, `isSpecial`, `ENGINE_KEYS`). `src/client/shared/` may import engine types only,
  so names there come from `content/roles.json` and `content/cards.json`.
- **Engine:**
  - `registerRole('simpleMafia')` is accepted without a listed Simple mafia (S4 decision 8, `decide.ts` l.208), which
    settles the S3 open point.
  - `startDay` is refused `registrationMismatch` except with `introDay` (l.223).
  - A partial `setSeats` is allowed in the lobby.
  - `SeatsSet` keeps the confirmation; adding or removing a player and changing settings drop it.
  - `advanceStep` is refused at `cursor === steps.length`.
- **Server (S8):**
  - `editProfile` writes `AvatarChanged` for an in-game player, but nothing for a new name.
  - `POST /api/avatar?profile=<id>` takes a Bearer token; the God token is in `localStorage['mafia.token.god']`.
  - `GodView` has `game profiles claimed pairRequests undo step address`.
- **Strings:** `fa.json` holds only the 6 netcheck refusals, so the first engine refusal would throw `missing string`.
  S9 copies every engine and server key.
- **Test harness:** e2e `srv` always starts netcheck. Shots have `ctx.startGame`, but `run.ts` loops only
  `netcheckStates`.
- **Open points:**
  - S3: settled.
  - S8, taken here: the claim after dealing (decision 5), the undo of a phone's command (decision 3), and a token that
    never reached the phone (release in the player sheet).
  - Not S9's: the S4, S6 and S7 rule questions, and the S5 contradictions.

**Owned paths:** `src/client/god/`, `src/client/shared/` (not `src/client/shared/net/`; S9.sh checks it), `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`

No gate changes. No new npm dependencies.

## Files and interfaces
- **Console shell:**
  - `god/main.tsx`: the `game` screen → `GodConsole`; `netcheck` and `unpaired` stay.
  - `god/Console.tsx`:
    - a top bar (title, `ConnDot`, «منو»), `Ribbon`, `PairRequests` (moved from Netcheck), the phase router,
      `UndoToast` and `ClaimHint`;
    - `data-night` while the phase is night.
  - `god/useGod.ts`:
    - `send(type, payload)` is `conn.command(type, payload, view.step)` and keeps God's last command id and type;
    - `useClaimHint(view)` returns the ids new in `claimed` since the last view, outside `lobby` only.
- **Before the game:**
  - `god/Create.tsx`: three token swatch previews. A and C are greyed with `theme.comingSoon`. The pre-select is
    `lastTheme` if it is available, otherwise `b`.
  - `god/Lobby.tsx` (the tabs), `Players.tsx`, `PlayerSheet.tsx`, `AddSheet.tsx`:
    - a theme row (`changeTheme`) and the address (`dir="ltr" data-latin="address"`);
    - the player sheet: photo, remove photo, release claim, remove;
    - the add sheet: free saved profiles, a new name, profile rename (only for profiles not in the game) and delete
      (hold).
  - `god/Setup.tsx`:
    - roles in `FIXED_ROLE_ORDER`, grouped by `sideOf`: specials are toggles, Simple mafia is a stepper;
    - dealing, first night, timers (±15 s, 15 to 600), accusation default, the six cards, fast mode;
    - every change sends `changeSettings{patch}`;
    - `validateSetup(game)` gives the danger (refusal) and amber (warning) chips.
  - `god/Seats.tsx`:
    - a tap on an unseated tile → `setSeats([...seats, id])`;
    - «برداشتن آخری» → `setSeats(seats.slice(0,-1))`;
    - a seated chip, then a seat chip → `moveSeat`.
- **Dealing and the intro night:**
  - `god/Dealt.tsx`: the dealing text, the phone marks, and the next action by `firstNight`.
  - `god/Intro.tsx`:
    - the narrator line comes from `content/narration.json`, variant `cursor % n`;
    - with auto dealing, the mafia step names the mafia with their roles;
    - with manual dealing, the mafia step toggles `registerRole(simpleMafia | null)`, and a role step sends
      `registerRole(roleId)`, or `null` if he holds it already;
    - `registrationIssues` gives the chips;
    - «بعدی» → `advanceStep`.
  - `god/StartSeat.tsx`: one chip per seat → `startDay{startSeat}`, disabled while issues remain.
- **Menu and photos:**
  - `god/Menu.tsx`, `ShowRole.tsx` and `Ribbon.tsx` (phase, step n of m, sides at night only).
  - `god/photo.ts`: canvas at most 512 px wide → JPEG 0.85, or 0.7 if over 300 KB → `POST` with the God token →
    `{ok, avatar} | {ok:false, key}`.
- **`shared/`:**
  - `ui/HoldButton.tsx`: 1.5 s with a fill; an early release does nothing; works from the keyboard.
  - `ui/Sheet.tsx`.
  - `ui/Avatar.tsx`: `photo:` → `/avatars/<file>`, otherwise the first letter.
  - `content.ts`: `roleName`, `roleCard`, `cardName`, `narration`.
  - `reason.ts`: `reasonText(group, {key, params})`; role and card params become names, numbers Persian digits.
  - `store.ts`: adds `lastOk` and the refusal `params`.
  - `Toast.tsx`: uses `reasonText`.
  - `Shell.tsx`: without a prop, the theme is `view.theme ?? view.game?.theme ?? view.lastTheme ?? 'b'`.
- **Tests:**
  - `tests/fixtures/games/build.ts`: `S9_FIXTURES` = `lobbyOpen` (12 players, 7 seated, not confirmed) and
    `introManual` (12 seated, manual dealing, intro night at the mafia step, 3 of 4 mafia registered). The seven
    existing JSONs stay byte-identical.
  - `tests/e2e/fixtures.ts`: an option `room` (default `netcheck`, so S2's specs are unchanged), `phone(name)` (a Node
    `connect` + `join{newProfile}`) and `godConsole()`.
  - `tests/shots/ctx.ts`: `noGame()`, `god(type, payload)`, `claim(playerId)`; `startGame` accepts `S9_FIXTURES`.
  - The new states go in `states/god.ts`, registered in `run.ts`.

## Tests first (`tests/e2e/god-*.spec.ts`, tag `@S9`, Chromium and WebKit; each seen failing before the code)
1. `[UX14] every engine refusal, warning and registration key and every server key has Persian text in fa.json` (browserless)
2. `[UX13] God pairs, the create screen pre-selects B with A and C greyed, and the public page takes theme b`
3. `[UX8] four phones join and God adds two phoneless players, one saved and one new; the lobby shows who has a phone`
4. `[UX8] God replaces a player's photo with a JPEG made on a canvas and removes it again`
5. `[UX8] God releases a claim and the phone's player shows as without a phone`
6. `[F1] eight players with four mafia show the refusal and confirm is disabled`
7. `[F1] twelve players with two mafia confirm with the mafia warning visible`
8. `[UX3] tapping C, A, F, B, E, D gives seats 1 to 6 in that order; undo last removes D`
9. `[UX3] moving B from seat 4 to seat 2 shifts the seats in between`
10. `[F1] the deal button shows why it waits, then deals automatically`
11. `[UX6] the lobby, seats and dealt screens show no role name; the intro night shows the mafia roles`
12. `[UX8] show one role: the card shows the role only while held, and release returns to the console`
13. `[UX2] manual registration with 3 of 4 mafia shows «مافیا: ۳ از ۴» and day 1 is disabled; the fourth enables it`
14. `[UX2] tapping two players on the Doctor step shows the Doctor tapped twice; tapping one again clears it`
15. `[UX5] an action shows the undo toast and undo takes back the last seat; a phone joining hides the toast`
16. `[UX5] undoing a deal needs the hold; a short press does nothing`
17. `[UX5] close game: an early release does nothing; a 1.5 s hold shows the create screen and the closed toast`
18. `[SECRECY:player] after close, a phone page shows no role name and holds no token for the game`
19. `[SECRECY:public] through lobby, deal, intro night and close, the public page text holds no role name`
20. `[UX8] after dealing, a phone claiming an unclaimed player shows God the claim hint with his name; nothing waits on it`
21. `[UX7] a second God device asks and the first allows it from the game console`

## `scripts/checks/S9.sh` (frame of `S2.sh`; the toolchain already ran typecheck, lint and vitest)
1. `npm run build`, then `npm run e2e -- --grep @S9`: every title above (a literal list) passed in both projects. Test 1
   needs at least one run.
2. Every `t('…')`, `k="…"` and `titleKey` in `src/client/` exists in `fa.json`. `data-latin` is only `name` or `address`.
3. `fa.json` matches, text for text:
   - the S9 table below;
   - S3's `refusal.*`, `warning.*` and `registration.*` rows, and the `refusal.*` rows of S4, S6, S7 and S8;
   - S8's three close rows.
   Each table is parsed from its `plan.md`. Rows with ` / ` are split into keys and texts in order.
4. No change since the base commit under `src/client/shared/net/`, `src/engine/`, `src/views/`, `src/protocol/`,
   `src/server/` or `content/`, and none to the seven S8 fixture JSONs.
5. Each of these exists in `plans/S9/shots/`: `god-phone-{create,lobby,add,setup-refused,setup-warning,seats,dealt,
   claim,show-role,intro-auto,intro-manual,intro-end,menu,toast}.png`.
6. No `name_fa` from `content/roles.json` appears in the `visible-text.json` entries for
   `god-phone-{lobby,add,seats,dealt,claim}`.
7. Logical CSS only and no `Intl` digits in `src/client/` (S2 check 9). No `confirm(`, `alert(` or `prompt(` there.

## Persian strings (`src/client/fa.json`)
First copy these verbatim: `plans/S3/plan.md` l.169–196, `S4` l.165–171, `S6` l.166–174, `S7` l.177–185, `S8`
l.197–205, and S8's close rows l.214–216. Reuse as they are:
- `app.unknownView`, `theme.*` and `pair.*`;
- `refusal.setupNotConfirmed` and `refusal.seatsIncomplete` (the deal hints);
- `refusal.registrationMismatch` (the day-1 hint).

| Key | Persian text | Shown |
|---|---|---|
| `common.cancel` / `common.ok` | بی‌خیال / باشه | sheets / claim hint |
| `common.on` / `common.off` | روشن / خاموش | toggles |
| `god.menu` | منو | top bar |
| `god.phase.lobby` / `god.phase.dealt` / `god.phase.intro` | آماده‌سازی / نقش‌ها پخش شد / شب معارفه | ribbon |
| `god.phase.night` / `god.phase.day` | شب {n} / روز {n} | ribbon |
| `god.phase.morning` / `god.phase.ended` | صبح / بازی تموم شد | ribbon |
| `god.ribbon.step` | گام {i} از {n} | ribbon, night |
| `god.ribbon.sides` | مافیا {mafia} · شهروند {citizens} | ribbon, night only |
| `god.ribbon.players` | {n} بازیکن | ribbon, lobby |
| `god.create.title` / `god.create.go` | بازی تازه / بساز | create |
| `god.create.hint` | اول تم رو انتخاب کن؛ صفحهٔ لپ‌تاپ و گوشی‌ها همین شکلی می‌شن. | create |
| `god.tab.players` / `god.tab.setup` / `god.tab.seats` | بازیکن‌ها / تنظیمات / صندلی‌ها | lobby tabs |
| `god.lobby.empty` | هنوز کسی نیومده؛ بگو کد روی صفحهٔ لپ‌تاپ رو اسکن کنن. | players tab |
| `god.lobby.address` / `god.lobby.theme` | آدرس برای گوشی‌ها: / تم بازی | players tab |
| `god.lobby.hasPhone` / `god.lobby.noPhone` | گوشی داره / بی‌گوشی | player tiles |
| `god.lobby.add` | بازیکن بی‌گوشی اضافه کن | players tab |
| `god.add.saved` / `god.add.new` | از پروفایل‌های قبلی / یا یه بازیکن تازه: | add sheet |
| `god.add.name` / `god.add.go` | اسم (تا ۱۲ حرف) / اضافه کن | add sheet |
| `god.player.photo` / `god.player.noPhoto` | عکس تازه / حذف عکس | player sheet |
| `god.player.release` / `god.player.remove` | آزاد کردن گوشی / بیرون از این بازی | player sheet |
| `god.profile.rename` / `god.profile.save` / `god.profile.delete` | تغییر اسم / ذخیره / حذف پروفایل | profiles |
| `god.profile.deleteHold` | برای حذف نگه دار؛ برگشت نداره. | under delete |
| `god.setup.count` | {players} بازیکن · {mafia} مافیا · {citizens} شهروند | settings top |
| `god.setup.suggest` | پیشنهاد: {n} مافیا | settings top |
| `god.setup.mafia` / `god.setup.citizen` | نقش‌های مافیا / نقش‌های شهروند | role groups |
| `god.setup.roleCount` | {role}: {n} | simple roles |
| `god.setup.dealing` / `god.setup.dealAuto` / `god.setup.dealManual` | پخش نقش / خودکار، روی گوشی‌ها / با کارت کاغذی | settings |
| `god.setup.firstNight` | شروع بازی | settings |
| `god.setup.firstIntro` / `god.setup.firstFull` / `god.setup.firstIntroDay` | شب معارفه / شب کامل / روز معارفه | settings |
| `god.setup.times` / `god.setup.seconds` | زمان‌ها / {n} ثانیه | timers |
| `god.setup.long` / `god.setup.challenge` / `god.setup.defense` | نوبت اصلی / چالش / دفاع | timers |
| `god.setup.vote` / `god.setup.voteOpen` / `god.setup.voteClosed` | رأی‌گیری دفاع / چشم باز / چشم بسته | settings |
| `god.setup.cards` / `god.setup.fast` | کارت‌های حرکت آخر / حالت سریع | settings |
| `god.setup.fastHint` | شب‌ها بعد از انتخاب، خودش می‌ره گام بعد. | under fast mode |
| `god.setup.confirm` / `god.setup.confirmed` | تأیید تنظیمات / تنظیمات تأیید شده. | settings |
| `god.seats.hint` | از دست چپ خودت شروع کن و ساعتگرد بزن. | seats tab |
| `god.seats.undoLast` | برداشتن آخری | seats tab |
| `god.seats.moveHint` | حالا صندلی تازهٔ {name} رو بزن. | seats tab |
| `god.deal.go` | پخش نقش‌ها | bottom button |
| `god.dealt.auto` | هر کس نقشش رو روی گوشی خودش می‌بینه. بی‌گوشی‌ها رو از «منو» ببین. | dealt |
| `god.dealt.manual` | کارت‌ها رو پخش کن؛ نقش‌ها رو توی شب معارفه ثبت می‌کنی. | dealt |
| `god.dealt.startIntro` / `god.dealt.startNight` | شروع شب معارفه / شروع شب اول | dealt button |
| `god.dealUndo` | نقش‌ها رفته روی گوشی‌ها؛ واگرد یعنی پخش دوباره. برای واگرد نگه دار. | toast after deal |
| `god.claimed` | {name} با یه گوشی وصل شد؛ نقشش رو روی همون گوشی می‌بینه. | claim hint |
| `god.intro.awake` | بیدارن: | intro, auto dealing |
| `god.intro.tapMafia` / `god.intro.tapRole` | هر کی بیدار شد رو بزن. / کسی که بیدار شد رو بزن. | intro steps |
| `god.next` | بعدی | intro button |
| `god.startDay` | حرف زدن از کدوم صندلی شروع شه؟ | start-seat chooser |
| `god.show.menu` / `god.show.pick` | نشون دادن نقش / نقش کی رو نشون بدیم؟ | menu |
| `god.show.hand` | گوشی رو بده دست {name}. | show-one-role card |
| `god.show.hold` | نگه دار تا نقشت رو ببینی؛ ول کنی، پنهان می‌شه. | show-one-role card |
| `god.done` / `god.undo` | انجام شد. / واگرد | undo toast |

## Reported, not adapted
- **S9 step text:** it names neither the close control (S8 "For S9") nor the claim hint. Both are built (decisions 4
  and 5).
- **UX8 "avatar from the set":** no step wires S12's avatars into a picker. S12 owns only `assets/`, and S10 runs before
  S12. Proposal: S13 adds it.
- **S8 `editProfile`:** it does not rename a player already in the game, and there is no engine event for that. S9
  offers rename only for profiles that are not in the game.
- **First night `full` with manual dealing:** registration happens inside night 1, which is S11's script, not S9's.
- **ux-spec F1 "drags in players":** built as taps (UX3, simplest).
- **UX5:** it names only public results for the hold. S9 also applies the hold to undoing a deal, whose result is on the
  phones.
- **S8 `[D9]`:** it pins seven fixture phases, so the new fixtures stay outside S8's secrecy sweep. S9 changes no view.
