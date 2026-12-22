# Mafia Nights: UX spec

**Status:** Approved 2026-12-17

Written in the design session (started 2026-12-17). Baseline: `Mafia Nights companion app implementation spec.md`
(called "the spec"). Game rules live in `docs/design/rules.md` (R#); this document covers what people see, touch
and hear (UX#). Where either document differs from the spec, it records the change and wins.

## Goals
- God watches the table, not the phone: every game input is one or two taps, one-handed, no typing (spec 6A).
- Correct: the app applies the rules in `rules.md` exactly and warns God before a slip changes the game.
- Secret: no player or public client ever receives information it may not see.
- Feels like a game night, not an admin tool: original role art, night and morning scenes, sound, recap.
- Fully Persian, right to left, works offline on the LAN.
- **The app is a helper, not the star.** The game lives at the table, between people. The app keeps the books,
  sets the mood and gets out of the way: no spectacle that pulls eyes to screens for long, no feature that makes
  the evening depend on a device. When a device fails, God carries on from memory and paper.

## Non-goals
- Night actions on player phones; internet play; accounts; native apps; HTTPS (spec 1, 7).
- Season 5 and 6 roles and the Pedarkhande scenario (spec 1).
- TV show logos, footage, cast photos or any copied artwork.
- Sound of any kind in this version (UX12).

## Flows

**F1 — Before the game.** Owner starts the server with one command → terminal shows the God QR code and PIN →
God pairs his phone (UX7) → God creates a game: theme first (UX13) → the public screen shows the lobby (QR,
address, joined players) → players scan, claim a profile or create one (UX8); God drags in players without a
phone → setup: player count check, mafia count, role list, distribution mode (automatic or physical cards),
long turn, challenge and defense times, default accusation vote visibility, first-night mode (R30), last-move
cards on or off one by one (R16), fast mode on or off; refusals and warnings per R32 → seating by tapping
clockwise (UX3) → dealing: automatic (each phone gets its role) or manual (registered on the introduction night,
R31) → introduction night (R30) → day 1.

**F2 — Night.** God taps "night" → public screen goes to its night scene; phones go dark → God's console runs
the script one step per screen (R29): narrator line, who wakes (name, seat, role art), target tiles with advisor
chips, "no action" tile, Next (on the mafia step it confirms the shot, UX16). Order: card drawer (Final Shot or Dizziness, if active) → Sleepwalker → mafia team →
Dr. Lecter → Joker → Psychiatrist → Seller → Doctor → Detective (answer to give shown large) → Professional →
Die-hard. Fake wakes are marked and carry a 5 to 9 s pause bar. → **Resolution screen** (private): each outcome
with its reason ("Doctor saved the target", "Professional shot a citizen and dies"); God can override any line,
logged → God confirms → win check (UX1).

**F3 — Morning.** The public screen stays on its dawn scene until God publishes, item by item, each one tap: (1)
end of night, (2) the dead by name, or "nobody", (3) the silenced player (R25), (4) the bought player (R12), (5)
the inquiry list (R28). Each item shows God the narrator line to read aloud.

**F4 — Day.** God picks the start seat → Start → speaking round (R26): Next starts the next speaker's timer and
previews the following name; challenge by tapping the timer icon on a tile; pause, +15 s extend → accusation
vote (R21): one counter per player in seat order, threshold shown live, Green Path player absent → defense (R22,
Red Carpet player added, R18): defense timers in seat order from the start seat → if two or more in defense: the
midday sleep, Mayor call (R27), then the eyes-closed vote; if one: open vote → outcome offered as one Apply tap
(to defense, eliminated, tie) → death lottery if tied (R23) → elimination → win hint if reached (R3, UX1) → the
eliminated player's phone flips his last-move card (with physical cards, God first records the card he took,
UX15); God enters any choice the card needs (R16 to R20) and
publishes the card when he wants → God taps "night".

**F5 — End.** God taps "End game" on the win banner → public screen plays the end scene of the winning side →
all roles revealed on every screen (R34) → recap: timeline of nights and days built from the event log (who was
shot, saved, checked, silenced, bought, voted out; Joker marks; cards) → the game is saved to the session history
on the laptop.

**F6 — Trouble.** A phone that locks or drops reconnects by itself and redraws from a full snapshot (spec 7); it
never blocks play. God's phone lost: re-pair (UX7); the game waits at its step. Server restart: the game resumes
from the event log. Wrong input: undo toast or event-log undo (UX5).

## Screens

**Player phone** (theme layouts; "تو" voice, UX14)
- Join: profile tiles (claimed ones greyed) and "new player": name (12 characters) and an avatar from the set or a
  photo from the camera or gallery.
- Lobby: own avatar, joined players, theme backdrop.
- Role card: press and hold to reveal (hides on release and after 4 s); link to the role reference page (ability,
  limits, an example of play, and a general glossary).
- Roster: living and eliminated players in seat order; public roles only (R34).
- Own timer: long turn, challenge, defense; large ring (A, B) or fuse (C), colour change in the last 10 s;
  vibration at the end where allowed. Everyone else's turn: who is speaking, no timer.
- Night: a dark, quiet screen. No content, no light.
- Last-move card: flips on the drawer's phone with the card name and what to do ("say aloud who you choose").
- Out of the game: the roster and a gentle "you are out" state; no extra information (R34).
- End: own role, the winners, the recap.

**God console** (one layout, theme tokens; night screens always near-black)
- Status ribbon on every screen: phase, step n of m, living count per side (night only, UX6), active timer.
- Pairing approvals ("X wants to be God": allow or reject).
- Create game (theme), lobby management (profiles, add a phoneless player, release a claim, replace or remove an
  avatar), setup with refusals and warnings, seating.
- Introduction night with manual registration (R31).
- Night script steps, resolution screen with overrides, morning publish panel.
- Day: speaking control with player tiles (spoke, challenge used, silenced), vote sheets with live thresholds and
  the sum check, defense, Mayor call, death lottery, elimination, last-move card choices.
- Overview: every player, seat, alive or out; roles, sides, uses, shields, marks only by holding the eye icon by
  day (UX6), always at night.
- "Show one role" for a phoneless player (UX8).
- Event log with undo (UX5); win banner (UX1); settings during play (pause, extend, fast mode).

**Public screen** (theme layouts; laptop or TV at 1280 × 720 and up)
- Lobby: QR code, address (UX9), joined avatars.
- Night: the theme's night scene; nothing else.
- Dawn and morning items as God publishes them (F3); the inquiry list.
- Day: current speaker with the large timer, who was challenged, the speaking queue, roster with alive and out.
- Votes: open tallies when God posts them; closed votes only as their outcome. Midday sleep scene.
- Death lottery cards; a published last-move card; public roles (Beautiful Mind, R20) as tags on the roster.
- End scene and recap.
- Never: a role before it is public (R34), anything God has not published, the God PIN.

## Visual direction
Mockups in `docs/design/mockups/` (open `index.html`): A «شب نوآر» noir, B «کاشی و ستاره» tiles and stars,
C «پرونده» dossier. Each shows the public screen (day, morning reveal), the player phone (role card, own turn) and
God's night console. Fonts bundled in `docs/design/mockups/fonts/` (all SIL Open Font License): Vazirmatn (text),
Lalezar (A display), Aref Ruqaa (B display), Markazi Text (C display).
All three are built, each with its own layouts, and God chooses one per game (UX10). The mockups are the visual
reference for each theme's layout.

Timer: themes A and B use a large ring on the speaker's phone and on the public screen; theme C keeps its burning
fuse bar as part of its own layout. Every timer changes colour in the last 10 seconds.

## Design tokens
Every screen reads its look from named tokens; a theme is a set of values for them plus its layouts. Values below
are taken from the mockups.

| Token | A «شب نوآر» | B «کاشی و ستاره» | C «پرونده» |
|---|---|---|---|
| `bg` | `#0a0a0c` | `#0b1533` | `#ece2cb` (paper) |
| `surface` | `#141418` | `#13245a` | `#d6bd86` (manila) |
| `ink` | `#efe6d8` | `#f4eddc` | `#1f1c17` |
| `muted` | `#8c8478` | `#9aa6c6` | `#7c7262` |
| `accent` | `#f0a646` amber | `#dcbb67` gold | `#2e4a6b` pencil blue |
| `accent-2` | `#7a5524` | `#36c2b7` turquoise | `#d6bd86` |
| `danger` (death, last seconds) | `#c8323c` | `#f3a542` saffron (timer), `#d65a6c` (death) | `#b3261e` stamp red |
| `night-bg` (God console at night) | `#050506` | `#060a18` | `#14130f` carbon |
| `night-ink` | `#8f877b` | `#7f8bab` | `#8d8472` |
| `caution` (advisor amber chip) | `#d9a45c` on `#1a140c` | `#e3ad57` on `#1d160a` | `#d2aa5d` on `#211c12` |
| `radius-card` | 18 px | 22 px, arch top | 6 px |
| `radius-tile` | 14 px | 12 px | 8 px |
| `frame` | rounded rectangle, spotlight | arch (mihrab) | folder, polaroid |
| `texture` | film grain 10 % | eight-point star tile | paper fibres |
| `timer` | ring | ring in an arch | fuse bar |

Shared, all themes: spacing on a 4 px grid; touch targets at least 56 px high on God's console and 48 px elsewhere;
God's primary button 62 px high at the bottom; God's night screens always use `night-bg` and `night-ink` with
no pure white and no flashes, whatever the theme.

## Typography
- Text face in every theme: **Vazirmatn** (variable weight), bundled. Body 15 px on phones, 20 px minimum on the
  public screen at 1280 × 720.
- Display face per theme: A **Lalezar** (poster), B **Aref Ruqaa** (Ruqaa calligraphy), C **Markazi Text** (Naskh).
  Used for phase titles, names on stage, role names and big numbers.
- All four are under the SIL Open Font License and ship with the app (`docs/design/mockups/fonts/` holds the
  copies used by the mockups; licence files sit next to them).
- Numbers in Persian digits (UX9). Timer digits use the display face, except theme B, which uses Vazirmatn Light
  (Ruqaa digits are hard to read at a distance).

## Motion
- Budget: any public-screen scene lasts at most 4 s and only plays when God triggers it; nothing loops for
  attention. Phones animate only the role card and the last-move card.
- A: slow fades and light swelling (300 to 600 ms, ease-out). B: soft scale-and-fade, slow star twinkle at night.
  C: paper slides, a stamp "thump" (scale 1.15 to 1 in 180 ms).
- Role card: reveal in 200 to 300 ms on press, hide at once on release, auto-hide after 4 s.
- Respect the device's reduced-motion setting: replace moves with plain fades.

## Sound
None in this version (UX12). Vibration on the speaker's phone at the end of his own timer stays (best effort,
spec 7). A sound pack per theme is a candidate for a later update.

