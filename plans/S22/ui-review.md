# S22 UI review

Written by the coordinator from the ui-reviewer agent's report (round 1; read-only agent). Shots in `plans/S22/shots/`.

**UI review:** FAIL (round 1)

1. **High: the roster is cut off again in theme B (S14 problem).** `public-tv-day-challenge-alone.png`: before the first speaker the
   «نوبت‌های بعد» panel lists all 9 living players, so the stage grows (panel bottom ~595 px); the roster's top border is ~603 px
   and the seat numbers ۱ to ۱۰ are cut off at 720. Other day shots have the roster at ~557 to 695. Fix, in
   `src/client/themes/b/public/Day.tsx`: stop the queue from setting the stage height (cap at 7 rows plus a «+۲» line, or let the
   queue column scroll or clip inside a fixed height). Add a check that fails when the roster's bottom is past 720 or the
   stage's bottom is past the roster's top; theme B has no entry in `layout-a.json`, so nothing caught this.
2. **High: the queue panel overlaps the roster in theme A.** `public-tv-day-challenge-alone-a.png`: `layout-a.json` records
   stageBottom 591.2 and roster top 572 (19 px overlap); the last row («بهرام») crosses the roster avatars. Same cause (9
   queue rows). Fix: the same cap or scroll in `src/client/themes/a/public/Day.tsx`; assert `stageBottom <= roster.top` for
   every public tv shot (the S15 check compared them but did not flag this).
3. **Low: the challenge panel looks empty when no turn is waiting.** Both `public-tv-day-challenge-alone` shots: a box with only
   the heading «چالش», repeating the label above the timer. Fix: a single pill, or hide the box when `day.waiting` is empty.

Checked and fine: «توی نوبت مریم» only when a turn waits; the speaking highlight on the right player in both themes; the
«بیرون» badge on سارا; RTL, Persian digits and joining; contrast and main text size; no role name on any public screen; the look
matches S14/S15 and the mockups.

---

# Round 2 (after fix round 1)

Written by the coordinator from the ui-reviewer agent's report.

**UI review:** PASS (round 2)

1. Fixed: theme B `public-tv-day-challenge-alone.png`: the queue shows 6 names then «+۳»; stage bottom 494.4, roster 556 to 696 (all 10
   seat numbers inside 720).
2. Fixed: theme A `public-tv-day-challenge-alone-a.png`: stage bottom 503.2, roster top 572 (69 px gap); no public day shot in
   `layout-a.json` or `layout-b.json` has the stage past the roster top or the roster bottom past 720; S22.sh check 9 guards it.
3. Fixed: the empty-looking box is a small centred «چالش» pill (it still repeats the label above the timer; accepted).
New checks: the «+n» row is digits only, readable (B 22 px, A 20 px); the waiting-turn shots show 7 names and «چالش / توی نوبت مریم» in
full; all four shots 1280×720; RTL, digits and joining correct; contrast good; the speaking highlight on the right player; the
«بیرون» badge on سارا; no role name on any public screen.

Optional polish for `/tweak`: the «+۳» row sits under the avatar column, not the name column; align it with the names.
