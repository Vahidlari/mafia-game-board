# S16 plan — Theme C layouts («پرونده»)

## Summary
**What you get.** God can pick «پرونده» when he creates a game. Every player and laptop screen built in S10, S11, S14 and S22
gets its own dossier layout: cream paper, ink, manila folders, polaroid portraits and a red rubber stamp. Titles, names on
stage and digits are in Markazi Text. The speaker's case file holds his polaroid, his name in large type, and a burning fuse
with big digits under it. The fuse turns stamp red in the last 10 s. The roster is a row of polaroids. An out player gets a
red «بیرون» stamp inside his photo, and his name stays readable. The role card is a sealed manila folder with a «محرمانه»
stamp. It slides open while held. At night the phone and the laptop turn to carbon-copy charcoal. The rules, the texts and
what each screen may show stay the same as in A and B. God's console is unchanged: it already re-skins with C's tokens.

**What you do.** Decide 1 (owned paths, needed to build), 4 (strings: one is required), 11 (record C for remote review)
and 12 (two old tests flip «پرونده» from greyed to enabled). Approve the rest. The M5 device session follows this step:
one short game in A and one in C on real phones and the laptop.

**Risky.** (1) Size: about 25 components and a large CSS file, as in S15. (2) The 720 px laptop layout, which broke in
S14, S15 and S22 and in your M4 recording. This plan measures it from the start (12 and 20 players, the longest queue, the
«بیرون» stamp, the speaker's name, 20 px text, the speaking highlight). (3) About 44 more shots (about 183) on 8 GB.
(4) B's global classes reach C's shared parts; C overrides them inside `[data-layout="c"]`.

**Decisions (my pick in bold).**
1. **Needs you. Widen S16's owned paths by `src/client/player/PlayerApp.tsx`, `src/client/public/PublicApp.tsx` and
   `src/client/god/themes.ts`, as you did for S15 on 2026-12-21** (the shells pick layouts by `view.theme`; `isBuilt()`
   greys C). The orchestrator then edits S16's matrix row and section. Or (b): keep the paths; the build stops `BLOCKED:`.
2. **The shells pick by a typed record `{ a: playerA, b: playerB, c: playerC }[view.theme]`** (and the same for public).
   C's sets are typed `PlayerLayouts` and `PublicLayouts`, so C takes exactly B's props and sees no more data. `isBuilt` is
   true for all three.
3. **C writes its own component for every screen. It reuses only B's motif-free parts:** `player/NewPlayer.tsx`,
   `player/Reference.tsx` and `public/midday.ts`, wrapped in `data-reused="b"`. **They are restyled under
   `[data-layout="c"]` from the start**, because the reused form showed B's arches inside A (S15 review 12). C imports
   nothing from `themes/a/`.
4. **Strings: add the stamp (required) and the folder tab (flavour).** The step says the «محرمانه» stamp comes from
   `fa.json`, and no key holds it today (Reported 2). The other option is the stamp only. See the table below.
5. **Roster: polaroids, one row up to 12 players, two rows for 13 to 20**. Each photo is at
   least 64 px. The seat is a pencil number of at least 20 px in the photo's corner. The name is at least 20 px, full ink,
   up to two lines. The out stamp «بیرون» (`player.roster.out`) is at least 20 px, red, and stays inside the photo box,
   with the mockup's red strike over the photo. Only the photo is greyed. The other option, one narrow row with smaller
   names, breaks the 20 px rule.
6. **Timer: a fuse bar.** It is ink `#1f1c17` and turns stamp red `#b3261e` at 10 s, together with the digits. Its
   length is `inline-size` = remaining / duration, as in the mockup, burning from the inline-start side. The tip is a
   static spark. There is no CSS transition on length or colour (a test reads them exactly) and no CSS animation. Digits
   are in Markazi 700: at least 96 px on the laptop and about 150 px on the phone.
7. **Laptop day stage per the mockup, sized for 720 px.** The header holds the phase title, the stage and the alive
   count. The case file sits on the right: photo, name at 64 px (56 px past 7 letters), seat at 22 px or more, the timer
   label, the fuse and the digits. The queue sits on the left: S22's cap of 6 rows plus «+n». The challenge shows the
   «چالش» pill, plus «توی نوبت {name}» only when `day.waiting` is set (S22). The outcome takes the file's place, so no
   stale ring stays (S14 #1). The lottery's tie is one compact row (S15 N2). The stage is a flex area with
   `min-height: 0` above the roster, so nothing can push the roster down (S15 N1). `data-speaking` goes only on the owner
   of a *running* timer (S14 N2).
8. **Motion: paper slides of 250 to 400 ms, ease-out, and the stamp thump** (scale 1.15 to 1 in 180 ms). The thump plays
   on the morning «بیرون», an eliminated outcome, the red lottery card and the end's «برنده». The role card's face slides
   up out of the folder in 250 ms and hides at once on release. The last-move card slides out once (≤ 600 ms). The end
   lasts ≤ 4 s. Nothing loops. With reduced motion, only opacity changes.
9. **Art: S12's folder back (`assets/cardbacks/c.svg`) with the HTML stamp over it, and the shared emblems in ink inside
   polaroid frames.** Not the Gemini role portraits: `shared/art.ts` has no `portraits` kind (`shared/` is not owned),
   and only 10 of the 14 portraits exist.
10. **Shots: every B player and public state again as `-c`, plus `public-tv-last10-c` and two C-only 12-player day
    states:** `day-twelve-c`, a challenge before the first speaker (11 in the queue, one out), and
    `day-twelve-speaking-c`, a running long turn. The public `-c` shots are measured into `layout-c.json` (check 12).
11. **Record C for remote review: widen to `tests/review/game.spec.ts` and allow `scripts/review/run.mjs` and `page.mjs`
    to take `c` (a gate change, listed below). Run `npm run review` after the step.** Each change is one line: the
    `a`/`b` filters accept `c`, and the default becomes `b,a,c`. The other option: you see C only in `plans/S16/shots/`
    and on devices.
12. **Two old e2e tests assert «پرونده» greyed. Flip only those lines to "enabled, no «به‌زودی»" and keep the titles**
    (as S15 did; check 5 forbids retitling). The tests are `god-lobby.spec.ts` `[UX13] … A and C greyed … @S9`
    (lines 13-14) and `theme-a.spec.ts` test 1 `… «پرونده» stays greyed … @S15` (lines 17-18 and 25). Both titles then say
    something false, which is a `/tweak`. The other option is to retitle them, which breaks `S9.sh` and `S15.sh` on a re-run.

## Prerequisites and traced facts (checked 2026-12-21, HEAD `1419486`)
- V(S15) and V(S22) are met (`**Verifier:** PASS`). `plans/ACTIVE` is absent. Plan line 1: "Latest implemented step: S22".
  Armed: integrity, toolchain, offline, screenshots, strings-static, strings-rendered, rules-coverage, secrecy. Rules
  line "—". Node `v24.24.0`; Chromium-1259 and WebKit-2405 installed; 13 GiB free.
- **The tree is not clean:** `plans/.review-S22.log` is untracked and not ignored, and `integrity.mjs` counts untracked
  files, so the orchestrator must remove or commit it before the build (Reported 7).
- `themes/c/tokens.css` matches the ux-spec C column (stamp `#b3261e`, Markazi display and timer); `base.css` declares
  'Markazi Text' 400 and 700; `assets/cardbacks/c.svg` is a folder with no text (T8).
- `god/themes.ts`: `isBuilt = theme === 'a' || theme === 'b'`. The shells pick `view.theme === 'a' ? playerA : playerB`.
- S22 is in place: `PublicView.day.waiting?` (`src/views/types.ts:87`), and A and B render the challenge pill or panel
  from it. Shot state `day-challenge-alone` exists (fixture `dayTen`). A's `Day.tsx` holds `QUEUE_ROWS = 6`.
- `tests/shots/run.ts` measures `.{x}-board, .{x}-strip, .{x}-end__roster` and `.{x}-day__main > *, .{x}-day__side > *`
  for x = `a` (into `layout-a.json`, `-a` states) and `b` (into `layout-b.json`, every other public tv state). A `-c` state
  would fall into the B branch today.
- Day fixtures have 10 players; `nightTwelve` has 12 and `public.ts` `morning()` drives it by commands. E2e `toDay(node,
  n, …)` reaches day 1 with any n; `eliminate { cause: 'other' }` puts a player out. The engine allows 6 to 20 players.
- Only these existing tests assert C greyed: `god-lobby.spec.ts:13-14` and `theme-a.spec.ts:17-18,25` (decision 12).
- Review recording limited to `a`/`b`: `tests/review/game.spec.ts:12`, `scripts/review/run.mjs:8-9`, `page.mjs:26`.

**Owned paths:** `src/client/themes/c/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`,
`src/client/player/PlayerApp.tsx`, `src/client/public/PublicApp.tsx`, `src/client/god/themes.ts` (the last three only with
decision 1 (a)), `tests/review/game.spec.ts` (only with decision 11).

**Gate changes:** `scripts/review/run.mjs`, `scripts/review/page.mjs`. Only with decision 11, and only so the review
recording accepts theme `c`. No check script or global check changes. No new npm dependency.

## Files and interfaces
- `god/themes.ts`: `isBuilt` is true for `a`, `b` and `c`. The shells use the record of decision 2. Their comment is updated.
- `themes/c/player/index.ts` exports `playerC: PlayerLayouts` (`noteClass: 'c-note'`), `themes/c/public/index.ts`
  `publicC: PublicLayouts`; both import `../c.css`.
- `themes/c/player/`: `Head`, `Join` (wraps B's `NewPlayer`), `Lobby`, `Home` (polaroid roster, role card, morning list,
  out state, `top` slot), `RoleCard` (folder back with the stamp; face in the DOM only while held, via `player/useCard.ts`),
  `Night` (charcoal, dim title only), `Turn` + `Speaking`, `LastMove`, `End`, `Reference` (B's, wrapped).
- `themes/c/public/`: `Waiting`, `Lobby` (QR, `Address`, arrivals as polaroids), `Board`, `Night` (dark desk, a closed
  folder, no text), `Morning` (stamped report: «صبح روز n» centred, items, inquiry emblems at 88 px or more), `Day`
  (decision 7), `Vote`, `Outcome`, `Midday` (uses B's `isMidday`), `Lottery` (cards at least 160 px wide), `PublishedCard`,
  `End` (the winners' folder, «برنده» stamp, every role).
- `themes/c/Fuse.tsx`: B's `Ring` props and hooks (`data-ring`, `-size`, `-remaining-ms`, `-last10`, `-paused`,
  `-ring-who`, `-ring-seat`; `data-ring` stays, tests and review select it). Bar `.c-fuse__bar` in `.c-fuse__track`;
  `shared/useRemaining.ts`.
- `themes/c/Polaroid.tsx`: photo, seat number and out stamp (`data-out-badge`, inside `.c-pol__photo`), name below.
  `themes/c/Stamp.tsx`: a rotated stamp from a `fa.json` key, with an optional thump.
- `themes/c/c.css`: every class and keyframe starts with `c-`, and overrides of shared classes sit under
  `[data-layout="c"]`. Logical properties only. A paper-fibre texture from tokens. Public text is at least 20 px. A
  `prefers-reduced-motion` block. Layout classes the measurement reads: `.c-strip` (day and morning roster), `.c-board`,
  `.c-end__roster`, `.c-day__main`, `.c-day__side`.
- Contract (as S15): each C screen root carries B's `data-screen` value and `data-layout="c"`; C renders every B `data-*`
  hook with the same meaning; names in `<Name>`, the address in `Address`, digits through `shared/format.ts`.
- Tests: `tests/e2e/s16-helpers.ts` with `toDayC`, `longDayC` (`changeTheme` to `c` before dealing), `drawnByC` (html
  `data-theme=c`, every `[data-screen]` inside `[data-layout="c"]`, no `a-` or `b-` class outside `[data-reused]`),
  `fuseOf` (bar width, track width, background colour), `INK = 'rgb(31, 28, 23)'` and `STAMP = 'rgb(179, 38, 30)'`.
  Specs: `theme-c.spec.ts`, `theme-c-day.spec.ts`.
- Shots: `tests/shots/states/themeC.ts` maps every player and public state to `-c` (`ctx.theme = 'c'`,
  `fonts: ['700 20px "Markazi Text"']`), and adds `last10-c`, `day-twelve-c` and `day-twelve-speaking-c` (`nightTwelve`
  driven to day by commands, with one death). `run.ts` sends public `-c` states to `layout-c.json` through
  `measureLayout(page, 'c')`. It leaves `layout-a.json` and `layout-b.json` as they are (`S15.sh` and `S22.sh` read them).
  For `c` it also records: the roster box as the union of the strip and every (tilted) polaroid; `small` (visible text in
  `[data-layout="c"]` under 20 px, `{ size, text }`); `outBadges` (`{ inside, clearOfName }` per out polaroid); `who`
  (`{ size, seatSize }` of `[data-ring-who]`/`[data-ring-seat]`); `speaking` (ids with `data-speaking`); `ringRunning` (a
  `[data-ring]` with `data-remaining-ms` and no `data-paused`). Player `-c` shots record `overflowX` (`scrollWidth > innerWidth`).

## Tests first (tag `@S16`; each seen failing before the code; Chromium and WebKit)
1. `[UX10] God can pick «پرونده» when creating a game: all three themes are enabled with no «به‌زودی»; phones and the laptop show theme C's lobby; after dealing the theme is fixed`
2. `[UX10] every player and public screen of a theme-C game is drawn by theme C: lobby, role card, night, morning, day, vote, midday, lottery, card, out and end`
3. `[A5] in theme C the remaining time on the speaker's phone, God's console and the laptop agree within 300 ms`
4. `[UX4] in theme C the fuse burns down with the remaining time and turns stamp red at 10 s, on the phone and the laptop`
   (the width ratio is read at two times 2 s apart: it shrinks and matches remaining / duration within 3 %; colour
   `INK` at 11 s, `STAMP` at 9 s)
5. `[R24] in theme C an open accusation tally reaches the laptop only after God posts it; a closed vote never shows counts, only its outcome`
6. `[R23] in theme C the laptop shows one face-down card per tied player, flips each called number, and exactly one is red`
7. `[R16] in theme C only the drawer's phone shows the card before God publishes it; after publishing the laptop shows its name and text; other phones never show it`
8. `[UX1] in theme C after «پایان بازی» the laptop's end scene finishes within 4 s and every page shows every role; each phone shows its own role and the winners`
9. `[R32] in theme C a game with only Simple citizens and Simple mafia runs from lobby to the citizens' win`
10. `[R26] in theme C a challenge before the first speaker and between two turns shows the fuse with P's name and the «چالش» pill without «توی نوبت»; during S's turn it says «توی نوبت S»; the highlight is only on the running timer's owner`
11. `[UX10] in theme C the laptop keeps the polaroid roster inside 1280×720 with 12 and with 20 players, before the first speaker and in a turn: the stage ends above the roster, no text under 20 px, each «بیرون» stamp inside its photo and clear of the name, the speaker's name at least 56 px`
    (two players put out with `eliminate`; boxes read in the page)
12. `[UX10] in theme C the «بیرون» stamp thumps from scale 1.15 to 1 in 180 ms and the role card slides open in 200 to 300 ms`
13. `[UX10] with reduced motion theme C only fades: no running animation changes transform`
14. `[UX9] in theme C the timer, seats and counts show Persian digits and the timer digits use Markazi Text`
15. `[SECRECY:player] in theme C, from dealing to before the end no phone's DOM holds a role name other than its own and the public ones, nor a card it did not draw before publishing`
16. `[SECRECY:public] in theme C, from dealing to before the end the laptop's DOM holds no role name except public ones, no closed-vote count and no unpublished card`

Changed bodies (decision 12): in the two tests named there, only the lines (and comment) asserting C greyed change.

## `scripts/checks/S16.sh` (frame of `S15.sh`; toolchain already ran typecheck, lint and vitest)
1. `npm run build`. Then `awake npm run e2e -- --grep "@S15|@S16|@S22"`; keep a copy of `reports/e2e.xml`. Then
   `awake npm run e2e -- tests/e2e/god-lobby.spec.ts --grep "UX13"`. Across both reports, titles 1-16 pass in Chromium
   and WebKit. Every `@S15`, `@S22` and god-lobby `[UX13]` case that ran passes.
2. Every `t('…')`, `k="…"` and `titleKey="…"` in `src/client/` exists in `fa.json`. `data-latin` is `name` or `address`.
3. `fa.json`: every key at the base is unchanged. The new keys are exactly the approved rows below, text for text.
4. Unchanged since the base: `src/client/shared/`, `themes/a/`, `themes/b/`, `src/client/god/` except `themes.ts`,
   `player/` and `public/` except the two shells, `src/engine/`, `src/views/`, `src/protocol/`, `src/server/`,
   `content/`, `assets/` and `tests/fixtures/`. Also `tests/review/` except `game.spec.ts` (all of it without decision 11).
5. Every e2e title at the base is still there, word for word. Of the earlier spec and helper files, only
   `god-lobby.spec.ts` and `theme-a.spec.ts` changed. Every line removed from those two is a `//` comment or names `"c"`,
   `theme.c` or `comingSoon`.
6. Imports: `themes/c/` imports from `themes/b/` only the three parts of decision 3, and nothing from `themes/a/`. Only
   the two shells import `themes/c/`.
7. Every `data-*` name in `themes/b/{player,public}/*.tsx` (except the reused files) and in `themes/b/Ring.tsx` appears in
   `themes/c/`. Every C file that sets `data-screen` also sets `data-layout="c"`.
8. `themes/c/*.css` except `tokens.css`: every rule is `c-` or under `[data-layout='c']`, and every keyframe is `c-`.
   No `infinite`, no time over 4 s, and a reduced-motion block. A `c-` keyframe holds `scale(1.15)`, and an animation
   using it runs `180ms`. `Fuse.tsx` and the fuse CSS have no `transition` on the bar.
9. Shots exist, each with `-c`: `player-phone-{wait,join,join-new,lobby,lobby-avatars,reference-roles,role-card,
   card-shown,paper,reference,roster,night,morning,day-turn,day-last10,day-other,day-silenced,card,card-published,out,end}`
   and `public-tv-{none,lobby,lobby-avatars,dealt,night,last10,dawn,morning-dead,morning-none,morning-inquiry,
   day-speaking,day-challenge,day-challenge-alone,day-twelve,day-twelve-speaking,day-tally,day-outcome,midday,lottery,
   lottery-flipped,card,end}`.
10. `visible-text.json`: no role `name_fa` in the C day, card, out, midday, lottery, night and role-card shots, except
    public roles. `player-phone-end-c` and `public-tv-end-c` name every role of `end.json`. `public-tv-dawn-c` holds
    «صبح روز». `player-phone-role-card-c` holds the stamp text of `fa.json`.
11. Logical CSS only, no `Intl` digits, no `confirm(`/`alert(`/`prompt(`, and no `view.n`/`day.n` read in `themes/c/`.
12. `layout-c.json`, for every public `-c` shot:
    - It was shot at 1280×720. The roster stays inside 0 to 720. The stage bottom is at or above the roster top.
    - The shots that must have a roster have one: dealt, last10, dawn, the morning shots, the day shots, lottery, card
      and end.
    - `small` is empty. Every `outBadges` entry is inside its photo and clear of the name. At least one is measured in
      `day-speaking-c` and in `day-twelve-c`.
    - `who.size` ≥ 56 and `who.seatSize` ≥ 22 in `day-speaking-c`, `day-challenge-c`, `day-twelve-speaking-c`.
    - `speaking` is empty unless `ringRunning`, and then it holds exactly one id. It is empty in tally, outcome,
      lottery, lottery-flipped and card.
    - Every player `-c` shot has `overflowX` false.

End with `FAIL: S16 checks (n)` and exit 1, or `ok: S16 checks`.

## Persian strings (`src/client/fa.json`)
Theme C reuses every other key (`phase.*`, `public.*`, `player.*`, `end.*`, `side.*`, `timer.paused`, `theme.c`,
`player.roster.out` for the stamp «بیرون»).

| Key | Persian text | Shown | Decision 4 |
|---|---|---|---|
| `player.card.stamp` | محرمانه | phone, theme C: the red stamp on the closed folder of the role card | required |
| `public.caseFile` | پروندهٔ شمارهٔ {n} | laptop, theme C: the folder tab over the speaker's case file; n = his seat | recommended |

## Reported, not adapted
1. **Owned paths against scope.** "Enable C in the picker" and the architecture's "chosen by `view.theme`" need the three
   files of decision 1. This is the same gap S15 had.
2. **«محرمانه» is not in `fa.json`.** The step requires the stamp as HTML text from `fa.json`, so S16 needs at least one
   new key, although none was expected.
3. **The mockup's public sizes are below ux-spec Typography's 20 px minimum.** Polaroid names are 12 px, queue seats
   14 px, the header meta 15 px and the tab 12 px. The mockup also marks out players with a strike line only. The plan
   follows the 20 px rule and the «بیرون» stamp used in A and B (decision 5).
4. **The mockup's phone turn line «بعد از تو: …»** needs a queue in `PlayerView`, which is frozen (as S15 item 11). Its
   hint «چالش را با صدای بلند بده…» is the old R26 wording (S22 Reported 7). C leaves out both.
5. **Themes A and B with 13 or more players** wrap the roster past 720 px (S15 open point). They have no 12-player day
   shot, and you saw cut-off pages in the M4 recording. `themes/a` and `themes/b` are not S16's, so this needs a
   `/tweak` or a fix step that reuses check 12's measures.
6. Tweaks: God's create screen shows B's star on all three theme cards (S15 Reported 4); the `theme.comingSoon` branch
   in `Create.tsx`/`Players.tsx` becomes unused. ux-spec "Player phone, Night: no content" vs S14's dim title: C follows S14.
7. `plans/.review-S22.log` is untracked and would fail integrity; it is not S16's file to touch.
8. H(S14), the M4 device check, is still pending. D13 wants it done or waived before M5 closes at this step's check.

## Human check
M5 device session (see Summary). With decision 11, the review page shows C remotely before that.