## Artwork brief
- **What:** one set of original single-colour line emblems (SVG), drawn on a 160 × 160 grid, round caps and
  joins, stroke 4 to 5 units, at most one filled accent shape per emblem. Themes tint and frame them (UX11).
- **Never:** TV show logos, footage, cast photos, film imagery (no muzzle mask, no clown face), the red cross
  (protected emblem), gore.
- **Set:** 14 roles, 6 last-move cards, one card back per theme (A: amber wax seal; B: eight-point star; C: manila
  folder with «محرمانه» stamp).
- **Portraits (2026-12-22, S24):** one funny illustrated portrait per role, `assets/portraits/<roleId>.webp`
  (512 × 512 WebP), made by the product manager with an external image model. They show on the player's own role
  card and on God's show-role card, framed by the theme (UX11); the line emblem stays beside the name as a seal and
  as the fallback.

| Role | Motif | Role | Motif |
|---|---|---|---|
| Simple citizen | a lantern | Godfather | a signet ring |
| Doctor | a hand holding a heart | Dr. Lecter | a vial with one drop |
| Detective | a magnifier with an eye | Joker | a two-faced coin |
| Professional | a crosshair | Simple mafia | a brimmed hat |
| Die-hard | a cracked shield | Bodyguard | an open umbrella |
| Mayor | a city key | Psychiatrist | a finger over lips |
| Seller | an open palm with a coin | Sleepwalker | a crescent moon with a closed eye |

