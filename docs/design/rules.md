# Mafia Nights: game rules

**Status:** Approved 2026-12-17

Written in the design session (started 2026-12-17). Baseline: `Mafia Nights companion app implementation spec.md`
(called "the spec"), sections 2, 3, 5 and 10. Every rule and engine default is a `### R<n> — title` entry with at
least one given/when/then example; each example becomes an engine test named `[R<n>]`. Where a rule differs from
the spec, the entry says so under **Change from spec**, and this document wins.

Claims about the TV show (Shabhaye Mafia) that come from memory or from disagreeing sources are marked
**(unverified)**; the product manager decided each such point.

Terms: "citizen side" means every non-mafia role, "mafia side" every mafia role. "Living" means not eliminated.

## Rules

Open topics are listed in `ux-spec.md`, section "Open questions (session agenda)".

### R1 — Win condition and when it is checked
- **Citizens win** when no mafia-side player is living.
- **Mafia win** when living mafia-side players are equal to or more than living citizen-side players.
- The citizen check runs first. The engine checks after God confirms a night (deaths applied) and after every
  elimination (vote, Mayor, card or any other cause).
- A reached win is a private hint to God only (banner with an "End game" action). Nothing is announced and
  no other screen changes. If God taps "End game", the game ends and the public screen shows the end. If he does
  not, play continues normally (for example the last-move card, R3). The game ends only on God's tap.

**Change from spec:** spec 2 says mafia win when the counts are "equal". A single night can remove two citizens
(mafia shot plus a Professional shooting a citizen), jumping past equality, so the rule is "equal or more".

Examples:
- Given 3 mafia and 4 citizens alive, when the night resolves with the mafia killing citizen A and the
  Professional shooting citizen B (the Professional dies, B lives), then 3 mafia face 2 citizens and the mafia win.
- Given 2 mafia and 3 citizens alive, when a citizen is eliminated by vote, then 2 face 2 and the mafia win.
- Given 1 mafia and 2 citizens alive, when the last mafia is eliminated by vote, then the citizens win.
- Given 1 mafia and 2 citizens alive, when the night resolves with the mafia shot killing a citizen and the
  Professional killing the last mafia, then mafia count is 0 and the citizens win (citizen check first).
- Given a win was reached, when God has not tapped "End game", then the public screen and every phone show
  nothing about it, and God's next action (for example drawing the last-move card) proceeds as normal.

### R2 — Sleepwalker leaves at the morning announcement
A Sleepwalker who sacrificed himself during the night is eliminated in that night's resolution, like a night
death. The morning announcement names him with the other dead, by name only, with no cause. He counts as
eliminated for the win check that follows the night.

**Change from spec:** spec 3 says "eliminated the next day" without saying when; it is now fixed to the morning
announcement, so he does not speak or vote that day. **(unverified)** against the show's season 4.

Examples:
- Given the Sleepwalker sacrificed himself on night 2, when God publishes the morning of day 2, then the public
  screen lists the Sleepwalker among the dead by name, with no role and no cause.
- Given 3 mafia and 4 citizens alive, one of them the Sleepwalker, when he sacrifices himself, then after the
  night 3 mafia face 3 citizens and the mafia win (R1).

### R3 — Win check before the last-move card, God decides
The last-move card belongs to the end of the day: after the elimination vote and before night falls. When the
elimination by vote reaches a win (R1), the engine shows God the private hint first. If God ends the game, no
card is drawn. If he continues, the card is drawn as normal and the game goes on (for example a Beautiful Mind
return can undo the win).

**Change from spec:** spec 4 runs the win check and the card draw after each elimination without an order and
lets neither depend on God; now God decides.

Examples:
- Given 3 mafia and 4 citizens alive, when a citizen is eliminated by vote (3 against 3), then God sees the
  mafia-win hint and no card has been drawn yet.
- Given that hint, when God taps "End game", then no card is drawn and the public screen shows the end.
- Given that hint, when God continues instead, then the eliminated player draws a card; if it is Beautiful Mind
  and the guess is right, he returns and the counts are 3 against 4 again.

### R4 — Night actions land together; their effects start in the morning
All night inputs are one simultaneous set. There is no time order inside a night: a player who dies tonight
still acts tonight, and every role that woke and chose has its choice applied. Wake order is only the order God
calls roles; it never changes an outcome.
Every lasting effect of a night (deaths, a broken shield, a removed ability, a silence, a spent use) takes effect
from the next morning, when God confirms the night and announces it. Nothing a player does tonight changes what
another player can do tonight, except the Joker's mark on tonight's Detective answer (R11), which is part of the
same set.

**Change from spec:** spec 5 lists the resolution as an ordered sequence; the order now only describes how the
engine computes one simultaneous result. Settles master plan Q2 and Q4.

Examples:
- Given no Bodyguard alive and no Dr. Lecter save on the Godfather, when the mafia shoot the Professional and the
  Professional shoots the Godfather, then both die in the morning.
- Given the mafia shoot the Doctor and the Doctor, waking later, saved himself (self-save unused), when the
  night resolves, then the Doctor lives.
- Given Dr. Lecter did not save himself, when the mafia shoot the Professional and the Professional shoots
  Dr. Lecter, then Dr. Lecter and the Professional both die.
- Given the mafia shoot the Detective, when the night resolves, then the Detective's answer given that night
  stands and is recorded.

### R5 — Mafia shot
- The mafia make at most one shot a night. The Godfather makes the final choice; if he is dead or not in the
  game, the mafia agree and God enters the result. The mafia may choose not to shoot.
