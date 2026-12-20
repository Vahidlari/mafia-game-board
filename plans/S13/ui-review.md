# S13 screen review, round 1: FAIL (ui-reviewer, 2026-12-20)

Written by the coordinator from the reviewer's report. Shots: `plans/S13/shots/`. Most severe first.

1. HIGH `god-phone-day-elimination`: in one row the name breaks into one letter per line and overlaps the seat badge
   and the tag "in defense; does not vote". Fix in `day/Vote.tsx` and `god.css`: name on one line (nowrap,
   no shrink), tag on its own line like the other row.
2. MEDIUM `god-phone-day-card`, `god-phone-day-over`: "call the night" is the big primary button while the card is
   still pending, but the engine refuses `callNight` until the card is done; the publish button is scrolled out of
   sight, and the over screen has two teal primaries. Fix: while a card is offered or pending, the draw or publish
   button is the primary and "call the night" shows only after publishing.
3. MEDIUM every `god-phone-day-*`: the hold-eye sits in the top bar, out of thumb reach. Decision 7 chose that
   place: **left open for the user**.
4. LOW `god-phone-day-accusation`: the outcome line reads «علی می‌رن دفاع» (plural verb for one person). Needs a
   new singular Persian string: **left open for the user (`/tweak`)**, no new string in this round.
5. LOW `god-phone-day-accusation`: the dizzy voter's dot takes his seat's place in the voter strip, so someone
   glancing could work out who is dizzy. As the plan says: **left open for the user**.
6. LOW several day shots: the challenge icon (about 48 px) and the minus and plus buttons (about 55 px) are under
   the 56 px minimum for God's console. Make them 56 px.
7. LOW `god-phone-day-midday`: letter avatars stay bright blue on the dark screen, because only `.avatar__img` is
   dimmed. The `dayTen` fixture has no portraits, so no shot shows a portrait on a day tile. Fix: dim the whole
   `.avatar`; give `dayTen` some portraits.
8. LOW `player-phone-reference-roles`: taken mid-scroll (header missing, rows cut); a role name touches its side
   pill. Fix: shoot from the top or as a full page; add a gap above the pill.
9. LOW `god-phone-day-lottery`: the tied players' tiles are pill-shaped unlike every other tile, and the cards sit
   mid-screen above a large empty area. Fix: normal tile radius; cards nearer the thumb.
10. LOW the three `*-lobby-avatars` shots: in `lobbyAvatars.json` the names do not match the portraits (a woman's
    name on a man with a moustache and so on). Fix: swap avatars between names.

Passes: Persian digits, RTL and letter joining; midday has no white; secrecy holds.