| Card | Motif |
|---|---|
| Green Path | a path with a leaf |
| Red Carpet | a rolled carpet |
| Beautiful Mind | a head with a blooming flower |
| Insomnia | an open eye under a moon |
| Dizziness | a spiral |
| Final Shot | a candle burning down |

- **Avatars:** a bundled set of original avatars in the same line style (for example 16 animal or object motifs),
  plus a phone photo (spec 4). Without either, the first letter of the name on a theme-coloured shape, as in the
  mockups.
- **Replacing art:** the owner may drop in an image per role or card through the art manifest (spec 9); a missing
  image falls back to the emblem.

## Decisions

Each decision is written as `### UX<n> — title` with the chosen option and the rejected alternative.

### UX1 — A win is a private hint; only God ends the game
When the engine finds a win (rules R1, R3), God's console shows a banner with the winning side and an "End game"
button. Nothing changes on the public screen or the phones. God either ends the game (then the public screen plays
the end) or carries on; the banner stays visible but never blocks.
**Rejected:** ending the game automatically and announcing it on the public screen. It takes the moment away
from God and leaves no room to fix a wrong input or play out a last-move card.

### UX2 — Physical cards are registered by God during the introduction night
With manual dealing, God registers roles on the console while calling each role on the introduction night
(rules R30, R31). Mismatch messages appear only on God's console. After registration each phone shows its owner's
role and reference page.
**Rejected:** players typing their own role on their phones (spec 4). It needs every phone to cooperate, invites
peeking, and a "roles do not match" message on a phone can reveal which roles remain.