- Only citizen-side players may be targeted (the mafia cannot shoot their own).
- The target dies unless the Doctor saved him tonight, or he is the Die-hard with his shield whole (R6).

Examples:
- Given the mafia target citizen C and the Doctor saved C, when the night resolves, then C lives.
- Given the mafia target citizen C and the Doctor saved D, when the night resolves, then C dies.
- Given the mafia choose "no action", when the night resolves, then nobody dies from the mafia.
- Given God is on the mafia step, when targets are offered, then no mafia-side player is offered.

### R6 — Die-hard shield
The Die-hard survives the first mafia shot that reaches him and is not told. That shot breaks the shield; the
next mafia shot that reaches him kills him. A shot stopped by the Doctor's save does not reach him, so the
shield stays whole. A Professional shot at the Die-hard is a shot at a citizen (R8) and does not touch the
shield.

**Change from spec:** none; settles master plan Q3.

Examples:
- Given the shield is whole and the Doctor did not save him, when the mafia shoot the Die-hard, then he lives,
  the shield breaks and nothing in the morning shows it.
- Given the shield is broken and the Doctor did not save him, when the mafia shoot the Die-hard, then he dies.
- Given the shield is whole and the Doctor saved him, when the mafia shoot him, then he lives and the shield
  is still whole.
- Given the shield is broken and the Doctor saved him, when the mafia shoot him, then he lives.

### R7 — Doctor
- Saves one living player each night from the mafia shot only. The save has no effect on a Professional shot.
- May save himself once per game.
- May save the same player on consecutive nights.
- May choose not to save.

Examples:
- Given the Doctor has used his self-save, when God is on the Doctor step, then the Doctor's own tile is
  disabled with the reason "self-save already used".
- Given the Doctor saved P on night 1, when God is on the Doctor step on night 2, then P is offered.
- Given the Doctor saved mafia member M and the Professional shoots M, when the night resolves, then M dies
  (unless Dr. Lecter saved M).

### R8 — Professional
- Shoots one living player per night, unlimited nights; may choose not to shoot.
- A mafia-side target dies unless Dr. Lecter saved him (R9), with the Bodyguard rules in R10.
- A citizen-side target is unharmed and the Professional dies, even if the Doctor saved that citizen.

Examples:
- Given the Professional shoots citizen C and the Doctor saved C, when the night resolves, then C lives and the
  Professional dies.
- Given the Professional shoots the Die-hard with his shield whole, when the night resolves, then the Die-hard is
  unharmed, his shield is still whole, and the Professional dies.
- Given the Professional shoots Simple mafia M and Dr. Lecter saved another player, when the night resolves,
  then M dies.

### R9 — Dr. Lecter
- Saves one living mafia-side player each night from the Professional's shot only. No effect on any other
  death.
- May save himself once per game; may choose not to save.
- His save protects the player from a Professional shot redirected to him (R10).

Examples:
- Given Dr. Lecter saved Simple mafia M, when the Professional shoots M, then M lives.
- Given Dr. Lecter has used his self-save, when God is on the Dr. Lecter step, then his own tile is disabled
  with the reason "self-save already used".
- Given God is on the Dr. Lecter step, when targets are offered, then only living mafia-side players are offered.

### R10 — Bodyguard
- While the Bodyguard is alive, a Professional shot aimed at the Godfather goes to the Bodyguard instead. The
  redirected shot kills him even if his shield is whole; the Godfather is unharmed.
- The first Professional shot aimed directly at the Bodyguard does not kill him and breaks his shield; the next
  direct shot kills him.
- Dr. Lecter's save on the Bodyguard covers a redirected shot. Dr. Lecter's save on the Godfather does not stop
  the redirect: the shot still goes to the Bodyguard.

**Change from spec:** the two Dr. Lecter cases are new (the spec does not cover them).

Examples:
- Given the Bodyguard is alive and no Lecter save on him, when the Professional shoots the Godfather, then the
  Bodyguard dies and the Godfather lives.
- Given the Bodyguard is alive and Dr. Lecter saved the Bodyguard, when the Professional shoots the Godfather,
  then nobody dies.
- Given the Bodyguard is alive and Dr. Lecter saved the Godfather, when the Professional shoots the Godfather,
  then the Bodyguard dies and the Godfather lives.
- Given the Bodyguard's shield is whole, when the Professional shoots the Bodyguard directly, then he lives and
  the shield breaks.
- Given the Bodyguard's shield is broken and no Lecter save on him, when the Professional shoots him directly,
  then he dies.
- Given the Bodyguard is dead and no Lecter save on the Godfather, when the Professional shoots the Godfather,
  then the Godfather dies.

### R11 — Detective, Godfather and Joker
- Each night the Detective asks about one living player and God answers only "mafia" or "citizen" (a gesture).
- The Godfather reads "citizen" (while he keeps his abilities, R12).
- The Joker marks at most one living player a night; the mark flips the Detective's answer for that player that
  night only. The Joker has two marks per game: one on a citizen-side player, one on a mafia-side player.
- A Joker mark on the Godfather has no effect (he already reads "citizen") but it is recorded and spends the
  Joker's mafia-side mark, because the player did point. God sees an amber chip "no effect: Godfather already
  reads citizen".
- In any night order, the Joker's step comes before the Detective's, so God knows the flipped answer when the
  Detective wakes. Setup refuses an order that breaks this.

**Change from spec:** the last two points are new (spec 10 leaves the Joker on the Godfather open; the wake
order constraint is not in the spec).

