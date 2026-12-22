# S18 UI review, round 1 (ui-reviewer report, written by the coordinator)

**Verdict: FAIL.** One contrast failure blocks it. About 120 of the 235 images were opened: every S18 scene shot and every twin in A, B and C, plus a sample of the rest. Most God-console shots were not opened, because S18 leaves `src/client/god/` unchanged. The shots folder was regenerated while the review ran; the reviewer re-read the final JSON files and the S18 shots.

## Findings

**F1. Major: theme B out-player names on the phone fail 4.5:1**
- Images: `plans/S18/shots/player-phone-morning.png` (row ۳ «مریم»), `plans/S18/shots/player-phone-end.png` (rows ۳ to ۵), and the B `player-phone-card*` lists below the first screen.
- Cause: `src/client/themes/b/b.css:485-490` sets `[data-alive='no'] > .b-row__name { opacity: 0.4; filter: grayscale(1) }`. Ink `#f4eddc` at 0.4 over `#0b1533` is about 3.4:1.
- A and C already reset these names to `opacity: 1` (`a.css:1681`, `c.css:1291/1608`); B does not.
- Fix: keep out names at full opacity in B (dim only the avatar), or use a muted colour that reaches 4.5:1.

**F2. Medium: contrast for A and B is barely measured**
- `measureContrast` runs only on `-c` shots and the `-rm` shots (9 each for A and B), and it skips text below the first screen (`tests/shots/run.ts:186`). About 180 A and B images, and every phone list below the first screen, are never checked. F1 got through this way.
- Fix: scroll the phone pages in the measure; write `contrast-a.json` and `contrast-b.json` for all shots. Re-check the red pill in `public-tv-midday-a.png` and the grey out names in `player-phone-end.png`.

**F3. Medium: no shot of the elimination moment**
- Every `public-tv-day-outcome{,-a,-c}` shot and its `-rm` twin shows «می‌ره دفاع». A's spotlight swell, B's scale-and-fade and C's file under its stamp are never shown.
- Fix: add `public-tv-day-eliminated{,-a,-c}` plus `-rm` twins, taken after an elimination.

**F4. Medium: phone text under 15 px (before S18)**
- «صندلی ۲» 12 to 12.5 px, «وصله» 13 px, B's list seat numbers 13 px, «بیرون» 12.75 to 13 px, the «شهروند» tag 13 px; all three themes. Images: `player-phone-card-rm{,-a,-c}.png`, `player-phone-card-shown-rm{,-a,-c}.png`.
- Not caused by S18. Fix: raise to 15 px, or the user approves a caption exception.

**F5. Low: card backs cannot be judged from stills**
- `CardBack.tsx` is invisible at rest. From source, `assets/cardbacks/{a,b,c}.svg` have no text and fit their themes (A amber wax seal, B eight-point star, C manila folder).
- C's flip back has no «محرمانه» stamp, unlike C's role-card back. A mid-flip shot per theme would help; the stamp is a design decision.

**F6. Low: a theme-C token changed without updating the approved spec**
- `themes/c/tokens.css` sets `--muted: #5c5242`; ux-spec (line 126) says `#7c7262`, only about 3.7:1 on `#ece2cb`. The change is right, but it needs recording in `docs/tweaks.md` or ux-spec for the user to approve.

**F7. Low: visual nits**
- `public-tv-midday.png`: a star sits on the subtitle text near x=480, y=482.
- `public-tv-day-outcome-c.png` and its `-rm` twin: empty folder tab top right (S16 N2, known).
- `public-tv-night-a.png` and its `-rm` twin: the lamp glow is so faint the TV looks off from across a room.
- `public-tv-dawn.png` and the B morning shots: the dome silhouette shows through the lower half of the player strip (before S18).

**F8. Low: README checklist (`README.md`)**
- Line 65 says "(see below)", but the firewall section is above (line 36): change to "(see above)".
- Line 67 says "A spare phone can be paired too"; per lines 24 to 25 a second phone must be approved from the connected God phone: say so.
- Otherwise clear, in order and accurate.

