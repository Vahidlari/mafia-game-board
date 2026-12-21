## Summary
**What you get.** The laptop gets a short, finished moment for each scene in every theme. It plays only when God taps
and never lasts more than 4 s. Night falls: A's room goes dark and the lamp comes on; B's moon rises and the stars twinkle
a few times; C's desk goes carbon and the folder slides shut. C gets a dawn: the morning report slides in. A and B get an
elimination moment on the day outcome, and C's case file slides in under its stamp. The last-move card on the phone and
the lottery and published cards on the laptop now turn over from their back. A laptop that reloads, or a phone that comes
back from the lock screen, shows the scene's last frame and does not play it again. The midday sleep is still. Phones move
only the role card and the last-move card. C's «بیرون» stamp no longer thumps on phones, and on the laptop it thumps once,
when the player goes out. With reduced motion every move becomes a fade. `README.md` gets a game-night checklist. No new
Persian text, no rule or view change.
**What you do.** Approve decisions 1 to 8. Re-run `npm run review` after the build to watch the motion, which stills cannot
show. Then the M6 device session: the real game-night rehearsal.
**Open checks.** H(S16), the M5 session, was deferred on 2026-12-21 and is not done. The M4 session (S13, S14, S19 to S22)
is also deferred and not done. S18 is planned on your go-ahead to carry on. D13 wants M5 done or waived before M6 closes.
**Risky.** (1) A test that measures every animation the laptop starts against God's commands is new and timing-sensitive
on 8 GB. It reads frames, not wall-clock guesses. (2) The settle-on-load hook touches both shells: any earlier test that
opens a page *after* the command and still expects motion would break (none found, see facts). (3) New veils and slides in
C must keep C's 4.5:1 contrast (lesson of S17), so contrast is measured on every theme-C shot from the start.
(4) About 27 more shots (to about 235).

**Decisions (my pick in bold).**
1. **Scenes play only when the change arrives live.** After the first view that follows a (re)connect, both shells call
   `finish()` on every animation (`shared/motion.ts`). So a reloaded laptop or a woken phone shows each scene's last
   frame. A page load is not a God command (acceptance 3; Reported 1). Other option: replay on every load.
2. **The midday sleep is still in all themes** (no twinkle in B, the lamp shows at once in A). It starts when the last
   defense timer runs out, with no God command (Reported 2). Other option: animate it and break acceptance 3.
3. **Phones animate only the role card and the last-move card (ux-spec "Motion").** C's polaroid «بیرون» stamp is static
   on phones (Home, End). On the laptop it thumps only the first time this page sees that player go out (Reported 3).
4. **Card flip polish:** the last-move card (A, B) and the lottery cards and published card (A, B, C) show their theme's
   back first, then turn to the face: a two-sided turn of 500 to 600 ms with `perspective`, played once. C's last-move card
   and C's published card keep the paper slide (C's motion language). The role card stays as built.
5. **The lobby line stays as S10 built it:** a `lobbyWaiting` narration line picked by the number of arrivals, changing
   only when someone joins, with no fade. A timed rotation would loop on the laptop without God (Reported 4). No new
   narration lines: `content/` is not owned, and new lines would need the strong model and your review.
6. **Reduced motion covers player and public pages and God's console:** only `opacity` animates, and B's dawn `filter`
   change applies at once. God's two progress fills (the fake-wake pause bar, the press-and-hold undo) keep their
   `inline-size` fill. They are feedback, not moves, and are listed as the only exceptions.
7. **Measure contrast on every theme-C shot and on every new `-rm` shot, and fix what it finds** (S17 UI round 3 #4: C's
   lobby address line). The other option is to measure the new shots only.