Examples:
- Given no Joker mark on M, when the Detective asks about Simple mafia M, then the answer to give is "mafia".
- Given the Detective asks about the Godfather, when God reaches the Detective step, then the answer to give is
  "citizen".
- Given the Joker marked citizen C tonight, when the Detective asks about C, then the answer to give is "mafia".
- Given the Joker marked Simple mafia M on night 2, when the Detective asks about M on night 3, then the answer
  is "mafia" (the mark lasted one night).
- Given the Joker marks the Godfather and the Detective asks about the Godfather, then the answer is "citizen"
  and the Joker's mafia-side mark is spent.
- Given the Joker has spent his citizen-side mark, when God is on the Joker step, then citizen-side tiles are
  disabled with the reason "citizen mark already used".
- Given the Joker marks himself and the Detective asks about the Joker that night, then the answer is "citizen"
  and the Joker's mafia-side mark is spent. (The Joker may mark himself; the Detective, Professional,
  Psychiatrist and Seller may not pick themselves.)

### R12 — Seller
- Once per game, the Seller picks one living player other than himself. From the next morning that player is
  an ordinary player of his side: a Simple citizen or a Simple mafia in every respect. Every ability on his role
  card is gone, passive ones included, for the rest of the game.
- That night the bought player still acts normally (R4).
- In the morning God announces the bought player's name, never his role.
- His role's night step stays in the script as a fake wake (God-only note "ability sold"), so the missing call
  does not reveal his role.
- Buying a Simple citizen or Simple mafia changes nothing but still spends the Seller's use.

Consequences by role: a bought Godfather reads "mafia" to the Detective and loses the final say on the shot
(the mafia then agree, R5); a bought Die-hard loses his shield and remaining inquiries; a bought Bodyguard loses
his shield and the redirect; a bought Mayor loses the day power; a bought Doctor, Dr. Lecter, Detective,
Professional, Psychiatrist, Joker or Sleepwalker can no longer act.

**Change from spec:** spec 3 says the Seller "takes one player's ability"; now the bought player becomes a
simple player of his side, passive abilities included, and the effect starts the next morning.

Examples:
- Given the Seller buys the Doctor on night 3, when the Doctor saves citizen C that same night and the mafia
  shoot C, then C lives.
- Given the Doctor was bought on night 3, when God runs night 4, then the Doctor step is shown as a fake wake
  marked "ability sold" and its input has no effect.
- Given the Godfather was bought on night 2, when the Detective asks about him on night 3, then the answer is
  "mafia".
- Given the Godfather was bought on night 2, when the Detective asks about him on night 2, then the answer is
  "citizen".
- Given the Die-hard with a whole shield was bought on night 2, when the mafia shoot him on night 3 and the
  Doctor did not save him, then he dies.
- Given the Bodyguard was bought, when the Professional shoots the Godfather, then the Godfather dies unless
  Dr. Lecter saved him.
- Given the Seller has used his purchase, when God runs a later night, then the Seller step is a fake wake.

### R13 — Sleepwalker
- While he has his one use, the Sleepwalker is called at the start of each night (after a Final Shot step, R14)
  and signals whether he sacrifices himself.
- On a sacrifice night every mafia-side action is void: the mafia shot, a Final Shot (R14), Dr. Lecter's save
  and the Joker's mark. Passive traits stay: the Godfather still reads "citizen", the Bodyguard still takes a
  redirected Professional shot and keeps his shield rule. God still calls every mafia step and records what they
  point at (for the recap); the inputs have no effect.
- Citizen-side roles act normally that night.
- The Sleepwalker is eliminated in the morning (R2).
- A dead or bought Sleepwalker's step is a fake wake.

**Change from spec:** spec 3 says "the mafia can do nothing"; now spelled out (Lecter and Joker included,
passives not, Final Shot included). Settles master plan Q7.

Examples:
- Given the Sleepwalker sacrifices himself, when the mafia point at citizen C and nobody saved C, then C lives.
- Given the Sleepwalker sacrifices himself and Dr. Lecter saved Simple mafia M, when the Professional shoots M,
  then M dies.
- Given the Sleepwalker sacrifices himself and the Joker marked citizen C, when the Detective asks about C, then
  the answer is "citizen".
- Given the Sleepwalker sacrifices himself and the Bodyguard is alive, when the Professional shoots the
  Godfather, then the Bodyguard dies and the Godfather lives.
- Given a Final Shot is active and the Sleepwalker sacrifices himself, when the drawer shoots citizen C, then C
  lives.

### R14 — Final Shot night
- When the Final Shot card is active, its drawer (already eliminated) is the first step of the coming night. He
  wakes alone and picks one living player, or no shot. As an eliminated player he may stay awake for the rest of
  that night.
- That night the mafia still wake and Dr. Lecter and the Joker act, but the mafia have no shot.
- The Final Shot follows the mafia shot rules, except that it may target any living player, mafia included: the
  Doctor's save stops it, the Die-hard's shield applies (R6). Dr. Lecter's save does not stop it (R9) and the
  Bodyguard redirect does not apply (R10).
- A Sleepwalker sacrifice voids it (R13).
- The Dizziness drawer uses the same first step of the night (R19); only one card is drawn per day, so the two
  never meet.

**Change from spec:** spec 2 says the drawer is held aside and returns after the elimination vote; the card is
now drawn after the elimination (R3), so the drawer acts at the start of the night.

Examples:
- Given Final Shot is active, when God opens the night, then the first step is the drawer's and the mafia step
  offers no shot.