## Checked and fine
- `motion-s18.json`: every laptop `-rm` shot is 1280×720, bottom ≤ 707, `scrollHeight` 720, no text under 20 px. `low` is empty in `motion-s18.json` and `contrast-c.json`.
- All 27 reduced-motion twins match their full-motion shots in all three themes.
- Midday is still in all themes. Night screens show no text. No role shows on a public or player screen before the end, except the holder's own card and the inquiry of out roles, which the rules allow.
- No clipping or overlap seen in any image opened.

---

# S18 UI review, round 2 (ui-reviewer report, written by the coordinator)

**Verdict: PASS.** All four round-1 findings re-checked are fixed; the two colours lightened this round did not regress; every reduced-motion twin compared still matches its full-motion shot. No role appears on a public or player screen before the end.

- **F1 fixed.** B's phone shows out players' names in full ink. `contrast-b.json` has no low-contrast text for `player-phone-morning` (34 texts), `player-phone-end` (49), or `player-phone-card`, `-card-published`, `-card-shown` and their `-rm` twins.
- **F2 fixed.** The three contrast files hold 241 entries, one per image (a 60, b 116, c 65). Six have `checked: 0` (taken to be the night shots; the six names were not confirmed). Every S18 surface has `low` empty. Two shots from the "Open for /tweak" list were opened and both are older surfaces (`god-phone-intro-end.png`, `player-phone-reference-a.png`).
- **F3 fixed.** `public-tv-day-eliminated{,-a,-c}` and their `-rm` twins exist and match. A shows the amber spotlight glow, B the banner in its final frame (a still cannot show the scale and fade), C the file with the red «بیرون» stamp. All are 1280×720, bottoms at 689, 694 and 686 px, and `small` and `low` are empty.
- **F8 fixed.** README line 65 says "(see above)"; line 67 says a spare phone must be approved from the connected God phone.
- B's `#ff9aa8` «بیرون» tag and A's `#ff7a84` closed-vote pill read well, and `low` is empty.

## Findings (all Low, none block)
1. B's phone end screen: out rows show it only by the darkened avatar (`player-phone-end.png`, rows ۴ «رضا» and ۵ «نگار»); A uses a red strike-through. Fix: add the «بیرون» tag or a strike-through.
2. B's out avatars on the TV strip are nearly black (`public-tv-day-eliminated.png` seats ۱ and ۲, and the morning strip). Raise the brightness (0.75) to about 0.9.
3. Older, already on the /tweak list: A's reference «شهروند» tag is 1.79:1 (`player-phone-reference-a.png`, element `span.b-side < section.b-own`, so a B class seems to style theme A).
4. Known from round 1 F7: the star over the midday subtitle; C's empty folder tab; B's dome showing through the morning strip.

---

# S18 UI review, round 3 (ui-reviewer report, written by the coordinator)

**Verdict: PASS, with one gap.** Nothing broken. The changed theme-C God rows could not be checked by eye (see 1).

- (a) God console, theme C: no visible regression; the night console is unchanged and stays a quiet dark screen (`god-phone-night-c.png`, `god-phone-night-show-c.png`).
- (b) Theme B: out players still read as out on the TV (`public-tv-day-eliminated.png`, `public-tv-morning-dead.png`). On the phone end screen the change from 0.75 to 0.9 cannot be seen.
- (c) Theme C spot-check looks unchanged; nothing cut off; every 1280×720 laptop shot has `scrollHeight` 720. No role is revealed before the end.

## Findings
1. **Medium, unverified:** the changed C rows are outside both God shots. `god-phone-end-recap-c.png` shows only the header and the timeline; the end roster with its out rows is below the frame. `god-phone-add-history-c.png` shows ten profile rows; the disabled add button is below the frame. The visible parts look right, and `contrast-c.json` measured 79 and 48 texts with `low` empty. Fix (for /tweak): add scrolled twins, for example `god-phone-end-recap-roster-c` and `god-phone-add-history-bottom-c`.
2. **Low, open from round 2:** B's phone end screen shows "out" only by a near-black avatar (`player-phone-end.png`, rows ۳ to ۵; row ۳ is out yet tagged «برنده»). Fix (for /tweak): add the «بیرون» tag or a strike-through as A and C do, or a light grey avatar fill.
3. **Low, no fix needed:** B's TV out players read as out across a room.
4. **Info:** known nits remain on the list: the empty folder tab on C's eliminated screen, and the out letter hidden under the stamp on C's end grid.
