# S10 plan — Player and public: join, lobby, role card (theme B)

## Summary
**What you get.** The phones and the laptop screen come alive, in theme B «کاشی و ستاره» as in `b-tile.html`:
- **Phone:** scan the QR, then tap your name or make a new player with a camera photo. You wait in the lobby
  and see who has come. After dealing you **hold** the arched card to see your role. It hides when you let go,
  and by itself after 4 s. «راهنمای نقش من» explains your role, lists all 14 roles and the game words. The
  roster shows seats, who is out and public roles only. At night the screen is just dark.
- **Laptop:** the QR, the address and the arrivals with a funny waiting line, then a calm board after dealing,
  and a plain night screen. It never shows a PIN.
- **Closing a game** (S8/S9): the phones say «خدا این بازی رو بست…» and the laptop goes back to waiting.
- The phone is a quiet helper: it **never sends a game command** (UX4). There are no buttons that change the game.

**What you do.**
1. Approve decisions 1 to 8 and the string table.
2. Look at the shots.
3. Then run the **M2 device check** (the checklist at the end). It also closes the batched checks of S3 to S9.

**Risky.**
1. iPhone camera photos (HEIC) on a canvas over plain HTTP are untested (fact 5). Only a real iPhone settles it.
2. Theme tinting of the emblems uses CSS `mask-image`, which is untried in WebKit before S12's art arrives.
3. e2e in two browsers plus the shots on 8 GB: run them one at a time.

**Decisions (my pick in bold; "a helper, not the star": the simplest thing that looks like a game).**
1. **The art comes in through the bundle, not the server.**
   - `shared/art.ts` uses Vite `import.meta.glob` on `assets/manifest.json` and `assets/{emblems,cardbacks,avatars}/*.svg`.
   - A missing file gives the fallback frame, so S12 only drops in files and rebuilds.
   - Rejected: a server route for `/assets/*`. S10 does not own `src/server/`, and the build has `publicDir: false`.
2. **The reference page shows your own role plainly.** You open it on purpose. It closes by itself when night
   comes, and it keeps `#ref` in the address so a reload returns to it. Rejected: a second hold on the page.
3. **"All roles" means all 14 roles**, in the fixed order, with their emblems. The phone does not get this game's
   role list (that would be a view change, and S10 owns no views).
4. **Until S11 and S14, one "home" screen covers dealt, morning, day and end.**
   - Phone: header, card, roster.
   - Laptop: phase title and avatar board.
   - So during the M2 check no screen says «این صفحه هنوز آماده نیست».
5. **The card face is put in the page only while it is held.** At rest the page holds no role name at all.
6. **The laptop's waiting line** is a narration `lobbyWaiting` variant chosen by how many have joined. It changes
   only when someone arrives. Nothing loops for attention (ux-spec "Motion").
7. **The client gets a copy of the role order and sides** (`shared/roles.ts`), because player and public code may
   not import the engine (lint). A browserless test pins the copy to the engine.
8. **The avatar picker appears only when the manifest has avatars** (from S12). Until then a new player has a
   photo, or the first letter of the name.

## Prerequisites and traced facts (checked 2026-12-18)
- **Repository:** HEAD `1fc4412`, tree clean, no `plans/ACTIVE`. V(S9) PASS; S9's human check is pending
  (batched here). Armed: integrity, toolchain, offline, screenshots, strings-static, strings-rendered,
  rules-coverage, secrecy (T7). T8 to T10 unchanged.