- Given Final Shot is active, when the drawer shoots Simple mafia M and Dr. Lecter saved M, then M dies.
- Given Final Shot is active, when the drawer shoots citizen C and the Doctor saved C, then C lives.
- Given Final Shot is active and the Die-hard's shield is whole, when the drawer shoots the Die-hard and the
  Doctor did not save him, then he lives and his shield breaks.

### R15 — Insomnia night
When the Insomnia card is active, the coming night has no steps: nobody is called, no use is spent, no inquiry
is possible, and God goes straight to the next day. The next day has no night deaths and no silenced player.

Examples:
- Given Insomnia is active, when God ends the day, then the next day starts without a night script and every
  role's uses are unchanged.
- Given Insomnia is active and the Sleepwalker has his use, when the next day starts, then he still has it.

### R16 — Last-move deck
- Six cards: Green Path, Red Carpet, Beautiful Mind, Insomnia, Dizziness, Final Shot. God can switch any card
  off at setup, or switch the whole deck off.
- The deck is shuffled at the start of the game; each card is drawn at most once per game. When the deck is
  empty, no card is drawn.
- A card is drawn by a player eliminated during the day (by the elimination vote or by the Mayor), at the end of
  the day, after the win check (R3). Players who die at night draw nothing.
- With manual dealing (physical role cards, R31) the last-move cards are physical too: the drawer takes a card at
  the table and God records which one it was. The app draws nothing. God is offered only the cards that are switched
  on and not yet recorded. Everything after that (the phone, the choices, publishing) is the same. With automatic
  dealing the app draws from its shuffled deck.
- The card is shown on the drawer's phone and on God's console. Its name and effect reach the public screen
  only when God publishes them. Secret choices (Dizziness, R19) are never published while the game runs.
- After the end, the recap on every screen names every drawn card, its drawer and its open choice (R34); the
  Dizziness pick waits for God's reveal (R19).

**Change from spec:** "once per game", the Mayor case and recording physical cards are new (recording: the product
manager, 2026-12-22). **(unverified)** that the show used each card
once per game. The recap after the end and God's reveal are new (S17, S23).

Examples:
- Given the deck holds Insomnia and Final Shot, when Insomnia was drawn on day 2, then on day 3 the draw can only
  be Final Shot.
- Given all enabled cards have been drawn, when a player is eliminated by vote, then no card is drawn.
- Given the Mayor eliminates a defendant directly, when the day ends, then that player draws a card.
- Given a player dies at night, when the morning is published, then he draws no card.
- Given manual dealing and the eliminated player takes the Red Carpet card at the table, when God records Red
  Carpet, then that player's draw is Red Carpet.
- Given manual dealing and Insomnia was recorded on day 2, when a player is eliminated on day 3, then Insomnia is
  not offered and recording it is refused.
- Given automatic dealing, when God's command names a card, then it is refused.
- Given Green Path and Dizziness were drawn and the game has ended, when a phone shows the recap before God
  reveals everything, then it shows both cards and the Green Path choice but not the Dizziness pick.

### R17 — Green Path
The drawer names one living player. In the next day's accusation vote that player cannot be accused: God's vote
sheet does not offer him. If he dies in the night between, the card has no effect.

**Change from spec:** spec 2 says "that day"; the card is drawn after the day's elimination, so it acts on the
next day (master plan Q1).

Examples:
- Given the drawer on day 2 chose player P, when the accusation vote of day 3 opens, then P is not offered.
- Given the drawer on day 2 chose P and P died on night 2, when day 3 starts, then the card has no effect.

### R18 — Red Carpet
The drawer names one living player. On the next day that player goes into defense without an accusation vote,
together with anyone the accusation vote sends. If he dies in the night between, the card has no effect.

**Change from spec:** acts on the next day (master plan Q1).

Examples:
- Given the drawer on day 2 chose P, when the accusation vote of day 3 sends nobody to defense, then P alone is
  in defense and the one-accused elimination vote follows.
- Given the drawer on day 2 chose P, when the accusation vote of day 3 sends Q to defense, then P and Q are both
  in defense.

### R19 — Dizziness
- The drawer acts at the start of the coming night, alone, in the same first step as a Final Shot (R14), and
  picks one living player in secret. Only God knows who; the chosen player is not told, and nothing is
  published about the choice while the game runs. After the end it stays off the phones and the laptop until
  God reveals everything (R34); then every screen's recap shows the pick and marks the dizzy player's acts and
  calls as having no effect.
- The chosen player is ineffective for that night and the next day: any night action he takes that night has no
  effect (a limited use he spends is still spent, because he chose), any day power he uses the next day has no
  effect, and none of his votes the next day are counted. Passive traits stay (a Die-hard's shield, the
  Godfather reading "citizen", the Bodyguard redirect). The mafia shot is a team action and still happens if the
  Godfather is dizzy.
- God's console reminds God of the dizzy player at every affected step and vote; vote thresholds do not change,
  so the table cannot work out who it is from the numbers.

**Change from spec:** replaces both versions in spec 2 and spec 10 (one vote not counted; ability disabled for
24 hours) with this one; the version setting is dropped. Settles master plan Q9: it is a temporary removed
ability plus uncounted votes. The reveal after the end is new (S23).

Examples:
- Given the Doctor is dizzy tonight, when he saves citizen C and the mafia shoot C, then C dies.
- Given the Doctor is dizzy and saves himself, when the night resolves, then the save has no effect and his
  self-save is spent.
- Given the Detective is dizzy, when he asks about Simple mafia M, then God gives a fixed "citizen" answer and the
  console notes that the answer is not real.