### UX3 — Seats by tapping clockwise
One pass on God's console: tap players in clockwise order starting from God's left. Unseated players are tiles;
seated ones line up as numbered chips; undo removes the last.
**Rejected:** players choosing seat numbers on their phones: collisions and waiting for latecomers.

### UX4 — Phones only show, never ask
Players never act on their phones during play: no role entry, no seat choice, no challenge request, no vote. The
phone shows the role card, reference, roster, own timer and last-move card.
**Rejected:** phone input for votes or challenges. It splits attention between phone and table and lets a locked
phone stall the game.

### UX5 — Undo: toast for everything, press-and-hold once it is public
Every God action applies at once with an undo toast (about 5 s); the event log offers undo of the last event at
any time. Undoing an event whose result is already on the public screen (a published morning, a posted tally,
an applied elimination) needs a press-and-hold of about 1.5 s on the undo control; the public screen then
returns quietly to the earlier state, and God explains aloud. Overrides of night outcomes are made on the
resolution screen before publishing and are logged.
**Rejected:** refusing undo after publishing (leaves God stuck with a wrong death), and confirmation dialogs (spec
6A forbids them).

### UX6 — No roles on God's day screens
Day screens (speaking, votes, defense, last move) show names, seats, alive or out, and public status icons
(spoke, challenge used, silenced) without roles. Holding an eye icon shows roles and secret state (dizzy,
shields, uses) for as long as it is held. Advisor chips on day screens are worded without role names or secret
state; for example a dizzy voter's hands are left out of the count with only a small neutral dot on his tile. Night screens show roles in full, since
everyone's eyes are shut.
**Rejected:** the spec 6 single screen with every role always visible; by day God's phone is in his hand at the
table, readable by a neighbour.

### UX7 — One laptop: server and public screen; God pairs before the room fills
The laptop runs the server (terminal) and the public view (full-screen browser, optionally mirrored to a TV).
Everything on the laptop screen counts as public.
1. At start the terminal shows a God QR code and a PIN, new for each game. God scans it before guests arrive or
   with the laptop turned toward him. The public view never shows the PIN.
2. Any later God login must be approved with one tap on an already paired God device ("allow / reject").
3. If no God device is left (phone dead, no spare), God turns the laptop toward himself, presses a key in the
   terminal for a fresh QR code and pairs another phone. The game waits at its step meanwhile. A spare phone
   paired before the game is an optional extra, not a requirement.
4. The server keeps the laptop awake for the whole evening.
**Rejected:** a PIN on the laptop screen during play (spec 7), readable by the whole room; and using the laptop
browser as a backup God console, since its screen is public.

### UX8 — Player profiles kept on the laptop; phoneless players
- A player profile (name, avatar or photo, and later his game history) is stored on the server and survives
  between games.
- Joining: the phone shows existing profiles as avatar tiles, plus "new player". Tapping a free profile claims it
  for this game; a profile already claimed in this game is greyed. The phone remembers its last profile and
  offers it first next time. This is a trusted friends' LAN: there is no password; God can release a wrong
  claim.
- God can add a player who has no phone (or whose phone is dead) by dragging an existing profile, or creating one
  with name and avatar, into the lobby on his console. That player plays fully; only his phone views are missing.
  He sees his own timer on the public screen. His role reaches him either by physical card (manual dealing) or,
  with automatic dealing, through a "show one role" mode on God's phone: a full-screen card for that player only,
  press-and-hold to reveal, which returns to the console when released.
- God can edit or delete any profile.
**Rejected:** a fresh name and photo every game (tedious for a regular group); and requiring a phone per player
(excludes a guest with a flat battery).

### UX9 — Allowed non-Persian text and digits
- All app text is Persian. Two things are not app text and may be non-Persian: the LAN address (with its Persian
  label, set left to right in its own box, Latin digits so it can be typed) and player names (any script, up to
  12 characters, shown inside a direction-isolated box so a Latin name cannot reorder the Persian line around
  it). Names must be unique in a game; a duplicate gets «این نام گرفته شده».