- **Views (S8), no change needed:** `JoinView{game: none | lobby | running}` (running: this game's players only).
  `PlayerView` at night is `{theme, phase:'night'}` only; `me.ownRole` from `dealt` on with automatic dealing,
  after the introduction night with paper cards (R31); `roster[].publicRole`. `PublicView` `none` and `lobby`
  carry `address` and `joinQrSvg`; night carries only `n`.
- **Server:** `join` refused `noGame` (no game) and `joinClosed` (new name after dealing); `refusal.nameTaken` is
  already «این نام گرفته شده»; `POST /api/avatar` takes the player token (`mafia.token.player`) for his own
  profile; the join schema accepts `avatar: set:<id> | null`.
- **Client:** `Shell` routes by `view.kind`; the player Shell arms keep-awake. `shared/` imports engine and view
  types only; `player/`, `public/`, `themes/` no engine at all (lint). `god/photo.ts` (not S10's) has the canvas
  shrink. `vite/client` types are present.
- **Assets:** no `assets/manifest.json` or art yet (S12): every lookup falls back today.
- **Open points:** S9 "setup scrolls on an iPhone" and S8 "any phone may claim an unclaimed player after
  dealing" go to the device check. The S4, S6, S7 rule questions and S5 contradictions are not S10's; the
  checklist lists them so you can answer in one go.

**Owned paths:** `src/client/player/`, `src/client/public/`, `src/client/themes/b/`, `src/client/shared/` (not `src/client/shared/net/`; S10.sh checks it), `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`

No gate changes. No new npm dependencies.

## Files and interfaces
- **`shared/`:**
  - `art.ts`: `artUrl(kind: 'roles'|'cards'|'cardbacks'|'avatars', id) → string | null`, and a pure
    `resolveArt(manifest, files, kind, id)` for tests.
  - `roles.ts`: `ROLE_ORDER` (the 14 ids) and `ROLE_SIDE`.
  - `ui/Emblem.tsx`: the mask-tinted emblem, or the theme frame with the role name (UX11).
  - `ui/Avatar.tsx`: adds `set:<id>` through `artUrl('avatars')`, still falling back to the first letter.
  - `content.ts`: adds `roleReference`, `roleExample` and `glossary()`.
  - `photo.ts`: `shrinkPhoto(file)` (≤ 512 px JPEG, 0.85, or 0.7 above 300 KB) and
    `uploadAvatar(blob, token, profileId?)`. God's copy stays until S11 owns `god/`.
- **`player/`** (logic, no layout):
  - `main.tsx`: screens `join`, `game` and `netcheck`; the layout is picked by `view.theme` (B for every theme
    until S15/S16, D2).
  - `useJoin.ts`: claim or new; last profile in `localStorage['mafia.lastProfile']`; photo uploaded after the
    join ack; a refusal key shows under the field.
  - `useCard.ts`: hold state, the 4 s auto-hide, and hide on `pointerup/leave/cancel` and on `visibilitychange`.
  - `useClosed.ts`: notices a `game` → `join{game:'none'}` change.
- **`themes/b/`:**
  - `player/`: `Join.tsx`, `NewPlayer.tsx`, `Lobby.tsx`, `Home.tsx` (header, `RoleCard.tsx`, roster), `Reference.tsx`
    and `Night.tsx`.
  - `public/`: `Waiting.tsx` (no game), `Lobby.tsx`, `Board.tsx` (dealt, morning, day and end until S11/S14) and
    `Night.tsx`.
  - `b.css` uses only the tokens and logical properties: the girih tile background, arch frames, the star card
    back as inline SVG, the 200 to 300 ms reveal, and reduced motion as a plain fade.
- **`public/main.tsx`:** screens `game` and `netcheck`, and the B layouts.
- **Tests:**
  - `tests/fixtures/games/build.ts` gains `S10_FIXTURES = ['dealtManual']`. The other nine JSONs stay
    byte-identical.
  - `tests/shots/ctx.ts` gains `playerToken(playerId)` and `open(..., {player: token})`.
  - The new states go in `states/player.ts` and `states/public.ts`, registered in `run.ts`.

## Tests first (`tests/e2e/player-*.spec.ts`, `public-*.spec.ts`, tag `@S10`; each seen failing before the code)
1. `[UX11] art lookup: a role missing from the manifest gives the fallback; an entry gives its file` (browserless)
2. `[F1] the client's role order and sides match the engine` (browserless)
3. `[UX8] a new player joins with a name and lands in the lobby; the public screen shows the avatar`
4. `[UX9] a duplicate name is refused with «این نام گرفته شده» and the sheet stays open`
5. `[UX8] a new player's photo is shrunk on a canvas to at most 512 px and shows on the phone and the public screen`
6. `[UX8] a profile claimed by one phone is greyed on a second phone and cannot be tapped`
7. `[UX8] the phone offers its last profile first in the next game`
8. `[UX8] after God closes the game the phone shows the closed line and the join view`
9. `[UX4] the card shows the own role only while held, hides on release and by itself after 4 s`
10. `[UX11] with no art the role card shows the fallback frame with the role name`
11. `[SECRECY:player] after automatic dealing no phone page ever holds another player's role name`
    - The DOM is searched at rest, while held and on the roster, with the own name removed first, so that «دکتر»
      inside «دکتر لکتر» does not count.
12. `[SECRECY:player] with paper cards the phone shows no role until the introduction night ends`
13. `[UX8] reloading the player page returns to the same screen, the reference page included, without rejoining`
14. `[UX4] the reference page shows the own role's text, all 14 roles and the glossary`
15. `[UX4] the roster is in seat order, marks who is out and shows only public roles`
16. `[UX4] at night the phone shows only the dark screen`
17. `[UX4] the player and public pages send no command frame from join to close`
18. `[UX9] the public lobby shows the QR SVG and the address in an LTR box with Latin digits, and no PIN`
19. `[SECRECY:public] through no game, lobby, deal, night and close, the public page holds no role name and no PIN`

## `scripts/checks/S10.sh` (frame of `S9.sh`; the toolchain already ran typecheck, lint and vitest)
1. `npm run build`, then `npm run e2e -- --grep @S10`: every title above (a literal list) passed in Chromium and
   WebKit; tests 1 and 2 need at least one run.
2. Every `t('…')`, `k="…"` and `titleKey` in `src/client/` exists in `fa.json`. `data-latin` is only `name` or
   `address`.
3. Every row of the table below is in `fa.json` text for text (` / ` rows split in order); every key present at
   the base commit is unchanged.
4. Nothing changed since the base commit under `src/client/shared/net/`, `src/client/god/`,
   `src/client/themes/{a,c}/`, `src/engine/`, `src/views/`, `src/protocol/`, `src/server/`, `content/`,
   `assets/`, nor in the nine existing fixture JSONs.
5. Shots exist: `player-phone-{wait,join,join-new,lobby,card,card-shown,paper,reference,roster,night}.png`,
   `public-tv-{none,lobby,dealt,night}.png`.
6. In `visible-text.json`:
   - no `name_fa` from `content/roles.json` in `player-phone-{wait,join,join-new,lobby,card,paper,night}` or in
     any `public-*` entry;
   - `player-phone-card-shown` holds its own role name and no other;
   - no public entry holds a run of six digits, Latin or Persian.
7. No `.command(` in `src/client/player/`, `public/` or `themes/b/` (UX4).
8. Logical CSS only, no `Intl` digits, and no `confirm(`, `alert(` or `prompt(` in `src/client/` (as in S9).

## Persian strings (`src/client/fa.json`)
Reused as they are: `app.title`, `player.hello`, `keepAwake.hint`, `public.join`, `public.address`, `refusal.*`,
`common.ok` and `theme.*`. The narration `lobbyWaiting` comes from `content/`.

| Key | Persian text | Shown |
|---|---|---|
| `player.join.title` | کی هستی؟ | join, top |
| `player.join.hint` | اسمت رو پیدا کن و بزن؛ اگه نیست، یه بازیکن تازه بساز. | join, lobby open |
| `player.join.running` | بازی شروع شده؛ اگه اسمت اینجاست، بزنش. | join, game running |
| `player.join.allTaken` | همهٔ اسم‌ها گوشی دارن؛ اگه اشتباه شده، به خدا بگو. | join, running, none free |
| `player.join.none` | خدا هنوز بازی رو نساخته. همین‌جا بمون، خودش باز می‌شه. | join, no game |
| `player.join.closed` | خدا این بازی رو بست. منتظر دست بعدی باش! | join, right after a close |
| `player.join.taken` / `player.join.last` | گرفته شده / دفعهٔ قبل | under a claimed tile / remembered tile |
| `player.join.new` | بازیکن تازه | last tile, sheet title |
| `player.new.name` | اسمت (تا ۱۲ حرف) | new player |
| `player.new.photo` / `player.new.photoAgain` | عکس بگیر یا از گالری بردار / یه عکس دیگه | new player |
| `player.new.pick` | یا یکی از این شکلک‌ها: | new player, only with art |
| `player.new.busy` | یه لحظه، دارم عکس رو آماده می‌کنم… | while shrinking and uploading |
| `player.new.go` | بریم تو بازی | new player button |
| `player.new.photoFailed` | عکس نرسید؛ فعلاً با حرف اول اسمت هستی. خدا بعداً می‌تونه عوضش کنه. | toast |
| `player.lobby.wait` | تا خدا نقش‌ها رو پخش کنه، یه نفس بکش. | player lobby |
| `player.lobby.count` / `public.lobby.count` | {n} نفر اومدن / {n} نفر اومدن | lobby lists |
| `player.seat` | صندلی {n} | phone header |
| `player.card.hold` / `player.card.release` | برای دیدن نقش، نگه دار / ول کنی، کارت پنهان می‌شه. | card back / under card |
| `player.card.paper` | نقشت رو با کارت کاغذی گرفتی؛ بعد از شب معارفه اینجا هم میاد. | paper cards, before registration |
| `side.citizen` / `side.mafia` | شهروند / مافیا | card face, reference |
| `player.ref.open` / `player.ref.title` / `player.ref.back` | راهنمای نقش من / راهنما / برگرد | under card / reference |
| `player.ref.limits` / `player.ref.example` | چیزایی که باید بدونی / یه مثال | reference, own role |
| `player.ref.roles` / `player.ref.glossary` | همهٔ نقش‌ها / کلمه‌های بازی | reference |
| `player.roster.title` / `player.roster.out` | بازیکن‌ها / بیرون | roster |
| `player.out` | این بازی برای تو تموم شد؛ بشین و تماشا کن، فقط چیزی لو نده! | home, when out |
| `phase.dealt` / `phase.morning` | نقش‌ها پخش شد / صبح | phone header, laptop board |
| `phase.day` / `phase.ended` | روز {n} / بازی تموم شد | phone header, laptop board |
| `public.none` | هنوز بازی‌ای ساخته نشده؛ خدا داره آماده می‌شه. | laptop, no game |
| `public.lobby.empty` | هنوز کسی نیومده… کی اولیه؟ | laptop lobby |
| `public.dealt` | نقش‌ها پخش شد؛ یواشکی نگاهش کنید! | laptop board after dealing |

## Reported, not adapted
- **Art wiring:** the plan says S10 "reads `assets/manifest.json`" and architecture names `GET /assets/*`. But the
  server serves only `dist/`, and S10 owns no server path. Decision 1 bundles the art instead. Architecture
  "HTTP" then needs a one-line note.
- **"A list of all roles":** the player view has no game role list, and player code may not import the engine.
  Decisions 3 and 7 handle this.
- **Mockup voice:** «با رها کردن، کارت پنهان می‌شود» is formal. UX14 wants «تو», so the table rewords it.
- **Photo code:** it is duplicated in `shared/photo.ts` because `god/` is not S10's. S11 may switch God to it.
- **Day numbers:** the mockup says «روز دوم» (ordinal), while S9 and the table use «روز {n}» with Persian digits.

## M2 device check (after `PASS: S10`)
Use one iPhone, one Android phone, two more phones, and the laptop on the real Wi-Fi. Write per phone model and
browser in `plans/S10/verification.md`.
1. `npm run start`. Open `/screen` full screen on the laptop. God scans the terminal QR.
2. God creates a game (B). The laptop shows the QR and address and **no PIN**.
3. Phones join by the QR: an iPhone with a **camera photo**, one with a **gallery photo**, an Android phone. Try
   a **duplicate name**: you should see «این نام گرفته شده».
4. God adds one phoneless player. Then the setup (does it scroll badly on the iPhone?), seating and the automatic deal.
5. On each phone, hold the card: only your own role shows; it hides on release and after 4 s. Read the guide: is
   the Persian right (the S5 content review)? For the phoneless player, use God's «نشون دادن نقش».
6. Lock one iPhone and one Android phone for 60 s: they come back without a tap. Reload one phone: same screen.
7. Leave a phone on the dark night screen for 5 minutes: it stays on.
8. Close the game («منو», then hold «بستن بازی»): the phones show «خدا این بازی رو بست», the laptop is back to
   waiting, and no role shows anywhere.
9. Second game with **paper cards**: deal, register on the introduction night with one deliberate mismatch, fix
   it; after the night each phone shows the registered role.
10. During a lobby, stop the server (Ctrl+C) and start it again: every phone and the laptop come back by themselves.
11. Compare the iPhone screens with `plans/S10/shots/` (WebKit). Note anything that looks off.
12. Engine steps: read the test names in `plans/S4/`, `S6/` and `S7/verification.md` and say OK or what is wrong.
13. Answer these, or say "later": S6, a tied player leaves during the death lottery; S7, the Beautiful Mind
    target leaves before the card is published; S4, an override set to off keeps the use spent; S5, R7 vs R14.
