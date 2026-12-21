# S17 UI review

Written by the coordinator from the ui-reviewer agent's report (read-only; looked at the S17 shots in all three themes,
`layout-recap.json`, `visible-text.json`). Round 1.

**UI review:** FAIL (findings 1 to 3 must be fixed; the rest go to the fix round or `/tweak`)

Passes: all 9 laptop recap shots fit 1280×720 (bottom 696, scrollHeight 720, `small` empty, columns of 1, 6 or 4 lines; two columns, the
earlier round on the right; footer «صفحهٔ ۳ از ۱۴» in Persian digits). End scenes: the hint covers nothing (`covers: []`); B has it in the top
corner, A and C at 674 to 708 px under rosters ending at about 602 (A) and 662 (C); with the 20 px tags all three rosters fit inside 720.
RTL, joining and Persian digits correct; history dates ۲۴ دی ۱۴۰۵, ۲۲ دی ۱۴۰۵, ۱۶ دی ۱۴۰۵ fit T0 = ۲۵ دی. Secrecy: the laptop and phone recaps
have no Dizziness act, no «گیج بود؛ اثری نداشت», no «شهردار از قدرتش استفاده نکرد» (only the Mayor's cancel that took effect, day 3); God's recap
shows the Dizziness act, the void marker and the pass; role names only after the end; the «خلاصهٔ بازی رو ببین» button is about 62 px tall.

1. **High: history rows too small to tap.** `god-phone-history.png`, `-a`, `-c`: the collapsed cards are about 41 px tall; the button inside
   (`.history__head`, `padding: 0`) is one line, about 25 px. Fix: `min-block-size: 48px` and `align-items: center` on `.history__head`, or make
   the whole `.history__game` card the button. Owner: `src/client/god/god.css`, `History.tsx`.
2. **High: role tags in theme C are hard to read.** `public-tv-recap-c.png`, `-recap-last-c`, `-recap-long-c`, `player-phone-end-recap-c.png`: the
   tags and the night-0 note use `--muted` #7c7262: about 2.6:1 on the manila phone card #d6bd86 and 3.2:1 on laptop paper (4.5:1 needed). Fix: in C
   use `--ink-2` #4b443a or pencil blue for `.recap-line__role` and the `note` line; same for C's end hint (`public-tv-end-c.png`, about 3.7:1).
   Owner: `src/client/themes/recap/recap.css` (a `[data-layout='c']` rule).
3. **Medium: no shot of the «n بازی» count.** `god-phone-add.png` has no history (`games` undefined, nothing renders); the plan asks for the count to
   be reviewed. `.profile__games` is 0.85em, about 13.6 px (phone minimum 15 px). Fix: a `god-phone-add-history` state per theme with the history
   fixtures seeded, and size at least 15 px. Owner: `tests/shots/states/recap.ts`, `god.css`.
4. **Medium: «برگرد» only at the very bottom of the phone recap** (`player-phone-end-recap*.png`; a 12-player game is several screens). Fix: a sticky
   back button within thumb reach. Owner: `themes/recap/` (PhoneRecap), `recap.css`.
5. **Medium: laptop pages use half the screen, text small for a room** (all 9 `public-tv-recap*.png`: panels end at about 430 px or 340 px, about 250 px
   empty above the footer; rows 22 px, tags 20 px; a game takes 11 to 14 key presses). Fix: keep at most 6 lines but rows about 28 to 30 px (tags
   24 px) and let `.recap-col` grow to fill the page. Owner: `recap.css` (`.recap--tv`).
6. **Low: the last line «شهروندان بردن!» is no finale** (`public-tv-recap-last*.png`: B a small Nastaliq line about 20 px high, C small regular blue).
   Fix: a large centred headline (A amber, B gold calligraphy, C a red stamp). Owner: theme `public/Recap.tsx`, `recap.css`.
7. **Low: the recap looks generic in B and partly in C** (B rounded gold boxes with dots, no arch tops or lantern; C tan boxes, no folder tab or stamp).
   Fix: arch-topped panels in B, a manila tab or «پرونده» stamp per round in C. Owner: `recap.css`.
8. **Low: dead players' avatars hidden in theme A's end scene** (`public-tv-end-a.png`: the red «بیرون» tag covers the initial; as in S16, larger with
   the 20 px tag). Fix: tag below the circle or on the card edge. Owner: `src/client/themes/a/a.css`.
9. **Low: small text in the history roster** (`.history__player .avatar` 14 px; out players opacity 0.7 on muted colour, fainter in C). Owner: `god.css`.
10. **Note for the user (a rule question, not a layout fix):** phones and the laptop drop the dizzy player's acts, so a role that acts every night
    (here the Detective on night 7 of `endRecap`) goes missing that night and readers can work out who the Dizziness card hit. If R19 must hold even
    after the end, show a neutral line such as «X امشب کاری نکرد» or accept the gap (`src/views/recap.ts`, plan decision 3).

---

# Round 2 (after fix round 1)

Written by the coordinator from the ui-reviewer agent's report (read-only; looked at all 23 S17 shots, `layout-recap.json`, `recap.css`, the
history rules in `god.css`).

