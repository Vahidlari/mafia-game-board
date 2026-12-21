# S15 UI review

Written by the coordinator from the ui-reviewer agent's report (round 1; read-only agent). All 39 `-a` shots in
`plans/S15/shots/`, compared with `docs/design/mockups/a-noir.html`, the ux-spec tokens and Typography, and the S14 B shots.

**UI review:** FAIL (round 1)

1. **High, cut off at 1280×720.** `public-tv-lottery-flipped-a.png`: the roster is pushed below the bottom edge. Fix: once
   the cards are flipped drop or shrink the tie panel, and let the stage shrink so the roster always fits.
2. **High, the speaker cannot be read from across the room (S14 #3 again).** `public-tv-day-speaking-a.png`,
   `-day-challenge-a.png`: name ~22 px, «صندلی ۳» ~13 px in muted ink, squeezed inside the ring. Mockup: speaker block beside
   the ring, name in Lalezar 64 px, seat 18 px. Fix: name ≥ 56 px, seat ≥ 22 px; the ring keeps only the time and its label.
3. **High, roster under 20 px and the «بیرون» badge unreadable (S14 N1 again).** Every A public day, morning, lottery and
   card shot: names and seats ~13 px, avatars ~44 px, badge ~10 px dark red on near-black under the tile; out players' names
   almost invisible. Fix: avatars ≥ 64 px; names and seats ≥ 20 px; badge ≥ 18 px, `#c8323c` fill with ink text, inside the
   portrait box; out names at full ink, only the portrait dimmed. Reference: B's `plans/S14/shots/public-tv-day-speaking.png`.
4. **Medium, tally (S14 #4).** `public-tv-day-tally-a.png`: rows ~20 px, each count ~1000 px from its name. Fix: rows ≥ 32 px
   in a centred panel ~640 px wide, count next to the name.
5. **Medium, outcome (S14 N5).** `public-tv-day-outcome-a.png`: «می‌ره دفاع» ~26 px in a thin panel over ~300 px of empty
   stage. Fix: the outcome in the ring slot, Lalezar ~48 px, name ≥ 40 px.
6. **Medium, morning.** `public-tv-morning-dead-a.png`, `-morning-inquiry-a.png`: the dead player's name is an 18 px chip;
   in the mockup it is the 40 px display headline. Fix: Lalezar ≥ 48 px; inquiry label «دکتر» ~14 px → ≥ 22 px.
   `public-tv-dawn-a.png`: «صبح روز ۱» is a corner title; centre it large (S14 #7).
7. **Medium, end scene.** `public-tv-end-a.png`: names and seats ~13 px, the «برنده» pill ~10 px, role names ~16 px; losers'
   and out players' names almost invisible (S14 N3); the title in a corner, not under a centred spotlight. Fix: names ≥ 22 px
   full ink, roles ≥ 24 px, pill ≥ 18 px, title centred in the spotlight.
8. **Medium, lottery size (S14 #5).** `public-tv-lottery-a.png`, `-flipped-a.png`: cards ~110×150 px, «قرمز» ~14 px, name under
   the card ~18 px. Fix: cards ≥ 160 px wide, all text ≥ 22 px.
9. **Low, the space before the digit collapses (S14 #8).** `player-phone-night-a.png` reads «شب۱». Fix: no-break space with
   padding, or the digit in Vazirmatn.
10. **Low, role card shape.** `player-phone-role-card-a.png`, `-day-other-a.png`, `-out-a.png`, `-paper-a.png`: the card is
    ~square (350×340); the mockup card is tall (290×440). The back shows a rosette with a four-point star, not the mockup's
    round wax seal. Fix: portrait ~2:3. Accept the back if `assets/cardbacks/a.svg` is the approved S12 art.
11. **Low, turn screen.** `player-phone-day-turn-a.png`: the ring label «نوبت اصلی» and the mockup's «بعد از تو: …» line are
    missing, the lower half is empty. Fix: add them with existing keys where they exist.
12. **Low, a B look inside A.** `player-phone-join-new-a.png`: the reused `NewPlayer` shows B's arch frames on navy and teal.
    Fix: round frames and A colours under `[data-layout="a"]`.
13. **Low, contrast on phones.** `player-phone-day-other-a.png`, `-out-a.png`, `-end-a.png`: the «بیرون» chip and struck-through
    out names have low contrast. Fix: ≥ 4.5:1.
14. **Cosmetic, wide word gaps in Lalezar** («شب‌های  مافیا», «کی  هستی؟», «شهروندان  بردن!», «روز  ۲»). Fix: check A titles'
    `word-spacing` and letter-spacing.
15. **Note.** No theme A last-10 shot on the public screen (red at the last 10 s is shown only on the phone). Fix: add
    `public-tv-last10-a`.

**Passes:** RTL, Persian digits and joining; the noir palette, grain, amber glow and Lalezar titles; the phone ring amber then
`#c8323c` at ۰:۱۰; the public ring large with Lalezar digits ~70 px; the S14 speaking-highlight problem (N2) does not recur;
no role name in any A day, card, out, midday, lottery or role-card-back shot (only the inquiry emblem, the player's own card
face and the `*-end-a` shots); the public night and midday screens, the night phone, lobby, QR and join screens fit and read
well; nothing cut off on phones.

---

# Round 2 (after fix round 2)

Written by the coordinator from the ui-reviewer agent's report.

**UI review:** FAIL (round 2)

Round-1 findings: 1, 2, 3, 4, 8, 9, 12, 13, 14, 15 fixed. 5 mostly fixed (outcome ~44 px, name ~40 px; ~250 px empty stage left, as
S14 R3-3). 6 fixed except the inquiry label «دکتر» ~20 px (22 asked). 7 mostly fixed (title centred; names and roles 20 to 22 px
full ink; the «برنده» pill text still ~15 px, 18 asked). 10 accepted for the user (card now 2:3; the rosette back comes from
`assets/cardbacks/a.svg`; the user should confirm the rosette or ask for the mockup's round wax seal, via `/tweak`). 11 accepted
(«نوبت اصلی» added, larger ring; the «بعد از تو» line needs a speaking queue in `PlayerView`, views are frozen in S15:
follow-up).

New, required to pass:
- **N1 (High).** `public-tv-card-a.png`: the roster is cut off at the bottom of 1280×720 (names and seats below the frame); the
  bigger portraits and text pushed it down. Fix: a flexible stage (`min-height:0`, shrink the panel) so the roster is always
  inside 720 px; shrink the icon and padding of the last-move card on the TV.
- **N2 (High).** `public-tv-lottery-a.png` (before any flip): the header, the 40 px tie line and the lottery panel fill the frame
  and no roster is visible. Fix: hide or shrink the tie headline while the lottery panel is up, or show both in one row; the
  same flexible stage as N1. Also add a check to `scripts/checks/S15.sh`: the roster's bottom edge ≤ 720 in every public `-a`
  shot.

Polish, can go to `/tweak` if the user agrees:
- N3: `public-tv-lottery-a.png` hint «هر کی یه شماره بگه…» ~20 px muted: ≥ 22 px normal ink.
- N4: `god-phone-theme-a.png` timer reads «۰ :۴۲» with a gap before the colon (the round-2 word-spacing may spread to the God
  ring): `word-spacing:0` on timer text.
- N5: the «وصله» connection chip moves between scenes (`public-tv-dawn-a.png` right y≈160; `public-tv-end-a.png` top right;
  others top left): one fixed corner.
- N6: inquiry label «دکتر» ≥ 22 px in `public-tv-morning-inquiry-a.png`; «برنده» pill ≥ 18 px in `public-tv-end-a.png`.

Passes: RTL, Persian digits and joining; the noir palette with no B look left in A; the night phone and public night; the
last-move card has its own frame; only the running speaker highlighted; no role name in any day, card, out, lottery, midday or
role-card-back shot (roles only in `*-end-a`, the player's own card, the last-move card and the inquiry emblem); everything fits
on phones; every other public `-a` shot fits 1280×720 with text ≥ 20 px.

---

# Round 3 (after fix round 3)

Written by the coordinator from the ui-reviewer agent's report.

**UI review:** PASS (round 3)

N1 fixed (`public-tv-card-a.png`: the whole roster shows, bottom edge 696 ≤ 720; the TV last-move icon ~64 px). N2 fixed
(`public-tv-lottery-a.png`: the tie is one compact row, the roster shows below at 572 to 696; the flipped shot fits as well).
`layout-a.json` records a 1280×720 viewport for all 19 public shots; where a roster is shown its bottom is ≤ 696 (502 in dealt,
602 in end) and every day stage ends above 572. N3 fixed (hint ~24 px full ink). N4 fixed (`god-phone-theme-a.png` reads «۰:۴۲»).
N5 fixed (the connection chip top-left in every laptop scene; none in night and midday, accepted). N6 fixed («دکتر» ~26 to 28 px;
the «برنده» pill larger). No new blocking problem; RTL, digits and joining correct; contrast good; no overflow; role names
only in `public-tv-end-a.png`, the last-move card and the inquiry emblem.

Polish for `/tweak` (not required):
1. The roster strip names look ~18 px and the seat numbers smaller (judged by eye, not measured) in `public-tv-day-speaking-a.png`,
   `-card-a.png`, `-morning-dead-a.png`: names 20 to 22 px, seats 20 px in `.a-strip` (the strip ends at 696, so there is room).
2. `public-tv-day-outcome-a.png`: the «نوبت‌های بعد» panel lists only the player already shown as the headline; hide it then.
3. Carried over for the user: the card back (rosette or the mockup's round wax seal, item 10) and the «بعد از تو» line (item 11).
