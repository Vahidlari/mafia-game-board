# S14 UI review

Written by the coordinator from the ui-reviewer agent's report (round 1; the reviewer is read-only). Shots in
`plans/S14/shots/`, compared with `docs/design/mockups/b-tile.html` and the ux-spec tokens.

**UI review:** FAIL (round 1)

1. **High: the outcome is cut off.** `public-tv-day-outcome.png`: the outcome panel runs past the bottom of the 720 px
   frame, «می‌ره دفاع» is cut in half and the roster is pushed off screen. The stage says «دفاع» while a paused «نوبت اصلی»
   ring, the queue and the old tally are still shown. Fix: with an outcome shown, hide the ring, queue and stale tally
   (or let the outcome replace the ring); fit inside 1280×720; rebuild the shot state as a real defense outcome.
2. **High: the «بیرون» chip is detached.** In `public-tv-day-speaking`, `-day-challenge`, `-day-tally`, `-lottery`,
   `-lottery-flipped` and `-card` the chip wraps onto its own line at the bottom-left of the roster bar, far from its
   seat. Fix: put the chip inside each roster tile and keep the row from wrapping.
3. **High: the speaker cannot be read from across the room; layout differs from the mockup.** `public-tv-day-speaking`
   and `-day-challenge`: name ~20 px and «صندلی ۳» ~15 px in muted ink under the arch; the mockup has the name inside the
   arch in Aref Ruqaa at 56 px. Fix: name inside the arch in the display face ≥ 56 px, seat ≥ 20 px; challenge panel on
   the right and queue on the left as in the mockup (today both are on the left, the right third is empty, and the
   header «روز ۲» sits in a corner instead of centred).
4. **Medium: text below the 20 px minimum on the public screen.** Tally rows (`public-tv-day-tally.png`), queue names,
   «صندلی n», the lottery «قرمز», card text (`public-tv-card.png`); on `public-tv-end.png` role names ~15 px and out
   players dimmed so «مافیای ساده» and «پدرخوانده» are nearly unreadable. Fix: tally rows ≥ 32 px; end-grid role names
   ≥ 22 px with less dimming on out players.
5. **Medium: tally and lottery small and off-centre.** `public-tv-day-tally.png`, `-lottery.png`, `-lottery-flipped.png`:
   the column is centred near x≈800 instead of 640; lottery cards ~100 px. Fix: centre the column when there is no side
   panel; lottery cards ≥ 160 px.
6. **Medium: the end scene is plain.** `public-tv-end.png` is a grid with a title and no scene art for the winning side.
   Fix: a winning-side backdrop behind the title in line with the B mood.
7. **Low: the dawn roster hides the art.** `public-tv-dawn.png`: the roster bar covers the sun and dome; «صبح روز ۱» is
   a small corner title. Fix: raise the roster or make it more transparent; a large centred title as in the mockup's `.t2`.
8. **Low: the space before the digit collapses in the display face.** `player-phone-night.png` reads «شب۱», the dawn
   title «روز۱». Fix: a wider/no-break space with padding, or set the digit in Vazirmatn.
9. **Low: a speaker highlight stays on.** The "speaking" ring remains on one player in `public-tv-day-tally`,
   `-lottery`, `-lottery-flipped`, `-card`. Fix: set `data-speaking` only while a speaker with a timer exists.
10. **Low: the timer arc in `player-phone-day-turn.png` may be too short** (about 39% at ۰:۳۱; a 60 s turn would give
    about 52%). Fix: check the arc divides by the turn's current total (including +15 s) and the shot's state matches.
11. **Low: stacked cards look alike.** `player-phone-card.png` and `-card-published.png`: the last-move card and the
    role-card back are the same gold arch. Fix: give the last-move card its own frame.

**Passes:** RTL and Persian joining and digits; the phone turn ring (turquoise to saffron `#f3a542` at ۰:۱۰); the
midday scene (one small sparkle near «کوتاه» should move); the dim night phone; no role name on any day, card, out,
midday or lottery shot (every role only in the `*-end` shots). The card flip animation cannot be judged from stills.

---

# Round 2 (after fix round 2)

Written by the coordinator from the ui-reviewer agent's report.

**UI review:** FAIL (round 2)