**UI review:** FAIL (round 2; one Medium finding left, a few CSS lines)

Round-1 findings 1 to 9: all fixed (history head min 48 px, cards about 65 px; C role tags 5.3:1 on manila and 6.6:1 on paper on the player phone
and laptop; «۳ بازی» shown at 15 px in `god-phone-add-history{,-a,-c}.png`; «برگرد» sticky 52 px; laptop rows 28 px, tags 24 px, bottom 696,
scrollHeight 720, `small` empty; finale lines A amber 56 px, B gold calligraphy 64 px, C a rotated red stamp; B arch-topped panels, C manila folder
tabs; A's «بیرون» badge on the circle's lower edge with the initials visible; history avatars 32 px, seats 15 px, no opacity). RTL, joining and
Persian digits correct; no role name or night act on any pre-end shot; no Dizziness act or void marker on the player and laptop recaps.

New findings:
1. **Medium: theme C text below 4.5:1 in four places.** `god-phone-add-history-c.png`: «۳ بازی» is `--muted` #7c7262 on manila #d6bd86, about 2.6:1.
   `god-phone-history-c.png`: role names, «پرونده», «۱۲ بازیکن» `--muted` on paper #ece2cb, about 3.6:1. `public-tv-recap*-c.png`: the footer
   «صفحهٔ ۱ از ۱۱» and «با کلید یا کلیک ورق بزنید» (20 px) `--muted`, about 3.6:1. `god-phone-end-recap-c.png`: role tags `--muted` 3.6:1; the
   «گیج بود؛ اثری نداشت» note `--caution` #d2aa5d on paper, about 1.7:1. Fix: under `[data-theme='c']` give `.profile__games`, `.history__role`,
   `.history__count`, `.history__theme` the colour `--accent-dim` (owner `src/client/god/god.css`); in `src/client/themes/recap/recap.css` give
   `.recap-foot` and `.recap--god .recap-line__role` `--accent-dim` in C, and `.recap--god .recap-line__note` `--danger` or `--accent` in C.
2. **Low: B's night-0 note wraps under its dot** (`public-tv-recap.png`; the `::before` dot is a flex item on its own line). Fix:
   `[data-layout='b'] .recap-line[data-recap-item='note']::before { display: none }`, or `flex: 1; min-inline-size: 0` on the text span (`recap.css`).
3. **Low: C's tab too tight for «روز ۱ (ادامه)»** (`public-tv-recap-long-c.png`: brackets touch the tab's top border; 32 px text in a 36 px
   line-height). Fix: in `[data-layout='c'].recap--tv .recap-round__head` set `line-height: 44px` and `inset-block-start: -44px` and raise the column's
   `margin-block-start` to match (`recap.css`).
4. **Low (optional, a later `/tweak`): empty space on the laptop.** `public-tv-recap-last*.png`: the left half is blank and the finale sits right under
   the lines, not at the foot as the build notes say (`margin-block-start: auto` has no effect: the winner line is not a direct child of
   `.recap-col`); about 300 px of each panel is empty. Fix: span the winner across both columns or centre it; rows could grow to 32 to 34 px with at
   most 6 lines a column (`recap.css`, theme `public/Recap.tsx`).

---

# Round 3 (after fix round 2)

Written by the coordinator from the ui-reviewer agent's report (read-only; looked at the recap, recap-last and recap-long laptop shots in B, A and C,
the end-recap phones, history and add-history shots, the S16 versus S17 C lobby and day-twelve shots; `layout-recap.json`, `layout-recap-pages.json`,
`contrast-c.json`, `visible-text.json`).

**UI review:** PASS (round 3; nothing above Low is left)

