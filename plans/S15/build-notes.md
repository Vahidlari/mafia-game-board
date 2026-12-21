# S15 build notes

Built from `plans/S15/plan.md` with decisions 1 to 9 as picked. No new Persian strings; `fa.json` is untouched.

## Changed
- `src/client/themes/a/`: `a.css`, `Ring.tsx`, `Seal.tsx`, `Arrivals.tsx`, `player/*` (Head, Join, Lobby, Home, RoleCard, Night, Turn, Speaking, LastMove, End, Reference wrapper, index) and `public/*` (Waiting, Lobby, Join, Board, Night, Morning, Day, Vote, Outcome, Midday, Lottery, PublishedCard, End, index). B's `NewPlayer` and `Reference` are reused inside `data-reused="b"`.
- Shells: `player/PlayerApp.tsx` and `public/PublicApp.tsx` pick the layout set by `view.theme` through typed tables (`PlayerLayouts`, `PublicLayouts`); `god/themes.ts` builds A.
- Tests: `tests/e2e/theme-a.spec.ts`, `theme-a-day.spec.ts`, `s15-helpers.ts`; `fixtures.ts` gets a `theme` option; `tests/shots/ctx.ts` gets `ctx.theme`; `states/themeA.ts` makes every B state an `-a` state; `states/player.ts` renames S10's `card` to `role-card` (decision 5).
- `scripts/checks/S15.sh` (all global checks were already armed).

## Existing test body changed (title kept word for word)
`tests/e2e/god-lobby.spec.ts` `[UX13] God pairs, the create screen pre-selects B with A and C greyed ... @S9`: its body asserted A disabled; A is now enabled by decision 1, so it asserts A enabled and C greyed with the coming-soon text. This follows from the approved decision, not a weakening.

## Evidence
- `tests-red.txt`: 26 of 26 `@S15` runs failed before the code (the first run); two tests were then fixed (their endings and one vacuous pass in WebKit) and re-run red; the second block of the file.
- After the build: `@S15` 26/26, full e2e 268/268 (Chromium and WebKit), vitest 349/349, typecheck and lint clean, `npm run shots` 138 images in `plans/S15/shots/` with no problems and no external requests.
- Checks 2 to 11 of `scripts/checks/S15.sh` pass when run on their own; check 1 (build and e2e) is run by `scripts/verify.sh S15`, which the coordinator runs.

## Notes
- The speaker's phone shows the Turn screen (ring only), so digits-of-seats are checked on another phone.
- The TV day and end scenes can scroll below 720 px with 12 or more players (as theme B); shots are cut at 1280x720.
- Not done here (not owned): God's Create preview still draws B's star in A's card (Reported 4); ux-spec Night line (Reported 6).

## Fix round 2 (UI review, 15 findings)
Fixed 1-9, 12-15 in `a.css`, `Ring.tsx`, new `Portrait.tsx`, public Day/Morning/Board/End/Lottery, phone Turn/Join; shots regenerated (139 images, new `public-tv-last10-a`); S15.sh check 9 lists `last10`, check 10 also asserts B's `role-card` shot names no role.
- 1: lottery cards carry the name inside, hint hidden after the first flip, outcome panel hidden once picks exist; fits at 1280x720.
- 2: speaker beside the ring (name 60 px, seat 24 px); ring keeps label and time.
- 3: portraits 64 px, names/seats 20 px, out badge 18 px `#c8323c` inside the portrait box; out names full ink (B's global `[data-alive=no] > bdi` dimming overridden under `[data-layout=a]`).
- 12: the sheet is portalled to the body, so `Join` marks `.sheet-layer` with `data-layout="a"` and `data-reused="b"` (an effect), then A styles apply. B's files untouched.
- 14/9: word-spacing tuned; phase titles with a digit get +0.18em, other titles -0.04em.
Decisions/conflicts:
- 10: the card is now 2:3 portrait; the back keeps the rosette from `assets/cardbacks/a.svg` (T8 plan art; not changed). Whether S12 approved a round wax seal instead is not recorded where I looked: for the user.
- 11: the ring label «نوبت اصلی» is added with the existing key `public.timer.*`. The «بعد از تو: …» line is NOT added: `PlayerView` carries no speaking queue, so it needs a view change (out of scope: views are frozen in S15). The lower half is filled by a larger ring instead.
- With 13+ players the public roster strip wraps to two rows and the scene can exceed 720 px (portraits stay at 64 px as asked).

## Fix round 3 (UI review round 2: N1 to N6)
- N1/N2 (`a.css`, end section): on wide screens the page holding `.a-day` is exactly 100dvh, the day body is a flexible stage
  (`flex: 1 1 0; min-block-size: 0`) and the roster strip does not shrink. When the lottery or the last-move card is up, the
  outcome (tie names and line) becomes one compact row (34 px line, 32 px names, 52 px portraits) instead of the 48 px
  headline. The TV last-move card has a 64 px emblem and tighter padding; the lottery cards follow the frame height
  (`clamp(160px, 26vh, 220px)`).
- N2 check: `tests/shots/run.ts` records, for every public `-a` shot, the roster box (`.a-board`, `.a-strip` or
  `.a-end__roster`) and the lowest edge of the day stage into `plans/S15/shots/layout-a.json`. `scripts/checks/S15.sh`
  check 12: the 14 public `-a` shots that have a roster must have one, every measured shot is 1280x720, the roster's
  bottom is <= 720 and the day stage ends above the roster's top. Measured now: roster bottom 696 in every day and morning
  shot, 502 dealt, 602 end; stage bottoms 321 to 544 against roster top 572.
- N3: lottery hint 24 px, ink colour.
- N4: the gap in «۰ :۴۲» on God's console is not word spacing: the shared timer puts each digit in a fixed 0.58em box and
  Lalezar's zero is narrow. Fixed in `themes/a/tokens.css` (theme A's own file, scoped to `[data-theme='a']`, loaded on the
  God page through base.css): the digit before the colon aligns to its end, the one after to its start; box widths unchanged
  so nothing jumps. `word-spacing: 0` on `.a-ring__digits` and theme A's `.timer__digits` as asked. No shared file changed.
- N5: in every laptop scene the connection chip is absolutely placed at the top, inline end (top left), 56 px band.
- N6: inquiry emblem name 28 px; «برنده» pill 22 px (Lalezar renders small, so above the asked 22/18).
- fa.json unchanged. Shots regenerated (139 images). typecheck, lint, vitest 349/349, `@S15` e2e 26/26 (Chromium and WebKit).