Round-1 findings: 1 fixed (outcome fits 1280×720). 2 fixed, but causes N1. 3 fixed (name ~56 px in the arch, seat 22 px,
centred title, panel right, queue left). 4 mostly fixed (tally 32 px, queue 22, card text 24, end role names 24; leftovers
N4, N5). 5 fixed. 6 partly fixed (see N3). 7 title fixed, art not: `public-tv-dawn.png` roster still sits over the sun
(lower the roster to the bottom edge or start the sun ~60 px higher). 8 fixed. 9 NOT fixed (see N2). 10 accepted, not a
defect (`tests/shots/states/day.ts` extends the turn by 20 s, total 80 s, 31/80 = 39 %, arc ≈ 139°). 11 fixed.

Must fix to pass:
- **N1 (Medium).** The «بیرون» badge (`.b-tag--over`, `inset-block-start: 30px`, `src/client/themes/b/b.css` ~line 1548)
  covers the lower portrait and the top of the out player's name; «سارا» and «علی» cannot be read in `public-tv-day-speaking`,
  `-day-challenge`, `-day-outcome`, `-day-tally`, `-lottery`, `-lottery-flipped`, `-card`. Fix: keep the badge inside the
  portrait box (top ~14 px, no taller than the portrait) or put it in place of the seat number; the name stays fully visible.
- **N2 / finding 9 (Low, but required).** Wrong player keeps the teal speaking ring on the public screen (a challenge,
  outcome, tally, lottery, card). Cause: `src/client/themes/b/public/Day.tsx` line 32 `speaking = !!view.timer` is true for a
  paused timer and line 91 marks `day.speaker` instead of the player the timer belongs to. Fix: mark `view.timer.playerId`,
  only while that timer is running (not paused).

Can go to the user as accepted if he agrees:
- **N3 (Low, contrast).** `public-tv-end.png`: the citizens' sun glow sits behind the second row, lowering contrast under
  «شهروند ساده» and «برنده»; out players' names are still grey (notes say only the portrait is dimmed). Fix: glow to the top
  or behind the title or under 40 % opacity behind text; out players' names at full ink, only the portrait dimmed.
- **N4 (Low).** `b.css` line 1060 `.b-ring[data-size='tv'] .timer__text` is 19 px; make it ≥ 20 (22 to match the label).
- **N5 (Low).** `public-tv-lottery*.png`: «هر کی یه شماره بگه…» ~20 px muted; `public-tv-day-outcome.png`: the outcome is a
  thin ~24 px row above an empty stage. Fix: muted lines ≥ 22 px normal ink; outcome ~40 px, or in the arch slot when the
  ring is hidden.
- **N6 (Cosmetic).** `public-tv-card.png`: the card name appears twice (title and the body prefix). Drop the prefix on the TV.

Passes: RTL, Persian joining and digits; everything fits 1280×720; the night phone; the midday scene; no role name in any
day, card, out, midday or lottery shot (roles only in `*-end` shots).

---

# Round 3 (after fix round 3)

Written by the coordinator from the ui-reviewer agent's report.

**UI review:** PASS (round 3)

N1 (badge inside the portrait, names readable), N2 / finding 9 (the teal ring only on the player whose running timer it is;
none in outcome, tally, lottery, card shots), finding 7 (sun clear of the roster, large centred title), N3 (glow behind the
title only, out players' names at full ink), N4 (TV ring text 22 px), N5 (lottery hint ~22 px, outcome in an arch panel at
~48 px), N6 (card name once) are all fixed. Every public shot fits 1280×720; RTL, Persian digits and joining correct; public
text ≥ 20 px; no role name in any day, card, out, lottery or midday shot (roles only in `*-end` shots).

Not blocking, left for `/tweak`:
- R3-1: `public-tv-dawn.png`: a thin dark minaret line pokes up through the roster at x≈640; the dome is mostly hidden behind it.
- R3-2: `public-tv-midday.png`: one sparkle still sits on the word «کوتاه» (x≈478, y≈480).
- R3-3: `public-tv-day-outcome.png`, `public-tv-day-tally.png`: ~200 px of empty stage between the panel and the roster.
- R3-4: `public-tv-card.png`, `public-tv-lottery*.png`: a double-width gap between the last name chip and the sentence.
