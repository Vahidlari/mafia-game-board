# S15 plan — Theme A layouts («شب نوآر»)

## Summary
**What you get.** God can pick «شب نوآر» when he creates a game, and every player and laptop screen built in S10,
S11 and S14 gets its own noir layout. The look: near-black rooms lit by one warm amber lamp, a still film grain,
Lalezar poster lettering for titles, names and digits. The speaker stands in an amber spotlight inside a plain ring
timer that turns blood red in the last 10 s. The role card is a dark card with the amber wax seal and opens with a
slow fade. The morning feels like smoke at dawn. At the end a spotlight slowly opens on the winners, then every role
is shown. The rules, the texts and what each screen may show are the same as in B. God's console is unchanged; it
already re-skins with A's tokens. Theme C stays greyed until S16.

**What you do.** Decide decision 1 (owned paths; without (a) the step cannot be built) and decision 4 (new strings or
none). Approve the rest. There is no device check in this step: it is batched into the M5 session at S16. Because you
are remote, the S21 review page (after S15) can show theme A as well.

**Risky.** (1) It is a lot of layout code: about 20 components and one large CSS file that mirror B. (2) The shots
run grows by 39 images (about 140 in total) on 8 GB. (3) B's style sheet is global, so its unprefixed classes
(`.avatar`, `.emblem`, `.sheet`, `.title`, `.page`) also style A's shared parts. A overrides them inside its own
roots. (4) The S14 device check is still pending (Reported 2).

**Decisions (my pick in bold).**
1. **Needs you. Widen S15's owned paths by three files: `src/client/player/PlayerApp.tsx`,
   `src/client/public/PublicApp.tsx`, `src/client/god/themes.ts`.** The step as written owns only `themes/a/`,
   `fa.json` and the tests. The shells import B's screens directly, and `isBuilt()` greys A in the picker, so A cannot
   be shown or picked without these three files (Reported 1). On approval the orchestrator also edits the S15 row
   and section of the implementation plan. Or: (b) keep the paths, and the build stops with `BLOCKED:`.
2. **The shells pick the layout set by `view.theme`:** `a` uses A's set; `b` and `c` use B's (until S16). A typed
   table forces each A screen to take exactly B's props, so A sees the same data and no more.
3. **A writes its own component for every screen.** It reuses only three B parts that carry no B motif:
   the new-player form (`player/NewPlayer.tsx`, with the avatar picker and photo upload), the role reference page
   (`player/Reference.tsx`) and the midday rule (`public/midday.ts`). These are wrapped in `data-reused="b"`. Or:
   copy them too (a second copy of the upload logic). A skin over B's components is rejected by UX10.
4. **No new Persian strings: A reuses every existing key** (UX10: content is identical in every theme, and you have
   less to read while remote). Or: three noir flavour lines (table below), used only in theme A.