- Given the Professional is dizzy, when he shoots citizen C, then nobody dies from the shot, the Professional
  included.
- Given the Sleepwalker is dizzy, when he sacrifices himself, then the mafia act normally, he stays alive and his
  use is spent.
- Given player P is dizzy on day 3 and 9 players vote, when P raises his hand for Q in the accusation vote, then
  Q's count does not include P.
- Given the Mayor is dizzy on day 3, when he uses his power, then nothing happens and the power is spent.
- Given the Die-hard with a whole shield is dizzy, when the mafia shoot him that night, then he lives and his
  shield breaks.
- Given the Detective was dizzy on night 7 and the game has ended, when the laptop shows the recap before God
  reveals everything, then night 7 has no Dizziness line and no line for the Detective.
- Given the same game, when God reveals everything, then night 7 shows who made the Detective dizzy and his
  question, marked as having no effect.

### R20 — Beautiful Mind
- The drawer announces aloud one living player and one role. A mafia drawer may name only citizen-side roles.
  Any role in the game may be named, Simple citizen and Simple mafia included.
- If the guess is right, the drawer returns to the game in his seat, with his role and remaining uses, and the
  named player's role becomes public. If wrong, nothing changes.
- A public role is shown next to that player on every screen once God publishes it. If that player later dies,
  his role's night step is skipped (no fake wake), because everyone already knows the role.
- After a right guess the win check runs again (R1).

**Change from spec:** spec 2 does not say how the guess is made or what it reveals; now the guess is public and
reveals the named player.

Examples:
- Given citizen drawer D names player P as the Detective and P is the Detective, when God confirms, then D is
  alive again and the public screen shows P as the Detective.
- Given mafia drawer D, when God enters the guess, then only citizen-side roles are offered.
- Given D names P as Simple citizen and P is a Simple citizen, when God confirms, then D returns and P is shown
  as Simple citizen.
- Given D names P as the Doctor and P is Simple mafia, when God confirms, then D stays eliminated and no role is
  shown.
- Given P was revealed as the Doctor and later dies, when God runs the next night, then there is no Doctor step.

### R21 — Accusation vote
- God calls every living player in seat order, from the day's start seat, except a Green Path player (R17).
  Each living player may raise a hand for as many players as he likes.
- A player goes to defense with votes from at least half of the living players, rounded up: ⌈living ÷ 2⌉.
- A dizzy player's raised hands are not counted (R19); the threshold does not change.
- Default visibility: open hands. God may switch any single vote to eyes closed (R24).

**Change from spec:** none, except that "as many hands as he likes" and the rounding are now explicit.
**(unverified)** that the show allows several hands per voter.

Examples:
- Given 9 players alive, when P gets 5 hands, then P goes to defense; with 4 hands he does not.
- Given 10 players alive, when P gets 5 hands, then P goes to defense.
- Given 9 alive and voter V dizzy, when P gets 5 hands one of which is V's, then P has 4 counted votes and does
  not go to defense.
- Given voter V raises his hand for both P and Q, when the counts are entered, then V counts toward both.

### R22 — Elimination vote
- Eligible voters: living players who are not in defense.
- **One accused:** open hands by default. He is eliminated with votes from at least half of the eligible voters:
  ⌈eligible ÷ 2⌉.
- **Several accused:** eyes-closed vote by default. Every eligible voter votes for exactly one accused. The
  accused with the most votes is eliminated; a tie on the most votes goes to the death lottery (R23).
- A dizzy player's vote is not counted (R19); the eligible count used for the threshold does not change.
- God's console warns, never blocks, when the entered counts do not add up to the eligible voters (less any
  dizzy voter).
- Nobody in defense: no elimination vote; the day ends without an elimination (and without a card).
- Defense turns run in seat order from the day's start seat, a Red Carpet player (R18) included.

**Change from spec:** "half of the votes" is now pinned to half of the eligible voters, rounded up; "exactly one
vote each" is explicit.

Examples:
- Given 9 alive and P alone in defense, when 4 of the 8 eligible voters raise hands, then P is eliminated; with
  3 hands he stays.
- Given P and Q in defense with 7 eligible voters, when the counts are P 4 and Q 3, then P is eliminated.
- Given P, Q and R in defense with 6 eligible voters, when the counts are P 3, Q 3, R 0, then P and Q go to the
  death lottery.
- Given P and Q in defense with 7 eligible voters, when God enters P 4 and Q 2, then the console warns that 6
  of 7 votes are entered.

### R23 — Death lottery
- On a tie among the most-voted accused, the tied players draw from face-down cards numbered 1 to n (n = number
  tied). Exactly one card is red; its drawer is eliminated, the others stay.
- The app shuffles and shows the cards on the public screen; each tied player calls a number aloud and God taps
  it; the card flips on the public screen. With physical cards, God taps the eliminated player instead.
- The eliminated player then draws a last-move card (R16).

**Change from spec:** spec 2 says the player who draws the green tick stays; with three or more tied, the rule is
now one red card, so exactly one player leaves.

Examples:
- Given P and Q tied, when P calls card 2 and it is red, then P is eliminated and Q stays.
- Given P, Q and R tied, when the cards are drawn, then exactly one of them is eliminated.

### R24 — Vote visibility
Every vote is open (hands up, everyone sees) or closed (eyes shut, only God sees). Defaults: accusation vote
open (setting at setup), one-accused elimination open, several-accused elimination closed. God can change the
mode of any single vote before entering its result. Closed votes reach the public screen only as their outcome;
open vote counts reach it only when God posts them.

