# S23 UI review, round 1 (ui-reviewer report, written by the coordinator)

**Verdict: PASS.** No blockers.

- God's end-screen button «همه‌چی رو به همه نشون بده» shows correctly in themes A, B and C: full width, pinned at the bottom in thumb reach, the only control apart from «منو». After the reveal it is gone and the undo toast «این رو لپ‌تاپ یا گوشی‌ها دیدن؛ برای واگرد نگه دار.» takes its place.
- The revealed laptop recap fits 1280×720 in all three themes. In `layout-recap-pages-revealed.json` every page has bottom 696, `scrollHeight` 720, `small` empty and at most 6 lines a column.
- On the revealed phones, the Dizziness pick («حسین با کارت گیجی، امید رو گیج کرد») and the note «گیج بود؛ اثری نداشت» appear in A, B and C. `layout-s23.json` lists no text under 15 px. All 12 S23 entries in `contrast-{a,b,c}.json` have `low: []`.
- The unrevealed (S17) recap looks the same as the S18 shots. `dom-s23.json` counts 0 Dizziness rows, 0 void marks and 0 buttons on `player-phone-end-recap*` and `public-tv-recap*`. The Mayor pass «شهردار از قدرتش استفاده نکرد» appears in the revealed player states in all three themes and not in the unrevealed player recap.
- Out rows on God's end screen still read as out in A and B (dashed border, dark avatar, «بیرون» pill). The phone recap header is slightly larger and otherwise unchanged.

## Findings (none block)
1. **Low** (a design call already approved, decision 4): one tap on the pinned bottom button reveals the secrets to every screen, and the button sits where a thumb rests while scrolling. Undo cannot make people un-see it (`god-phone-end-reveal{,-a,-c}.png`). Possible tweak: keep the button out of the sticky slot, or add a short pause after scrolling before a tap counts.
2. **Low**: in theme C on the phone the note is bold dark ink (`--accent-dim`), close to the colour of the role «کارآگاه» beside it, so it reads as plain text, not as "no effect" (`player-phone-end-recap-revealed-c.png`). A, B and the C laptop (red) set it apart. Fix: a cue beyond weight (italic, a leading mark, or a darker red passing 4.5:1 on `#d6bd86`, for example about `#8a1c16`).
3. **Low**: in the dizzy Detective's row the role wraps onto the second line just before the note, so it reads «کارآگاه گیج بود؛ اثری نداشت» with no clear break (`player-phone-end-recap-revealed.png`, `public-tv-recap-revealed.png`). Fix: the note on its own line or a separator.
4. **Low**: with the 0.6 fade gone in A and B, out names and roles are at full brightness; the dashed border and «بیرون» pill carry "out" alone (`god-phone-end.png`, `god-phone-end-reveal-a.png`). Optional: `--text-dim` at 4.5:1 or more.
5. **Info, coverage gap**: no image shows a Mayor call on the laptop after the reveal (the laptop shot is page 9 of 11; the Mayor passes on days 2 and 6 are on other pages, measured but not photographed).
6. **Info**: the revealed laptop note and role text are about 20 px, the minimum, and the note is the smallest text on the page.