8. **README stays English, like the rest of the file** (owner's notes, not app text; `.md` is not scanned). It fixes three
   stale lines: S2 not built, netcheck as `start`, review "both themes".

No owned-path widening and no gate change are needed: the matrix row (`src/client/` except `net/`, `README.md`,
`tests/e2e/`, `tests/shots/`) covers the shells, the themes, `shared/`, the shot runner and the review re-run (no
tracked output).

## Prerequisites and traced facts (checked 2026-12-21, HEAD `09b5e4e`)
- V(S17) PASS (`plans/S17/verification.md:36`). V(S16) PASS, and H(S16) deferred (`plans/S16/verification.md:40`). Plan
  line 1 "S17". No `plans/ACTIVE`, the tree is clean, Node `v24.24.0`, Chromium-1259 and WebKit-2405, 13 GiB free, eight
  global checks armed.
- **Already built (not redone):**
  - Role card reveal 200 to 300 ms, hidden at once and after 4 s (S10, S15, S16).
  - Last-move card plays once: B `b-flip` and A `a-turn` 600 ms (half turns, no back shown), C `c-slide` 400 ms.
  - Lottery flips of 500 ms in all three themes.
  - Dawn: A `a-smoke` 3 s, B sun and sky 3 s.
  - Morning items: A `a-news` 500 ms, B `b-news` 400 ms, C `c-news` plus the stamp thump.
  - C stamp thump of 180 ms; C day outcome stamp.
  - End scenes: A about 2.6 s, B 3.4 s, C 2.2 s.
  - Night: A `a-lamplight` 600 ms, B stars finite to exactly 4 s (S11 decision 10).
  - Reduced-motion blocks in `a.css`, `b.css`, `c.css`, `god.css` and `base.css`; e2e reduced tests for A and C (S15,
    S16), none for B. End-within-4-s tests for A and C.
  - No `infinite` in `src/client`. The ring and fuse have no transition.
  - Lobby line from narration (3 `lines_fa`).
  - README: firewall, hotspot and netcheck sections, but no checklist.
- **Missing:**
  - Night fall in C, and a veil in A and B (the screen cuts to night).
  - Dawn in C. Day-outcome entry in A and B; C's outcome file has no entry.
  - Published card has no motion in any theme.
  - Card backs are never shown in a flip.
  - B has no reduced-motion test.
  - No test of per-scene budgets or of "no animation without God".
- `src/server/app.ts:130`: an expired timer runs `timerElapsed` as `system`; `elapseTimer` (`engine/day/timer.ts:50`)
  clears it; `isMidday` (`themes/b/public/midday.ts:9`) then turns true, with no God command (decision 2).
- C's `Polaroid.tsx:17` renders `Stamp … thump` for every out player, on phones too (`player/Home.tsx`, `player/End.tsx`).
- `PublicView` carries no undo marker (`src/views/types.ts`), so a client cannot tell an undo from a step forward
  (Reported 5).
- Tests that read motion open their pages before the command: `theme-a.spec.ts:201`, `theme-c.spec.ts:202,272`,
  `theme-a-day.spec.ts:151`, `theme-c-day.spec.ts:174`. So decision 1 does not change them. The builder re-greps
  `getAnimations|animationName|animatedProperties` before coding; a conflict is `BLOCKED:`, never a test edit.

**Owned paths:** `src/client/` except `src/client/shared/net/`, `README.md`, `tests/e2e/`, `tests/shots/`.

## Files and interfaces
- `shared/motion.ts` (new):
  - `useSettle(snapshot)`: a layout effect that runs once per connect, on the first `view` after `status` becomes open,
    and calls `document.getAnimations().forEach(a => a.finish())`.
  - `useFreshOut(playerId, alive, audience)`: true only on the laptop, and only the first time this page sees `alive`
    turn false after the settle.
  - Both shells (`player/PlayerApp.tsx`, `public/PublicApp.tsx`) call `useSettle`. God's console is untouched.
- Themes, per the scene table below:
  - `themes/{a,b,c}/public/{Night,Midday,Outcome,PublishedCard,Lottery}.tsx`, `c/public/Morning.tsx`,
    `{a,b}/player/LastMove.tsx`, `c/Polaroid.tsx`;
  - CSS in `a.css`, `b.css`, `c.css`. Every new keyframe is prefixed (`a-`, `b-`, `c-`) with a reduced-motion override.
  - Logical properties only, no new `transition` other than `transition: none`, no overlay left above text after its
    scene, and no new text.
  - Card backs come from `shared/ui/CardArt` and the existing card-back assets. The face is in the DOM only where it is
    already allowed (drawer's phone; laptop after God's call or publish).

| Scene (God command) | A | B | C |
|---|---|---|---|
| Night fall (`startNight`, `callNight`) | dark veil 600 ms, lamp from 400 ms | sky veil 600 ms, moon rises 800 ms, stars ≤ 4 s | carbon veil 500 ms, folder slides shut 400 ms |
| Dawn (`confirmNight`) | built | built | report sheet slides in 400 ms |
| Day outcome (`applyVote`, `eliminate`) | panel fade 400 ms, spotlight swell 600 ms | scale-and-fade 400 ms | file slides 400 ms, stamp built |
| Lottery (`pickLottery`) / published card (`publishCard`) | back→face 500 / 600 ms | same | back→face 500 ms / slide 400 ms |
| Midday | still | still (no twinkle) | still |

- `README.md`: "Game night checklist" covers:
  - the day before (`npm run netcheck` on the venue Wi-Fi with two phones; charge);
  - before guests (`npm run start`, firewall, `/screen` full screen or mirrored to the TV, pair God, optional spare God
    phone);
  - joining (same Wi-Fi, lobby QR; hotspot fallback);
  - during (key `g` if God's phone is lost; phones reconnect by themselves; a restart resumes);
  - after (`Ctrl+C`; finished games in `data/history/`).
  - Review timing: 283 s for three themes (S16 verification).
- Tests: `tests/e2e/s18-helpers.ts`:
  - `watchMotion(page)`: a rAF sampler records each Animation seen running with first-seen time, effect timing,
    keyframe properties and target;
  - `timed(node)`: wraps `node.send` to log God command times;
  - `sceneOf(…)`.
  - Specs `motion.spec.ts`, `motion-phone.spec.ts`.
- Shots: `tests/shots/ctx.ts` `open(…, { reducedMotion })`. `states/motion.ts` opens the page, sends the command, waits
  4.2 s and shoots. `run.ts` routes names containing `-rm` to the new `motion-s18.json` (`{name, viewport, bottom,
  scrollHeight, small[], low[]}`) before the theme branches, so `layout-{a,b,c}.json` keep their format. It also runs
  `measureContrast` on every `-c` shot into `contrast-c.json` (decision 7).

## Tests first (tag `@S18`, Chromium and WebKit, each seen failing before the code)
1. `[UX10] in theme {a|b|c} each laptop scene starts within 1 s of God's command and ends within 4 s: night fall, dawn, a death in the morning, an elimination, the lottery flip, the published card and the end` (×3)
2. `[UX10] in theme {a|b|c} no animation runs on the laptop without a God command in the second before it: players joining, timers running out, the midday sleep, a reload and a server restart` (×3)
3. `[UX10] with reduced motion in theme {a|b|c} only opacity animates on the laptop and the phones, in every scene and on the role and last-move cards` (×3)
4. `[UX10] in theme {a|b|c} the drawer's phone turns the last-move card over once within 600 ms; a reopened phone shows it face up and still` (×3)
5. `[UX10] in theme {a|b|c} phones animate only the role card and the last-move card` (×3)
6. `[UX14] in theme {a|b|c} the laptop's lobby line is a narration line that changes only when a player joins` (×3)
7. `[SECRECY:player] in every theme the last-move card's face is only in the drawer's DOM, and the role card's face only while it is held`
8. `[SECRECY:public] in every theme the laptop's DOM holds no lottery face before God calls its number and no card name or text before God publishes it`

How they measure:
- Test 1 reads timing from the Animation objects: `start` is the first-seen time, and each animation ends at `delay +
  duration × iterations`. Each scene needs at least one animation, start − command ≤ 1000 ms and end − start ≤ 4000 ms.
  Every `finished` promise must resolve within 4500 ms of the command.
- Test 2 drives a whole game with defense time 2 s, two in defense ending by time, a closed vote and the end. Every
  animation first seen running must have a logged God command 0 to 1000 ms before it.
- Test 3 uses the `MOVES` list of `s15-helpers.ts` and also forbids `filter`.

## `scripts/checks/S18.sh` (frame of `S17.sh`; titles read from this plan, no Persian in the script)
1. `npm run build`, then e2e `--grep "@S18"`, then `--grep "with reduced motion.*@S1[56]|thumps.*@S16|\[UX1\].*@S1[456]|\[R23\].*@S1[456]|\[R16\].*@S1[456]|\[UX4\].*held.*@S10"`.
   Titles 1–8 (1–6 expanded to a, b, c) pass in both browsers, and every earlier case that ran passes.
2. Unchanged since the base:
   - `src/client/fa.json`, `src/client/god/`, `src/client/themes/recap/`, `src/client/shared/net/`;
   - `src/engine/`, `src/views/`, `src/protocol/`, `src/server/`, `content/`, `assets/`;
   - `tests/fixtures/`, `tests/helpers/`, `tests/review/`, `scripts/` (except this file).
   Every e2e title at the base is still there, and no earlier e2e file changed.
3. CSS in `src/client`: no `infinite`; for each `animation`, `delay + duration × iteration-count ≤ 4s` and duration
   ≥ 100 ms; no `transition` added except `transition: none`; logical properties only; each new keyframe has its theme
   prefix.
4. Shots exist for B, `-a` and `-c`: `public-tv-{night,dawn,morning-dead,day-outcome,lottery-flipped,card,end}-rm` and
   `player-phone-{card,card-shown}-rm`; the six base images still exist.
5. `motion-s18.json`: every laptop entry is 1280×720 with `bottom ≤ 720`, `scrollHeight ≤ 720` and `small` empty; `low`
   is empty everywhere. In `contrast-c.json`, `low` is empty for every entry.
6. `visible-text.json`: each `-rm` shot shows the same texts as its full-motion twin. No pre-end shot shows a role name it
   may not show (S16 check 10).
7. `src/client`: no `Intl.`, `toLocaleString`, `confirm(`, `alert(`, `.animate(` or `setInterval(` in theme files.
   `PlayerApp.tsx` and `PublicApp.tsx` call `useSettle`.

End with `FAIL: S18 checks (n)` and exit 1, or `ok: S18 checks`.

## Reported, not adapted
1. Acceptance 3 against reloads and reconnects: a remounted scene replays its animation without a God command
   (decision 1).
2. Acceptance 3 against the built midday: it starts on `timerElapsed` (system), and A and B animate it (decision 2).
3. ux-spec "Phones animate only the role card and the last-move card" against S16: C's out stamp thumps on phones
   (decision 3).
4. "Lobby waiting lines rotating" against "nothing loops for attention" and acceptance 3: a timed rotation would do
   both. Only 3 lines exist, and `content/narration.json` is not owned (decision 5).
5. UX5 says the public screen "returns quietly" after an undo, but an undo back into a scene replays it (≤ 4 s,
   God-triggered). Fixing it needs an undo marker in `PublicView` (`src/views/`, a core step).
6. Acceptance 2 says "only opacity", but God's progress fills animate `inline-size` (decision 6).
7. Still open from earlier steps (not S18's): the S16 fuse spark end (N1), the Markazi zero, C's night tiles and step
   bar, the Dizziness inference after the end (S17 decision 3), and the M4 tweaks.

## New Persian strings
None. `fa.json` stays byte-identical (check 2). No narration change.

| Key | Persian text | Where shown |
|---|---|---|
| — | — | — |

## Human check
M6 device session: the real game-night rehearsal in the chosen theme, on real phones and the laptop. Run the README
checklist from start to end, and confirm it is ready for the real night. Batched with S17's recap and history check.
H(S16) and the M4 check stay open until you do or waive them.