Examples:
- Given an open accusation vote, when God posts the tally, then the public screen shows each accused's counted
  votes.
- Given a closed elimination vote, when God applies the result, then the public screen shows only who was
  eliminated.

### R25 — Psychiatrist and silence
- The Psychiatrist may silence one living player other than himself per night, two uses per game. The same
  player may be silenced again on a later night.
- The silence covers the next day: the player's long turn is skipped, he cannot be granted a challenge, and if he
  is in defense his defense turn passes in silence. He still votes and can still be accused.
- God announces the silenced player's name in the morning, never a reason or role.

**Change from spec:** spec 10 says he skips his long turn and cannot speak in defense; now also no challenge,
self-silence forbidden, and the morning announcement is explicit.

Examples:
- Given the Psychiatrist silenced P on night 2, when the speaking round of day 2 reaches P, then P's turn is
  skipped and the console moves to the next speaker.
- Given P is silenced, when God taps the challenge icon on P's tile, then it is disabled with the reason
  "silenced today".
- Given P is silenced and in defense, when the vote runs, then P votes in the accusation vote and his defense
  timer runs without speech.
- Given God is on the Psychiatrist step, when targets are offered, then the Psychiatrist's own tile is not
  offered.
- Given the Psychiatrist has used both silences, when God runs a later night, then the step is a fake wake.

### R26 — Speaking round, challenges and timers
- Each day God picks a start seat; living players speak once each in clockwise seat order, skipping eliminated
  and silenced players. Each has one long turn.
- Every living player has one challenge per round, a short talk outside his normal turn. God starts it whenever
  the group agrees, at any time in the speaking stage: before the first speaker, between two turns, during a turn
  or after the last turn. The app records who used his challenge and runs its timer.
- No challenge during defense or the votes. A silenced player cannot take one (R25). Nobody can take one during
  his own long turn. A long turn in progress (running or paused) pauses during the challenge and resumes from its
  remaining time when the challenge ends. With none in progress, nothing resumes. A challenge started while
  another runs ends that one, and the waiting turn still resumes.
- Default times (setup can change them): long turn 60 s, challenge 30 s, defense 60 s. God can pause or extend
  any running timer.

**Change from spec:** spec 2 has the speaker name who gets the challenge. Since 2026-12-21 (the user's request),
God starts it at any time in the speaking stage, one per player per round. Before that, a speaker could grant at
most one during his long turn. «none during defense» and the default times are new.

Examples:
- Given seats 1 to 9 with 4 eliminated and start seat 8, when the round runs, then the order is 8, 9, 1, 2, 3,
  5, 6, 7.
- Given P took a challenge earlier in the round, when God taps P's challenge icon, then it is disabled with the
  reason "challenge already taken this round".
- Given S's long turn has 25 s left, when God starts a challenge for P, then S's timer pauses at 25 s and resumes
  from 25 s when P's challenge ends.
- Given nobody has spoken yet today, when God starts a challenge for P, then P's timer runs alone and when it
  ends no timer runs.
- Given S's turn has ended and the next speaker has not started, when God starts a challenge for P, then P's timer
  runs alone and nothing resumes.
- Given God started a challenge for P during S's turn, when God starts one for Q in the same turn, then it starts.
- Given S is speaking his long turn, when God taps S's challenge icon, then it is disabled with the reason "he is
  speaking".

### R27 — Mayor
- Once per game, when two or more players are in defense and the Mayor is not one of them, the Mayor may either
  cancel the elimination vote (nobody leaves that day) or eliminate one defendant directly.
- It is secret: after the defenses, with everyone's eyes closed for the midday sleep, God calls the Mayor and the
  Mayor signals. God announces only the outcome ("by the Mayor's decision"), never who the Mayor is.
- God makes the call every time two or more are in defense and the Mayor is in the game, even if the Mayor is
  dead, has used his power, has been bought or is himself in defense, so the call reveals nothing. In those
  cases the call has no effect. Only when the Mayor is dead and his role is public (R20, R28) is the call
  dropped.
- If the Mayor acts, there is no elimination vote that day. If he eliminates a defendant, that player draws a
  last-move card (R16) and the win check runs (R1). If he passes, the eyes-closed vote runs (R22).

**Change from spec:** the secret call during the midday sleep is new. **(unverified)** how the show handled it.

Examples:
- Given P and Q in defense and the Mayor unused, when the Mayor signals Q, then Q is eliminated, no vote is held
  and Q draws a card.
- Given P and Q in defense, when the Mayor signals "cancel", then nobody is eliminated that day and no card is
  drawn.
- Given only P in defense, when the defenses end, then the Mayor is not called and the one-accused vote runs.
- Given the Mayor is in defense with P, when God calls the Mayor, then the console marks the call as having no
  effect.
- Given the Mayor is dead and his role not public, when two players are in defense, then God still calls him
  (fake call).

### R28 — Die-hard inquiry
- At the end of each night, God calls the Die-hard, who signals whether he wants an inquiry. He has two per game.
- If he asks, the next morning God announces the roles of every eliminated player, including that night's
  deaths, as a list in a fixed role order (never in order of elimination and never with names). Each entry is
  the role as dealt, even if the player had been bought (R12).
- From then on, those roles are public: for each listed role whose holder is dead, the night step is dropped
  (R29).
- A Die-hard who asks and dies that same night still gets the inquiry (R4). A dead, bought or dizzy Die-hard's
  call has no effect (fake wake; a dizzy request is spent, R19).

**Change from spec:** fixed role order, dealt role and the same-night case are new.

Examples:
- Given a Simple citizen (day 1), the Doctor (night 1) and the Godfather (day 2) are eliminated, when the
  Die-hard asks on night 2 and the mafia kill the Professional that night, then the morning list holds those
  four roles in fixed role order (for example Godfather, Doctor, Professional, Simple citizen), without names.
- Given the eliminated Doctor had been bought by the Seller, when the inquiry is announced, then the list shows
  "Doctor".
- Given the Die-hard asks and is killed that night, when God publishes the morning, then the inquiry list is
  announced too.
- Given the Die-hard has used both inquiries, when God runs a later night, then his step is a fake wake.

### R29 — Calling roles at night: secrecy until revealed
- Every role dealt in the game is called every night, in night order, whether its holder is alive or dead, has
  uses left or not, was bought or not. A role not dealt is never called.
- A role's call is dropped only when its holder is dead **and** his role has become public by any means (a
  Die-hard inquiry, R28; a Beautiful Mind guess, R20).