5. **Fix a lost B shot.** S10's role card and S14's last-move card are both named `player-phone-card`, so the second
   overwrites the first (this is S14's "98 PNGs for 99 renders"). Rename S10's state to `role-card`. A gets
   `role-card-a` and `card-a`. Or: leave B alone and name only A's shots apart.
6. **e2e `@S15` = the S14 flow in theme A (S14's Tasks line) plus A's own checks: 13 tests.** These are the
   timer sync, the 10-s colour, tally posting, the lottery flip, the card flip on the drawer only, the end reveal,
   the Simple-roles game, both secrecy cases, the theme pick and lock, a screen-by-screen layout walk, reduced
   motion and digits. Or: rerun all 20 S14 tests in A (about twice the e2e time).
7. **Timer: a plain ring with no arch, amber `#f0a646`, blood red `#c8323c` from 10 s, digits in Lalezar** (ux-spec
   Typography). The colour has no transition, so a test can read it exactly.
8. **Motion: slow fades and light swelling, 300 to 600 ms, ease-out.** The role card reveals with a 250 ms fade, as
   in the mockup. The last-move card turns over once (≤ 600 ms) and stays face up (as B). The end scene lasts ≤ 4 s:
   the spotlight swells, then the roster appears. The grain is static and nothing loops. With reduced motion, only
   opacity changes.
9. **Art: the shared emblems tinted amber under a spotlight, and S12's wax seal card back (UX11).** Or: the funny role
   portraits. Not now: their captions are in English, detective and professional are missing, and S12 flagged film
   imagery. That fits better as a later theme.

## Prerequisites and traced facts (checked 2026-12-21)
- HEAD `77aff42` (adds S21 to the plan; no code change since `2a04b2d`), tree clean. `plans/S14/verification.md`:
  `**Verifier:** PASS`. `**Human check:** pending`, deferred by you on 2026-12-21 (Reported 2).
- Armed: integrity, toolchain, offline, screenshots, strings-static, strings-rendered, rules-coverage, secrecy.
  S15's Rules line is "—", so `[R#]`/`[UX#]` in titles are labels. Node `v24.24.0`. Playwright browsers are present
  (`chromium-1259`, `webkit-2405`; T3 is out of date). Disk: 13 GiB free (T2 said 20).
- `themes/a/tokens.css` matches the ux-spec A column (bg `#0a0a0c`, accent `#f0a646`, danger `#c8323c`, Lalezar
  display and timer). `base.css` declares `@font-face` Lalezar from `assets/fonts/` (T12).
  `assets/cardbacks/a.svg` is the amber seal with no text (T8). `artUrl('cardbacks','a')` resolves it.
- `Shell.tsx` sets `<html data-theme>` from `view.theme`. `JoinView`, `PlayerView` and `PublicView` all carry `theme`
  (the join view and the no-game view carry `lastTheme`). The engine refuses `changeTheme` after dealing
  (`themeLocked`, `tests/engine/core.test.ts:79`).
- `player/PlayerApp.tsx` and `public/PublicApp.tsx` import B's screens directly. Their header comment says this
  holds "until themes A and C are built". `god/themes.ts`: `isBuilt = theme === 'b'`, used by `Create.tsx` and
  `Players.tsx`.
- Test tooling: `tests/e2e/s13-helpers.ts` `toDay(…, beforeDeal)` and S14's `longDay(…, beforeDeal)` let a test call
  `changeTheme` to `a` before dealing. `tests/e2e/fixtures.ts` and `tests/shots/ctx.ts` load fixture events
  verbatim. Every fixture's `GameCreated` says `theme: 'b'`.

**Owned paths:** `src/client/themes/a/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`,
`src/client/player/PlayerApp.tsx`, `src/client/public/PublicApp.tsx`, `src/client/god/themes.ts` (the last three
only with decision 1 (a)).

No gate changes. No new npm dependency. Nothing changes in themes B and C, `shared/`, the rest of `god/`, the engine,
the views, the protocol, the server, `content/`, `assets/` or `tests/fixtures/`.

## Files and interfaces
- `god/themes.ts`: `isBuilt` is true for `a` and `b`. The picker in Create and in the lobby then enables A, and
  Create pre-selects A when it was the last theme (UX13).
- `player/PlayerApp.tsx`: export `type PlayerLayouts = { Join, Lobby, Home, Turn, LastMove, Night, Reference, End }`,
  each typed as B's component (`typeof BJoin`, …), plus `noteClass`. The hooks stay where they are and run first.
  Then `const L = view.theme === 'a' ? playerA : playerB`, and the routing is unchanged.
  `public/PublicApp.tsx`: the same with `PublicLayouts = { Waiting, Lobby, Board, Night, Morning, Day, Midday, End }`.
- `themes/a/player/index.ts` exports `playerA: PlayerLayouts`. `themes/a/public/index.ts` exports
  `publicA: PublicLayouts`.
- `themes/a/player/`: `Head`, `Join` (wraps B's `NewPlayer`), `Lobby`, `Home` (roster, role card, morning list, out
  state, `top` slot), `RoleCard` (seal back; the face is in the DOM only while held, via `player/useCard.ts`),
  `Night` (dim title only), `Turn` + `Speaking`, `LastMove`, `End`. `Reference` is B's (decision 3).
- `themes/a/public/`: `Waiting`, `Lobby` (QR, address, arrivals), `Board`, `Night` (dark scene, a faint lamp, no
  text), `Morning` (smoke, «صبح روز n», items, inquiry emblems at 88 px), `Day` (spotlight speaker, ring, challenge
  pill, queue, roster), `Vote`, `Outcome`, `Midday` (uses B's `isMidday`), `Lottery`, `PublishedCard`, `End`.
- `themes/a/Ring.tsx`: the same props and data hooks as B's `Ring` (`data-ring`, `data-size`, `data-remaining-ms`,
  `data-last10`, `data-paused`, `data-ring-who`, `data-ring-seat`). The bar has class `a-ring__bar`. It uses
  `shared/useRemaining.ts`.
- `themes/a/a.css`: every class and keyframe name starts with `a-`. Overrides of shared classes sit under
  `[data-layout="a"]`. Logical properties only. A static grain overlay (an SVG `feTurbulence` data URL, `www.w3.org`
  namespace only, at 10 % opacity). `prefers-reduced-motion` turns every move into a fade.
- Contract: each A screen root carries B's `data-screen` value and `data-layout="a"`. Every `data-*` hook B renders
  in `themes/b/{player,public}/` and `Ring.tsx` (outside the reused parts) is rendered by A with the same meaning.
  Player names go in `<Name>` (`data-latin="name"`), the address in `Address`. Digits come from `shared/format.ts`.
- Tests: `tests/e2e/fixtures.ts` gets a `theme` option (default `null` = as stored). It replaces the theme in the
  fixture's `GameCreated`. Specs: `theme-a.spec.ts`, `theme-a-day.spec.ts`, helpers `s15-helpers.ts`.
  `tests/shots/ctx.ts` gets `ctx.theme`, honoured by `startGame` (fixture theme), `noGame` (prefs `lastTheme`) and
  `god('createGame')`. `tests/shots/states/themeA.ts` maps every B player and public state to an `-a` state with
  `fonts: ['20px Lalezar']`. `states/player.ts`: `'card'` becomes `'role-card'` (decision 5).

## Tests first (tag `@S15`; each seen failing before the code; Chromium and WebKit)
1. `[UX10] God can pick «شب نوآر» when creating a game; phones and the laptop show theme A's lobby; «پرونده» stays greyed; after dealing the theme is fixed`
   (picker on the God page; a lobby switch A→B→A changes both pages live; after `deal`, `changeTheme` is refused
   with `themeLocked` and the pages stay `data-layout="a"`)
2. `[UX10] every player and public screen of a theme-A game is drawn by theme A: lobby, role card, night, morning, day, vote, midday, lottery, card, out and end`
   (on each: `html[data-theme=a]`, `[data-layout="a"]`, and no element with a `b-` class outside `[data-reused]`)
3. `[A5] in theme A the remaining time on the speaker's phone, God's console and the laptop agree within 300 ms`
4. `[UX4] in theme A the ring turns blood red at 10 s: amber at 11 s, red at 9 s` (`dayTimer` with `theme: 'a'`;
   `rgb(240, 166, 70)` then `rgb(200, 50, 60)`)
5. `[R24] in theme A an open accusation tally reaches the laptop only after God posts it; a closed vote never shows counts, only its outcome`
6. `[R23] in theme A the laptop shows one face-down card per tied player, flips each called number, and exactly one is red`
7. `[R16] in theme A only the drawer's phone shows the card before God publishes it; after publishing the laptop shows its name and text; other phones never show it`
8. `[UX1] in theme A after «پایان بازی» the laptop's end scene finishes within 4 s and every page shows every role; each phone shows its own role and the winners`
9. `[R32] in theme A a game with only Simple citizens and Simple mafia runs from lobby to the citizens' win`
10. `[UX10] with reduced motion theme A only fades: no running animation changes transform` (role card, card flip,
    end scene; `emulateMedia({ reducedMotion: 'reduce' })`, keyframes read from `getAnimations()`)
11. `[UX9] in theme A the timer, seats and counts show Persian digits and the timer digits use Lalezar`
12. `[SECRECY:player] in theme A, from dealing to before the end no phone's DOM holds a role name other than its own and the public ones, nor a card it did not draw before publishing`
13. `[SECRECY:public] in theme A, from dealing to before the end the laptop's DOM holds no role name except public ones, no closed-vote count and no unpublished card`

## `scripts/checks/S15.sh` (frame of `S14.sh`; toolchain already ran typecheck, lint and vitest)
1. `npm run build`; `caffeinate -d -i -u npm run e2e -- --grep @S15`; each title above, as a literal list, passed in
   both Chromium and WebKit.
2. Every `t('…')`, `k="…"` and `titleKey="…"` in `src/client/` exists in `fa.json`. `data-latin` is `name` or `address`.
3. `fa.json`: every key at the base commit is unchanged. New keys are either none or exactly the rows below, text
   for text (decision 4).
4. Unchanged since the base commit: `src/client/shared/`, `src/client/themes/b/`, `src/client/themes/c/`,
   `src/client/god/` except `themes.ts`, `src/client/player/` and `src/client/public/` except the two shells,
   `src/engine/`, `src/views/`, `src/protocol/`, `src/server/`, `content/`, `assets/` and `tests/fixtures/`.
5. Every e2e test title found in `tests/e2e/*.spec.ts` at the base commit still exists word for word.
6. Imports: `themes/a/` imports from `themes/b/` only `player/NewPlayer.tsx`, `player/Reference.tsx` and
   `public/midday.ts`. Nothing outside the two shells imports `themes/a/`.
7. Every `data-*` attribute name in `themes/b/{player,public}/*.tsx` (except `NewPlayer.tsx`, `Reference.tsx`) and
   in `themes/b/Ring.tsx` also appears in `themes/a/`. Every A screen file that sets `data-screen` also sets
   `data-layout="a"`.
8. `themes/a/*.css`: every class and `@keyframes` name starts with `a-` (overrides of shared classes only under
   `[data-layout="a"]`). No `infinite`. No duration above `4s`. A `prefers-reduced-motion` block exists.
9. Shots exist: `player-phone-role-card` (B) and, with `-a`: `player-phone-{wait,join,join-new,lobby,lobby-avatars,
   reference-roles,role-card,card-shown,paper,reference,roster,night,morning,day-turn,day-last10,day-other,
   day-silenced,card,card-published,out,end}-a` and `public-tv-{none,lobby,lobby-avatars,dealt,night,dawn,
   morning-dead,morning-none,morning-inquiry,day-speaking,day-challenge,day-tally,day-outcome,midday,lottery,
   lottery-flipped,card,end}-a`.
10. `visible-text.json`: no role `name_fa` in the A day, card, out, midday, lottery and role-card-back shots, except
    a shot's public roles. `player-phone-end-a` and `public-tv-end-a` name every role of `end.json`.
    `public-tv-dawn-a` contains «صبح روز».
11. Logical CSS only, no `Intl` digits, no `confirm(`/`alert(`/`prompt(` (as S14.sh 8). No `view.n`/`day.n` read in
    `themes/a/`.

## Persian strings (`src/client/fa.json`)
Decision 4, my pick: **none**. Theme A uses the existing keys (`phase.*`, `player.*`, `public.*`, `end.*`, `side.*`,
`timer.paused`, `theme.a`). The rows below are added only if you choose the noir lines. Each one is shown in theme A
only.

| Key | Persian text | Shown |
|---|---|---|
| `public.noir.lobby` | چراغ‌ها کم‌نور، درها بسته؛ یکی‌یکی بیاین تو. | laptop lobby, under the count |
| `public.noir.dealt` | نقش‌ها پخش شد؛ هر کی رازش رو نگه داره، این شهر گوش داره. | laptop after dealing (instead of `public.dealt`) |
| `public.noir.end` | پرده افتاد. | laptop end scene, above the winners line |

## Reported, not adapted
1. **Owned paths vs scope and architecture.** S15's In scope says "enable A in the theme picker", and the
   architecture says layouts are "chosen by `view.theme`" in the view shells. Yet S15 owns neither `god/themes.ts`
   nor `player/`/`public/`. Decision 1 asks for three files. S16 has the same gap and needs the same fix for `c`.
2. **Gate H(S14) is not met.** D13 and the matrix make S15 wait for the M4 check to be done or waived. You deferred it
   (2026-12-21, not waived). The orchestrator records your go before building. The check must still happen before M4
   is called finished.
3. **S10's role-card shot has been overwritten since S14** (decision 5 fixes it in `tests/shots/`).
4. **God's Create preview** draws B's eight-point star in all three theme cards (`god/Create.tsx`). A's card will show
   a star. For `/tweak` (a seal for A, a folder for C).
5. **Mockup A uses «⚡», «✓» and «⚠» characters.** A draws them as CSS or inline SVG shapes, not as text.
6. **ux-spec "Player phone, Night: no content, no light"** against S14 decision 2. A follows S14 (a dim title); the
   ux-spec line still needs a `/tweak`.

## Human check
Batched into the M5 device session at S16: one short game in A on real phones and the laptop. Before that, S21's
review page can show you A remotely.