- Every number the app shows uses Persian digits (۰ to ۹): timers, seats, counts, thresholds, day and night
  numbers. The address is the only exception.
**Rejected:** Persian digits in the address (cannot be typed into a browser); Persian-only names (guests without a
Persian keyboard); Latin digits anywhere else (inconsistent screens). Settles master plan Q10; the
text checks (`strings-static`, `strings-rendered`) must allow exactly these two exceptions.
*Note (2026-12-22, S24):* the role portraits (UX11) carry an English caption baked into the image (for example
"detective"). It is part of the picture, not app text, and the product manager decided to keep it.

### UX10 — Three themes, each with its own layouts, chosen per game
God picks a theme in game setup: A «شب نوآر», B «کاشی و ستاره» or C «پرونده» (mockups in
`docs/design/mockups/`). The theme applies to every screen of that game. Each theme has its own layouts for the
public screen and the player phone (C: case file, polaroid roster, fuse timer); God's console shares one layout
across themes, re-skinned by tokens, and at night always uses its theme's near-black night colours. Rules,
content, secrecy and behaviour are identical in every theme.
Consequence accepted by the product manager: screen and screenshot work for the public and player views is
roughly tripled; `/derive-plan` decides the order (one theme first, the others after) and what can be cut if the
first game night comes close.
**Rejected:** one layout with themes as skins only (less fun), and a single theme.

### UX11 — One emblem set, tinted by each theme
Role and card art is one set of original single-colour line emblems (SVG). Each theme tints and frames them (A:
amber with spotlight; B: gold in an arch; C: ink on paper). The art manifest lets the owner replace any emblem
with his own image later; a missing image falls back to the emblem.
**Rejected:** full illustrations per theme (three times the artwork, which no one on the team can paint well).
*Note (2026-12-22, S24):* the product manager now makes one illustrated portrait per role with an external image
model (`assets/portraits/`). It is one set shared by the three themes, not three. The own role card and God's
show-role card show the portrait in the theme's frame (A: a rounded square with an amber rim; B: an arch on navy; C:
a taped Polaroid), with the emblem as a small seal beside the role name; the emblem fills the frame when the portrait
is not ready or cannot load. A phone loads only its own role's portrait, after the deal; the laptop loads none.

### UX12 — No sound in this version
The app plays no sounds: no cues, no ambient loops, on any screen. Spec 8 ("Sound") and the optional audio aid
for God (spec 6A) move to a later update. The phone may still vibrate at the end of its owner's timer.
**Rejected:** synthesized per-theme sound packs now (product manager's call: not required for the first nights).

### UX13 — Theme is the first choice when God creates a game
Creating a game starts with the theme choice (three large previews), because the lobby and QR screen already show
in that theme. It is pre-selected with the theme of the last game; the very first game pre-selects B. God can
change it until dealing; after that it is fixed for the game.
**Rejected:** choosing the theme in the later setup step (the lobby would already be showing some other theme),
and a fixed default with no memory.

### UX14 — Persian voice: informal, friendly, funny; rules stay plain
- Everything is informal and friendly: «تو» on the player's phone, informal plural to the room on the public
  screen, short informal imperatives on God's console. Light colloquial forms where they read naturally; never
  crude.
- Humour lives in narrator lines, morning announcements, end scenes, empty and waiting states (for example the
  lobby while people join). Each narrator event has at least three variants, one sentence each, readable aloud in
  one breath.
- Rule texts, advisor chips, refusals and warnings stay plain and exact: God must act on them in a second. No joke
  ever mocks an eliminated player or hints at a role.
- The moderator is called «خدا» everywhere.
**Rejected:** formal «شما» throughout (feels like a bank app), and plain functional narrator lines only (flat).

### UX15 — Physical last-move cards are recorded, not drawn
With manual dealing, where the app would offer "draw", God's console shows the cards still available (R16), and one
tap records the one the player took. The usual undo applies (UX5). It follows the dealing mode; there is no
separate setting.
**Rejected:** the app drawing a virtual card while the roles are on the table (two sources of truth); a separate
setup switch (one more choice for a case nobody asked for).

### UX16 — The night shot is confirmed by its own button
On the mafia step a tap only selects, and the mafia may change their mind. The main button names the choice
(confirm the shot on that player, or confirm no shot) and moves the script on. Fast mode never moves this step on
by itself.
**Rejected:** a confirmation dialog (spec 6A forbids them); confirming every night step (slows the night).

### UX17 — Removing and deleting players is visible
Each saved profile in God's add-player sheet has a clearly labelled edit and delete control. In the lobby, a joined
player's sheet offers "remove from this game" and, by press-and-hold, "delete for good" (remove, then delete the
profile). A removed player leaves the public screen at once. A player in a dealt, unfinished game cannot be
deleted. Deleting a profile does not rewrite the session history. The public screen has no controls (UX7).
**Rejected:** a delete button on the laptop screen, which anyone in the room can reach.