- Calls that cannot change anything (dead holder, no uses left, bought, ability blocked tonight) are fake wakes:
  God sees them marked as such, with a suggested pause of a random 5 to 9 seconds, and any input changes no
  outcome (a limited use a dizzy player spends is still spent, R19).
- The mafia team call stays while any mafia-side player is alive.

**Change from spec:** spec 4 makes fake wakes only for dead roles; now every call that cannot act is a fake
wake, including living roles with no uses left.

Examples:
- Given the Joker is alive and has used both marks, when God runs the night, then the Joker is called and the
  step is marked fake wake.
- Given the Doctor is dead and no inquiry has happened, when God runs the night, then the Doctor is called as a
  fake wake.
- Given the Doctor is dead and an inquiry listed "Doctor", when God runs the next night, then there is no Doctor
  step.
- Given the game was set up without a Seller, when God runs any night, then there is no Seller step.
- Given a fake wake, when God opens the step, then the pause bar runs for a duration between 5 and 9 seconds.

### R30 — Introduction night
- The game opens with an introduction night before day 1. Nobody shoots and no role acts.
- The mafia team wakes and recognises each other.
- With manual dealing (physical cards), God also calls each special role dealt in the game, one at a time, so
  God sees who holds it. With automatic dealing, only the mafia wake (God already knows every role).
- Day 1 follows with the full speaking round and votes. Night 1 is the first night with actions.
- A setup setting offers the alternatives: a full first night (mafia meet and every role acts), or an
  introduction day (speaking, no votes) followed by a full night 1.

**Change from spec:** spec 10 defaults to a first night with a shot; now the default is an introduction night
without any action. **(unverified)** that this is the show's opening.

Examples:
- Given automatic dealing and the default setting, when the game starts, then the God script has one step (the
  mafia wake) and no action inputs, and day 1 follows.
- Given manual dealing with Doctor, Detective and Godfather in the game, when the introduction night runs, then
  God calls the mafia team, then each of those special roles in night order.
- Given the introduction night, when it ends, then no player has died and no use is spent.

### R31 — Dealing
- **Automatic:** the server deals the configured role list to the seated players at random. Each phone receives
  only its own role; God's console receives all.
- **Manual (physical cards):** roles are registered on God's console during the introduction night (R30). God
  calls the mafia team and taps every player who wakes; then calls each special role in night order and taps the
  player who wakes. Players not tapped are Simple citizens; tapped mafia without a special mafia role are Simple
  mafia.
- The console checks the registration against the role list and shows mismatches to God only (for example
  "two players tapped as Doctor", "mafia: 3 of 4"). Day 1 cannot start until the registration matches. God can
  correct any entry at any time; corrections are logged.
- Players never enter roles on their phones. After registration each phone shows its owner's registered role.

**Change from spec:** spec 4 lets players or God enter roles on the player's own phone; now only God enters them,
during the introduction night. Settles master plan Q8 (no phone can show a mismatch message).

Examples:
- Given automatic dealing, when the server deals, then the message to each phone contains exactly one role, its
  own, and the public screen receives none.
- Given manual dealing with 4 mafia configured, when God has tapped 3 mafia, then the console shows "mafia: 3 of
  4" and the next step is disabled.
- Given manual dealing, when God taps P as Doctor and then taps Q as Doctor, then the console shows that the
  Doctor is tapped twice.
- Given manual registration is complete, when P opens his phone, then it shows the role God registered for P.

### R32 — Setup validation
- **Refused** (setup cannot finish): no mafia; mafia equal to or more than citizens; a special role chosen
  twice; more roles than players; fewer than 6 or more than 20 players; a night order with the Detective before
  the Joker (R11).
- **Warnings only:** mafia count far from a third of the players (suggestion: ⌊players ÷ 3⌋, for example 4 of
  12); Bodyguard without Godfather; Joker without Detective; Dr. Lecter without Professional.
- Every special role is optional. Unfilled slots become Simple citizens or Simple mafia. A game with only Simple
  roles is valid. The role record has no `optional` field.

**Change from spec:** the refused list is new; the `optional` field in spec 9 is removed (master plan Q6).

Examples:
- Given 8 players with 4 mafia, when God finishes setup, then it is refused (mafia equal to citizens).
- Given 12 players with 4 mafia and only Simple roles, when God finishes setup, then it is accepted.
- Given 12 players with 2 mafia, when God finishes setup, then it is accepted with the warning "usually 4 mafia
  for 12 players".
