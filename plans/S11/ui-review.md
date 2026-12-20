# S11 screen review, round 1: FAIL (ui-reviewer, 2026-12-20)

Written by the coordinator from the reviewer's report. Shots: `plans/S11/shots/`. Most severe first.

1. `public-tv-morning-dead`, `-inquiry`: the dead player's name is about 24 px Ruqaa, the smallest line on the card,
   unreadable across a room. Fix: name biggest on the card (display face, at least 64 px, mockup `.t2`), the
   "left us last night" line below at 28 px or more.
2. `public-tv-dawn`, `-morning-*`: roster names and seat digits about 14 px, under the 20 px public minimum. Sun glow
   and minaret line sit on seats 6 and 7, which vanish. Fix: 20 px or more; move sun and minaret below the strip or
   give the strip a dark backing.
3. `public-tv-morning-inquiry`: the inquiry heading runs into the arch curve on the left. The role shows only as tiny
   Ruqaa inside a placeholder star. Fix: start below the curve; role name in Vazirmatn, 24 px or more, under the emblem.
4. `god-phone-night-step`, `-detective`, `-card`: hint panel and undo toast leave about 2 rows of tiles; "no shot",
   "no action" and seats 10 to 12 need a scroll. Fix: smaller who-wakes block and tiles (mockup: 74 px tiles, 12 px
   wake line), or hint panel only after a tap with the toast over it. Every target and the no-action tile fit a 390 px
   phone without scrolling.
5. `god-phone-night-overview`: the last button is cut off at the bottom. Fix: pin it in the sheet footer outside the
   scroll, with safe-area padding.
6. `god-phone-night-*`: the overview button sits top-left, out of thumb reach. Fix: beside "Next" or in the bottom bar.
7. `god-phone-night-resolution`: the ribbon still says step 9 of 9 with no segment lit, and nothing shows a line can be
   flipped. Fix: ribbon names the night result; a small flip icon on each tappable line.
8. Night step dots light only the current step; the mockup also marks finished steps (`.d` colour).
9. `god-phone-log`: identical rows ("moved to next step") cannot be told apart. Fix: add night or step number (still no
   names or roles).
10. `public-tv-dawn`: only "morning" on an empty sky; the mockup says "morning of day n". Needs the day number in the
    public view (`src/views`, not S11's): **not to be fixed in S11**, open point.

No problems: RTL order, Persian digits, letter joining, no white on God's night screens, no secrets on player or public
screens.