## Persian vocabulary
Fixed terms for every screen and content file. Approved by the product manager in topic 12.

| English (spec) | Persian | English (spec) | Persian |
|---|---|---|---|
| God (moderator) | خدا | Simple citizen | شهروند ساده |
| Citizens (side) | شهروندان | Doctor | دکتر |
| Mafia (side) | مافیا | Detective | کارآگاه |
| Introduction night | شب معارفه | Professional | حرفه‌ای |
| Night, day | شب، روز | Die-hard | جان‌سخت |
| Long turn | نوبت اصلی | Mayor | شهردار |
| Challenge | چالش | Psychiatrist | روانپزشک |
| Defense | دفاع | Seller | فروشنده |
| Accusation vote | رأی‌گیری دفاع | Sleepwalker | خوابگرد |
| Elimination vote | رأی‌گیری خروج | Godfather | پدرخوانده |
| Midday sleep | خواب نیم‌روز | Dr. Lecter | دکتر لکتر |
| Death lottery | قرعهٔ مرگ | Joker | جوکر |
| Status inquiry | استعلام | Simple mafia | مافیای ساده |
| Last-move card | کارت حرکت آخر | Bodyguard | محافظ |
| Fake wake (God only) | بیداری نمایشی | Green Path | مسیر سبز |
| Silenced | ساکت | Red Carpet | فرش قرمز |
| Shield (Die-hard, Bodyguard) | سپر | Beautiful Mind | ذهن زیبا |
| Undo | واگرد | Insomnia | بی‌خوابی |
| Next | بعدی | Dizziness | گیجی |
| No action | بدون اقدام (mafia step: بدون شلیک) | Final Shot | شلیک نهایی |

Sample narrator lines (tone reference; the content step writes the full set and the product manager reviews it):
- Night: «شب شد. همه چشم‌ها رو ببندن.» · «شهر می‌خوابه… یا حداقل وانمود می‌کنه.»
- Morning: «صبح شد. دیشب سارا از پیش ما رفت.» · «آفتاب اومد، ولی سارا دیگه با ما نیست.»
- Quiet morning: «صبح بخیر! دیشب کسی جایی نرفت. عجیبه، نه؟»
- Elimination: «علی با رأی شهر بیرون رفت.»

## Open questions
None. Every topic of the design session is settled; the list below records where.

1. Win condition and when deaths count — R1 to R3, UX1.
2. Night resolution, shots and saves — R4 to R10.
3. Information roles: Detective, Joker, Seller — R4, R11, R12.
4. Sleepwalker, Final Shot, Insomnia nights — R13 to R15.
5. Last-move cards — R16 to R20 (master plan Q1, Q9).
6. Day votes — R21 to R24. Day speech and powers — R25 to R27.
7. Die-hard inquiry, fake wakes, first night — R28 to R30.
8. Setup, dealing, seating — R31 to R33, UX2 to UX4 (master plan Q6, Q8).
9. Who sees what — R34.
10. God access, sessions, undo, day privacy — UX5 to UX7.
11. Non-Persian text, digits, profiles — UX8, UX9 (master plan Q10).
12. Visual direction, themes, art — UX10, UX11; mockups A, B, C.
13. Sound, theme choice — UX12, UX13.
14. Persian words and voice — UX14, "Persian vocabulary".

Spec section 10 is fully covered: night order (rules.md, role data), first night (R30), challenges (R26),
accusation threshold (R21), Doctor limits (R7), Joker and Godfather (R11), Die-hard (R6), Mayor (R27), silenced
player (R25), Dizziness (R19), Seller timing (R12), God access (UX7), player count and optional roles (R32).

**Handed to later stages (not design questions):** keeping the laptop awake and the God pairing mechanics
(architecture); the order of building the three themes and what to cut near the first game night (derive-plan);
the full Persian content (role reference pages, every narrator variant), written by a strong model in the content
step and reviewed by the product manager.