Round-2 findings: 1 fixed (`contrast-c.json`: `low: []` for all 8 C shots, 365 texts; «۳ بازی», history roles, the laptop footer and God's role tags dark
ink; the «گیج بود؛ اثری نداشت» note red); 2 fixed (B's night-0 note one line, no dot); 3 fixed (C's tab about 43 px, brackets clear the border by about
5 px); 4 fixed (the winners' line centred under both columns, inside 1280×720, the last item; columns end at 546/556/570, footer from 671). No new
problems: avatar initials in theme C unchanged apart from darker initials (S16 versus S17 shots compared); «وصله» dark ink; RTL, digits, joining correct;
no role name or night act before the end; Dizziness rule holds (player and laptop recaps show «گیجی» only in the public card draw; «رو گیج کرد», the
«گیج بود» note, void markers and the Mayor's pass only for God); «برگرد» sticky in all three phones.

New findings (all Low; for `/tweak`):
1. The winners' line is not measured and C's tilted stamp touches its neighbours (`public-tv-recap-last-c.png`: upper corner at about y 568 touches the
   folder's bottom edge at 569.8; lower corner at about y 672 just past the footer top 671, no footer text covered). Fix: record the line's box in
   `measureRecap` (`getBoundingClientRect` includes the tilt), require top at least the lowest column bottom + 8 and bottom at most `footTop`; in C add
   `margin-block: 16px` to `.recap-finale` or tilt about 2° (`tests/shots/run.ts`, `scripts/checks/S17.sh`, `recap.css`).
2. No image of the hardest last page (`endLong` page 14: columns of 6 and 4 lines plus the winners' line): add a `public-tv-recap-long-last` state per
   theme (`tests/shots/states/recap.ts`).
3. (Since S16) in C the «بیرون» stamp covers the initial of an out player (`public-tv-end-c.png` seats ۳, ۴, ۵, ۱۰; `player-phone-roster-c.png` seat ۳; A got the
   fix in round 1): move the stamp to the photo's lower edge (`themes/c/c.css`).
4. (Since S16, outside S17) `public-tv-lobby-avatars-c.png`: the line «یا این آدرس رو توی مرورگر گوشی بزنید:» looks like old `--muted` grey on paper, probably
   below 4.5:1, not measured because the contrast check covers only S17 shots: run the contrast check on every C shot and use `--accent-dim`.

Round-1 note 10 (the Dizziness inference by absence) remains the user's decision (plan decision 3).

---

# Round 4 (after fix round 3; only the round-3 changes)

Written by the coordinator from the ui-reviewer agent's report (read-only; looked at `god-phone-night-c.png`, `god-phone-night-show-c.png`, the three
`public-tv-recap-last*.png`, S16 versus S17 theme C day shots, `god-phone-history-c.png`, `god-phone-night-step.png`, `contrast-c.json`,
`layout-recap-pages.json`).

**UI review:** PASS (S17, after fix round 3)

- God's night console in theme C: all text reads clearly on the dark page («وصله», step and side counts, seats, the sheet label «نقش کی رو نشون بدیم؟»,
  «بی‌گوشی»); avatar initials dark on the manila tiles are clear; Persian digits, joining and RTL correct; nothing clipped; still a quiet night screen;
  `contrast-c.json` `low: []` for both shots (43 and 38 texts).
- Winners' line on the last page: A column ends at 555.8, the line 567.8 to 659, footer from 671; B column 546.2, line 558.2 to 659; C column 537.8, stamp
  550.8 to 658.1, between the two footer texts and touching neither them nor the card; all large enough to read across a room.
- Theme C day shots S16 against S17: only the darker avatar initials (intended); the history screen's day colours unchanged; `god-phone-night-step.png` is
  pixel-for-pixel the same in S16 and S17, so the night fix leaked into nothing else. No secret on any player or public shot reviewed.
- `BLOCKED:`-style note from the reviewer: there are no God night shots for theme A, so A's night console could not be compared; adding an A night state
  to `tests/shots/states/recap.ts` would cover it (a `/tweak` item).

New findings (both Low, for `/tweak`):
1. `god-phone-night-show-c.png`: the 12 light manila avatar tiles are the brightest thing on the night screen and break the quiet look a little. Fix: at
   night in theme C a dimmed tile background (for example `color-mix(var(--night-ink) 25%, var(--night-bg))`) with the initial in `--night-ink`
   (`god.css`, the theme C night block; pre-existing per the build notes).
2. `god-phone-night-c.png`: the step progress bar shows only the active gold segment; the other 8 cannot be seen (the default theme shows all 9). Fix: a
   visible dim tone for inactive segments in theme C at night (`god.css`); not known whether it predates S17 (S16 has no theme C night shot).
