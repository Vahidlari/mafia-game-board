# S16 UI review

Written by the coordinator from the ui-reviewer agent's report (read-only; looked at all 44 `-c` shots, `layout-c.json`, the mockup
`docs/design/mockups/c-dossier.html`, plan decisions 5 to 10, and the S14, S15, S22 lessons). Round 1.

**UI review:** FAIL (findings 1 and 2 must be fixed to pass; the others go to the fix round or `/tweak`)

Passes: in every public `-c` shot the roster sits at 578.7 to 696 inside 720 and the stage ends at or above 503; `small` is empty; every
«بیرون» stamp is inside its photo and clear of the name; speaker name 64 px, seat 24 px; `data-speaking` only on a running timer; the
12-player day fits one row, the queue shows 6 names plus «+۵» or «+۴»; the fuse is ink and turns stamp red with the digits at ۰:۱۰ on phone
and laptop; the «محرمانه» folder, the charcoal night, cream paper, polaroids and red stamps match the mockup; RTL, Persian digits and
joining correct; no role name where it may not be (own card, reference, inquiry emblem, two end shots only).

1. **High: the join screen is broken.** `player-phone-join-c.png`: the profile polaroids stack in one column against the right edge;
   مریم, رضا and نگار are about 25 px wide (touch target under 44 px) and «بازیکن تازه» is pushed below the fold. Cause: `.c-tiles` has no
   rule in `c.css` (`Join.tsx:54` uses it). Fix: add a 3-column grid with a gap, as B's join does (`player-phone-join.png`). Owner: `c.css`.
2. **Medium: B's look inside C (S15 #12 again).** `player-phone-reference-roles-c.png`, `player-phone-reference-c.png`: the reused
   `Reference` still has B's arch-topped frames and the «شهروند» pill is grey on grey (well under 4.5:1). Fix: under
   `[data-layout="c"] [data-reused="b"]` use square manila or index-card frames and ink or pencil-blue pill text on paper (mafia stays
   stamp red). Owner: `c.css`.
3. **Medium: the inquiry emblem is too small.** `public-tv-morning-inquiry-c.png`: about 56×59 px; the plan needs 88 px or more.
   Owner: `themes/c/public/Morning.tsx` / `c.css`.
4. **Medium: the end scene is not a finale.** `public-tv-end-c.png`: 10 folders wrap 9 + 1 (one alone); the title «شهروندان بردن!» sits in the
   header corner, not a centred stamped headline; the «بیرون» stamps cover the seat tabs (۵, ۱۰). Fix: balanced 5×2 grid, centred large
   title or stamp, stamps below the seat tab. Owner: `themes/c/public/End.tsx` / `c.css`.
5. **Medium: tally only partly applied.** `public-tv-day-tally-c.png`: the panel sits in the right half, the left half is empty, names about
   20 px against 30 px counts. Fix: centre the panel (about 640 px) and names 32 px or more. Owner: `themes/c/public/Day.tsx` / `c.css`.
6. **Low: the «بیرون» stamp is hard to read from across a room.** `public-tv-day-speaking-c.png`, `-day-twelve-c.png`, `-morning-dead-c.png`,
   `-lottery-flipped-c.png`: the red strike runs through the stamp text and the stamp touches the seat tab (۱۲, ۸). Fix: strike under the
   stamp, paper fill on the stamp, stamp below the seat tab. Owner: `Polaroid.tsx` / `c.css`.
7. **Low: empty stage on laptop day screens.** about 130 px of empty paper between the case file (ends about 450) and the roster (578);
   the fuse track is only about 335 px (the mockup spans the file). Fix: taller file or full-width fuse. Owner: `c.css`.
8. **Low: outcome screen.** `public-tv-day-outcome-c.png`: plain text on paper, no folder or stamp; the «نوبت‌های بعد» panel lists only علی,
   already the headline. Fix: outcome in the case-file slot with a stamp; hide the queue when it only repeats the headline.