- Given a Bodyguard and no Godfather, when God finishes setup, then it is accepted with a warning.
- Given 21 players, when God finishes setup, then it is refused.

### R33 — Seating
God sets the seats once, before dealing, by tapping players in clockwise order starting from his left; the first
tapped is seat 1. God can edit the order at any time. Turn order follows seats (R26).

**Change from spec:** players no longer pick seat numbers on their phones.

Examples:
- Given players A to F unseated, when God taps C, A, F, B, E, D, then C is seat 1 and D is seat 6.
- Given seating is complete, when God moves B from seat 4 to seat 2, then the seats in between shift by one and
  the speaking order follows the new seats.

### R34 — Who sees what
- A player's phone receives his own role and nothing about any other player's role, side, uses or night actions,
  except roles that are public. This holds for mafia players too (no list of teammates) and for eliminated
  players.
- A role is public only after: a Die-hard inquiry list (R28, roles only, no names), a right Beautiful Mind guess
  (R20, that player's role), or the end of the game (God tapped "End game": every role, on every screen).
- After the end, every screen also gets the recap of the game, night actions included, except the Dizziness
  pick, the dizzy player's acts and every Mayor call but a cancel that took effect. God's end screen then offers
  one action, «reveal everything», accepted once and only after the end; from then on every screen gets the
  same full recap as God. God can undo it like any public action. Before the end none of this reaches any
  screen but God's.
- The public screen receives only what God has published (morning items, posted tallies, vote outcomes, cards)
  and the public state of play (who is alive, seats, timers, the speaker). Until God reveals the recap after the
  end, it never receives a dizzy player, a shield, a mark, a use count or a night input.
- God's consoles receive everything.

**Change from spec:** none in substance; spec 6 and 7 rules collected, with the end-of-game reveal and
eliminated players made explicit. The recap on every screen after the end (S17) and God's reveal (S23) are
new; the user asked for both.

Examples:
- Given automatic dealing, when the server sends any message to player P's phone during play, then it contains
  no role other than P's own and no public-role exception that has not happened.
- Given P is mafia, when his phone draws the roster, then other mafia members carry no marker.
- Given P is eliminated, when his phone reconnects, then the snapshot holds no more roles than a living player's.
- Given player D is dizzy, when the public screen receives its snapshot, then nothing in it names D or dizziness.
- Given the Die-hard inquiry listed Doctor and Simple citizen, when the public screen shows the roster, then no
  role is attached to any name.
- Given God taps "End game", when the public screen and every phone redraw, then every player's role is shown.
- Given the game has not ended, when God sends the reveal, then it is refused and no screen changes.
- Given God revealed everything, when he sends it again, then it is refused.
- Given God revealed everything, when a phone reconnects, then its recap equals God's.
- Given God revealed everything, when he undoes it, then phones and the laptop get the recap without the
  Dizziness pick again.

## Role data points

Night call order (R29): 0 card drawer (Final Shot or Dizziness, R14, R19; only when active) · 1 Sleepwalker ·
2 mafia team · 3 Dr. Lecter · 4 Joker · 5 Psychiatrist · 6 Seller · 7 Doctor · 8 Detective · 9 Professional ·
10 Die-hard. The order is data; the only constraint is Joker before Detective (R11). Godfather, Bodyguard, Simple
mafia and Simple citizen have no step of their own; the Mayor acts by day (R27).

Fixed role order (inquiry lists, R28; setup lists): Godfather, Dr. Lecter, Joker, Bodyguard, Simple mafia, Doctor,
Detective, Professional, Die-hard, Mayor, Psychiatrist, Seller, Sleepwalker, Simple citizen.

| Role | Side | Step | Action, uses | Self | Valid targets | Passive |
|---|---|---|---|---|---|---|
| Simple citizen | citizen | — | none | — | — | — |
| Doctor | citizen | 7 | save from the mafia shot or Final Shot, every night | once per game | any living player | — |
| Detective | citizen | 8 | ask mafia or citizen, every night | no | any living player but himself | — |
| Professional | citizen | 9 | shoot, every night | no | any living player but himself | — |
| Die-hard | citizen | 10 | request an inquiry, 2 per game | — | — | survives the first mafia shot that reaches him (R6) |
| Mayor | citizen | day | cancel the vote or eliminate a defendant, once (R27) | — | a defendant | — |
| Psychiatrist | citizen | 5 | silence for the next day, 2 per game (R25) | no | any living player but himself | — |
| Seller | citizen | 6 | buy, once (R12) | no | any living player but himself | — |
| Sleepwalker | citizen | 1 | sacrifice, once (R13) | — | — | — |
| Godfather | mafia | in 2 | final say on the mafia shot | — | — | reads "citizen" (R11) |
| Dr. Lecter | mafia | 3 | save from the Professional, every night | once per game | living mafia-side players | — |
| Joker | mafia | 4 | mark, 2 per game: one citizen-side, one mafia-side (R11) | yes (counts as his mafia-side mark) | any living player | — |
| Simple mafia | mafia | in 2 | joins the shot | — | — | — |
| Bodyguard | mafia | in 2 | none of his own | — | — | redirect and shield (R10) |

Mafia shot (step 2): one living citizen-side player or no shot (R5). Final Shot: any living player or no shot
(R14). Dizziness: any living player (R19). Every action step also offers "no action". A dead, bought or used-up
role keeps its step as a fake wake until its death and role are public (R29).

Season data (spec 9 `season` field): seasons 1 to 3 for all roles except Seller, Sleepwalker and Bodyguard
(season 4). The `optional` field is removed (R32).