9. **Low: wide word gaps in Markazi titles (S15 #14 again).** «کی  هستی؟», «شب‌های  مافیا», «صبح  روز  ۱», «نقش‌ها  پخش  شد»,
   «شهروندان  بردن!». Fix: `word-spacing` on C display titles.
10. **Low: phone turn screen.** `player-phone-day-turn-c.png`, `-day-last10-c.png`: about 240 px empty between «نوبت توست» and the timer;
    it also shows `player.turn.hint` although plan Reported 4 says C leaves out the old R26 hint (A and B show it too). Fix: move the timer
    block up, and follow the plan or record the deviation.
11. **Low: small text and card face.** `player-phone-join-c.png`: «گرفته شده» is 12 px (`.c-tile small`), phone body text should be at
    least 15 px. `player-phone-card-shown-c.png`: the role name is about 35 px against 58 px in the mockup.
12. **Note:** the two-row 13 to 20 roster is asserted only in e2e test 11; no shot shows it. Consider a `public-tv-day-twenty-c` shot.

---

# Round 2 (after fix round 2)

Written by the coordinator from the ui-reviewer agent's report (read-only; looked at all 45 `-c` shots, `layout-c.json` (`small` empty
everywhere), the mockup, plan.md, build-notes "Fix round 2", `Fuse.tsx` and the fuse rules in `c.css`).

**UI review:** PASS (round 2; findings 1 and 2 fixed, the rest fixed or acceptable; N1 does not block)

Round-1 findings: 1 fixed (join: 3 columns, tiles about 216 px, «بازیکن تازه» above the fold); 2 fixed (guide: manila or paper cards,
no arches, «شهروند» pencil blue, «مافیا» stamp red); 3 fixed (inquiry box 96 px); 4 fixed (centred 5×2 end grid, centred rotated red
headline stamp, «بیرون» stamps below the seat tabs); 5 fixed (tally panel about 640 px, names and counts about 34 px); 6 fixed (stamp low in
the photo with a paper fill, strike under it); 7 mostly fixed (the fuse spans the file; about 115 px of empty paper above the roster is
acceptable); 8 fixed (outcome is a case file, repeated queue gone; see N2); 9 fixed (word gaps and joins read normally); 10 fixed
(timer block at the top); keeping `player.turn.hint` is acceptable (check 7 needs the hook; A and B show it; the text still matches S22);
the deviation from plan Reported 4 is logged in `build-notes.md`; 11 fixed (role name about 54 px, «گرفته شده» no longer 12 px); 12 fixed
(`public-tv-day-twenty-c.png`: 12 + 8 polaroids in two rows inside 720, stage ends about 407, queue 6 + «+۱۲», two out stamps).

New findings (none blocks):
- N1 Medium: the fuse spark is at the wrong end and the burn runs opposite to the mockup and plan decision 6 (`public-tv-day-speaking-c.png`,
  `public-tv-last10-c.png`, `player-phone-day-turn-c.png`, `-day-last10-c.png`): `.c-fuse__bar` is anchored at the inline-start (right in RTL)
  and the `::before` spark sits at that fixed end, so it reads as a progress bar with a knob. The mockup keeps the bar at the left
  (`transform-origin:left`) and burns away from the right. Fix: anchor the bar at the inline-end (remove the
  `[dir='rtl'] .c-fuse__track { justify-content: flex-start }` flip, or swap it) and keep the spark on the bar's moving inline-start edge; the
  width-ratio and colour tests are not affected. Owner: `c.css`.
- N2 Low: the outcome's case-file tab is empty (`public-tv-day-outcome-c.png`). Hide `.c-file__tab` with no seat or label it with the phase.
- N3 Low: Markazi draws ۰ as a large hollow circle at timer size, so «۰:۱۰» may be misread; try it on the M5 devices; if it confuses, draw
  the timer digits in a dot-zero font (Vazirmatn 700) and keep Markazi for names (`.c-fuse__digits`).
- N4 Low: tally rows are spread out (`public-tv-day-tally-c.png`): put the name next to the avatar, the count at the end.
- N5 Low: with `word-spacing: -0.06em` the gap between words looks like the ZWNJ gap inside a word (`public-tv-dealt-c.png`,
  `public-tv-lottery-c.png`): use `-0.03em` or Markazi titles only.

Secrecy and digits: every phone shows only its own role; no public screen shows a role name except the inquiry emblem and the end; Persian
digits, RTL and joining are correct; join targets at least 44 px; night screens quiet charcoal; public text at least 20 px.
