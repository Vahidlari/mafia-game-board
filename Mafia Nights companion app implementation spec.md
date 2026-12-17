# Mafia Nights companion app: implementation spec

Dec 17, 2026 · @Vahid

## 1. Overview

Build a LAN-hosted web app that runs Shabhaye Mafia style games for a friend group. Players use their phones, the moderator (God) gets a control console, and a shared screen shows public state. The server runs on the owner’s laptop and every device joins the same Wi-Fi.

**Goals**

- Take over God’s bookkeeping: night script, night resolution, turn order, timers, vote tallies, event log.
- Give each player a private phone view that shows only their own role, plus a rules reference for that role.
- Keep the game flowing when phones lock, sleep or reconnect.
- Add atmosphere: role art, sounds, night and morning animations, an end-of-game recap.

**Scope**

- Rules base: Shabhaye Mafia, season 1 to 3 roles, plus Seller, Sleepwalker and Bodyguard (season 4). Every special role is optional and chosen at setup, down to a plain game with only Simple citizens and Simple mafia.
- Three web views: Player, God, Public display. The game runs entirely in Persian: every screen, role name, prompt, narrator line, button, timer label, error message and rules text is Persian (RTL, Persian font, Persian digits where natural). No English string reaches a user. This spec and the code are English; all user-facing text lives in one Persian string file.
- God only moderates and does not play. Roles can be dealt by the app or dealt physically with cards and entered in the app.

**Non-goals**

- Native apps, internet play, accounts or passwords, HTTPS, any router configuration.
- Night actions on player phones. Eyes stay closed at night and only God uses a screen.
- Season 5 and 6 roles (Bomber, Zodiac and others) and the separate Pedarkhande show scenario (Saul Goodman, Matador, Nostradamus, Constantine). The Godfather role itself stays.

## 2. Game rules

Base: the Iranian reality show Shabhaye Mafia, seasons 1 to 3. Points where sources disagree or the owner has not decided are listed in section 10.

**Win conditions**

- Citizens win when every mafia member is eliminated.
- Mafia wins when mafia count equals citizen count.

**Day**

1. Speaking round: living players speak in seating order, starting from a seat God picks. Each player gets one long turn.
2. Challenge: a short extra turn that can happen before or after any player’s long turn. The speaker names aloud who gets it. The challenged player speaks for the challenge timer, and each player can take one challenge per round. God starts it from his screen.
3. Accusation vote (open hands by default): a player who gets at least half of the living players’ votes goes to defense.
4. Defense: each accused player speaks for the defense timer. Accused players cannot vote.
5. Elimination vote. One accused player: open hands, eliminated with at least half of the votes. Several accused players: eyes-closed vote, one vote per player, the most votes is eliminated (the show calls this the midday sleep).
6. Tie: death lottery. The tied players each draw a card and the one who draws the green tick stays.
7. The eliminated player draws a last-move card. Their role is not announced.

**Role secrecy**

Roles of eliminated players stay secret. The Die-hard may ask for a status inquiry twice per game. God then announces the roles of all eliminated players as a list, without saying who held which role. After an inquiry, those roles are public and God skips them in the night script.

**Vote visibility**

Each vote is open (hands raised, everyone sees) or closed (eyes shut, God counts). The defaults above apply and God can change the mode for any single vote.

**Last-move cards**

The app draws one at random for a player eliminated by vote. God can disable cards in settings.

| Card | Effect |
| --- | --- |
| Green Path | Shields one chosen player from elimination that day |
| Red Carpet | The drawer accuses one player, who must enter defense that day |
| Beautiful Mind | The drawer guesses one role that has not been announced. A right guess returns them to the game. A mafia drawer may only guess citizen roles |
| Insomnia | Nobody sleeps tonight: no night actions, the game goes straight to the next day |
| Dizziness | One chosen player’s vote is not counted that day |
| Final Shot | The drawer is held aside, returns after the elimination vote and fires the night shot in place of the mafia. The Doctor can save the target and all night rules apply |

## 3. Roles

Roles are data, not code branches: each role is a record with side, abilities, use limits, night position, Persian prompt text and artwork (section 9). Every special role is optional. At setup the players choose which roles are in the game, and every unchosen slot becomes Simple citizen or Simple mafia. A game with no special roles at all is valid (the simple game).

| Role | Side | Ability | Limits |
| --- | --- | --- | --- |
| Simple citizen | Citizen | None | Fills the player count |
| Doctor | Citizen | Saves one player from the mafia shot each night | May save himself once |
| Detective | Citizen | Asks God each night whether one player is mafia | Godfather reads as citizen. Joker flips the answer |
| Professional | Citizen | Shoots one player each night and kills a mafia target | Unlimited shots. Shooting a citizen kills the Professional, even if the Doctor saved that citizen |
| Die-hard | Citizen | Survives the first mafia shot and is not told. The shield breaks on that first attempt, so the next shot kills him. Can request a status inquiry of eliminated roles | Two inquiries per game |
| Mayor | Citizen | Once, when two or more players are in defense and he is not one: cancels the elimination vote, or eliminates one defendant directly | One use, day only |
| Psychiatrist | Citizen | Silences one player for the next day | Two uses per game |
| Seller | Citizen | Takes one player’s ability for the rest of the game. Next morning God announces who was chosen, not the role | One use. The Seller does not gain the ability |
| Sleepwalker | Citizen | Wakes before everyone. Sacrifices himself so the mafia can do nothing that night. Eliminated the next day | One use. Other citizen roles act normally that night |
| Godfather | Mafia | Makes the final choice of the nightly shot | If dead or not in the game, the mafia decide by consensus |
| Dr. Lecter | Mafia | Saves one mafia member from the Professional’s shot | May save himself once |
| Joker | Mafia | Marks one player so the Detective’s result on that player is flipped | Two uses per game: once on a citizen, once on a mafia member |
| Simple mafia | Mafia | None, joins the shot discussion |  |
| Bodyguard | Mafia | Survives the first Professional shot aimed at him. While alive, a Professional shot aimed at the Godfather hits him instead | He dies from the redirected shot, the Godfather survives |

**Default composition, 12 players (season 1):** 4 mafia (Godfather, Dr. Lecter, 2 Simple mafia) and 8 citizens (Doctor, Detective, Professional, Die-hard, Mayor, Psychiatrist, 2 Simple citizens). The app suggests roughly one third mafia for other sizes and warns on invalid setups, but the players decide. A simple preset deals only Simple citizens and Simple mafia (for example 8 and 4). The night is then just the mafia waking and agreeing on a target.

**Night order (default, stored as data)**

1. Sleepwalker, if in the game.
2. Mafia wake together and agree on the target. The Godfather decides.
3. Dr. Lecter.
4. Joker.
5. Psychiatrist.
6. Seller.
7. Doctor.
8. Detective.
9. Professional.
10. Die-hard wakes and signals silently whether he wants a status inquiry (only while uses remain). If he does, God announces the result in the morning. A dead Die-hard is a fake wake. Roles not in the game never appear in the script. Fake wakes apply only to roles that were dealt and have died.

## 4. Game flow

The server holds one state machine: Lobby, Setup, Dealing, Night, Morning, Day (speaking round), Accusation vote, Defense, Elimination vote, Last move, Win check, End. God advances every step; players never block progress.

**Lobby and setup**

1. God creates a game. The public screen shows a QR code and the LAN address. Players open it on their phones, type a name, pick a bundled avatar or take a photo, and appear in the lobby. The photo uses a file picker that opens the phone camera or gallery (the browser camera API needs HTTPS, so it is not used). The phone shrinks the image and uploads it to the server. God can replace or remove any avatar. A returning phone reclaims its player by token.
2. Before dealing, the group sets: player count, mafia count, the role list (any special role can be left out, and a simple preset uses only Simple citizens and Simple mafia), role distribution mode (automatic or manual), long turn, challenge and defense durations, and the default vote visibility. The app gives general advice (about one third mafia, unique roles only once, mafia always fewer than citizens) and the players decide.
3. God sets seating: each player picks a seat number clockwise, or God drags names into order. Turn order follows seating and skips eliminated players.

**Role distribution**

- Automatic: the server deals roles at random. Each player gets their role on their phone. God sees every role and player on one screen.
- Manual: roles are dealt physically. Each player or God enters the player’s role on that player’s own phone or on the God screen. The game starts only when the entered roles match the configured role list. God can correct any entry.
- A player shows their role by pressing and holding a card on their phone. It hides on release and after a few seconds, so nobody reads it over a shoulder.

**Night (God-only screen)**

God’s console shows a script generated from the living roles and the current secrecy state. Each step has a prompt in Persian and a confirm button.

1. “Wake the mafia.” God confirms they are awake.
2. “Mafia, choose tonight’s target.” God confirms agreement and enters the target.
3. Remaining role steps in night order. God enters each role’s choice.
4. For a role that is dead but whose death is not yet public (no Die-hard inquiry covers it), the script still shows the step as a fake wake with a note, so no player can tell the role is gone. After an inquiry makes the death public, the step is skipped.
5. God confirms the end of night. The engine resolves it (section 5) and shows God a private result.

The first night mafia also meet and recognise each other. Players’ phones stay dark and silent all night.

**Morning**

God reads the result from the console, enters any elimination, and publishes to the public screen only when he decides: first the end of night, then who died by name (never by role), then any inquiry list. Until God publishes, the public screen stays on its night or dawn scene. If the Die-hard requested an inquiry, God announces here the roles of all eliminated players as a list, without saying who held which role, and the public screen shows that list.

**Day control (God and player phones)**

- God picks the start seat and presses Start. A countdown begins on the server and shows on the speaker’s phone, the God screen and the public screen at the same time.
- Challenge: the speaker names the target aloud and God taps the timer icon on that player’s tile. The challenge countdown starts at once on the God, public and challenged player’s screens, and players do nothing on their phones. A running long-turn timer pauses and resumes when the challenge ends. After it ends, that player’s challenge icon is disabled for the rest of the round.
- God moves to the next speaker, can pause or extend any timer, and starts the votes.
- Votes: God enters the result (counts or names) and the visibility mode for that vote. Open votes can also be shown on the public screen. Closed votes show only the outcome.
- On elimination God marks the player on the God screen. This never appears on the public screen as a role.
- After each elimination the engine draws a last-move card for the player and shows it on their phone and on God’s screen.
- The engine checks the win condition after each elimination and each night.

## 5. Night resolution and God override

God enters each role’s choice. The engine resolves the night and proposes the outcome. God sees every step of the reasoning and can override any result. The engine is a pure function of the night’s inputs and the game state, so it can be unit-tested and replayed from the event log.

**Resolution order (default)**

1. Sleepwalker sacrifice: if used, mafia actions are void tonight. The Sleepwalker is eliminated next day. Other citizen roles still act.
2. Joker mark: flips the Detective’s result for the marked player tonight.
3. Detective inquiry: returns citizen or mafia. The Godfather always reads citizen. Then the Joker flip applies.
4. Seller purchase: removes the chosen player’s ability for the rest of the game.
5. Saves: Doctor protects one player from the mafia shot. Dr. Lecter protects one mafia member from the Professional’s shot. Each self-save is once.
6. Professional shot: a citizen target survives and the Professional dies, even if the Doctor saved that citizen. A mafia target dies unless Dr. Lecter saved them, with two Bodyguard rules: his first direct hit is survived and breaks his shield, and a shot aimed at the Godfather hits a living Bodyguard instead and kills him, while the Godfather survives.
7. Mafia shot, or Final Shot if the card is active. The mafia can only target non-mafia players, since they cannot shoot their own. The Die-hard survives the first shot aimed at him and is not told. Otherwise the target dies unless the Doctor saved them.
8. Psychiatrist silence is stored for the coming day.
9. Deaths are applied, the morning announcement is built, and a Die-hard inquiry answer is prepared for God.

**Rules for the engine**

- A removed ability (Seller, Dizziness, silence) is checked at the step where the ability would act.
- Every outcome carries a short reason text for God, such as “Doctor saved the target” or “Professional shot a citizen and dies”.
- God can edit any input or outcome before confirming the morning. The edit is logged.
- Every input and every override is an event in the log. Undo removes the last event and recomputes state.
- Edge cases the sources do not settle are in section 10. Engine defaults are configurable per game.

## 6. Views and features

Three views from one web app, served by the same server. Every view receives only the data it is allowed to see.

**Player view (phone)**

- Join with a name and an avatar or photo. Reconnects automatically and reclaims the same player.
- Role card: press and hold to reveal, auto-hide after a few seconds. In manual distribution, the player enters their own role here.
- Role reference page: their role’s ability, limits and an example of play, plus the general rules glossary, all in Persian.
- Living and eliminated players list with seat order. No roles.
- Own turn and own challenge: a large countdown synced with the server. Players do not use their phones to give or accept a challenge.
- Last-move card display for an eliminated player.
- Night: the screen stays dark and silent.

**God view (phone, optionally a second device such as the laptop)**

- One screen with all players, seats, roles, sides, alive status and used abilities.
- Setup: roles, counts, timers, vote defaults, distribution mode, seating editor.
- Night script with confirm buttons and fake-wake steps, then the private resolution result.
- Day controls: start seat, start, pause and extend timer, next speaker, challenge confirm, vote entry with visibility mode, elimination entry.
- Event log with undo, and override on any outcome.
- Several God sessions can be open at once and stay in sync.

**Public display (laptop or TV)**

- Lobby: QR code, address, players joined.
- Day: current speaker with a large synced timer, who was challenged, the speaking queue, alive and eliminated names. Never roles.
- Votes: tallies and names for open votes only.
- Night and morning: dark night screen, then, only when God publishes it, the morning announcement of who died.
- Nothing secret is ever sent to this view, including role names of eliminated players unless a Die-hard inquiry has made them public.

**Turn tracking**

Seating order drives turn order. Each round tracks who has spoken and who has been challenged, so God’s screen can mark who has spoken and disable used challenge icons.

## 6A. God console: fast input and rule advisor

Goal: God watches the players, not the phone. Every input is one or two taps, the app derives everything else, and it warns God before a slip changes the game.

**Principles**

1. **God-gated publishing.** The public screen shows only what God publishes. The morning result is prepared privately on God’s screen. God publishes it item by item: end of night, deaths by name, inquiry list. God-started timers show automatically. Vote tallies show only when God posts them.
2. **Pre-filled.** The engine knows who holds each role, who is alive, seats, uses left, shields and marks. God never types and never has to identify anyone.
3. **Tap, never type.** Players appear as large tiles in seat order. No keyboard during a game.
4. **One step per screen, one-handed.** Primary button (Next) at the bottom. Secondary actions (pause, extend, skip) are smaller.
5. **No confirmation dialogs.** Actions apply at once and show an undo toast for a few seconds. The event log gives full undo.
6. **Quiet night screen.** Near-black, low brightness, no flashes or sounds, so it does not light the room or tip off players.
7. **Status ribbon.** Phase, step n of m, living count per side (God only), active timer.
8. **Advice never blocks.** The advisor informs and God stays the final authority.

**Night step anatomy**

Persian narrator line, then who wakes (name, seat, role art), then tiles of valid targets, a “no action” tile, and Next. Unavailable tiles are greyed with a reason chip, for example “self-save already used”. A role that is dead but not publicly dead shows the same screen marked “fake wake” (visible only to God) with a suggested pause and a thin progress bar. The mafia step is one choice: God taps the final target. Only non-mafia players are offered, since the mafia cannot shoot their own. A “fast mode” setting makes a tap advance after a short delay with undo. Default: tap, then Next.

**Rule advisor**

The engine tracks hidden state (shields, uses, marks, silences, removed abilities). When God selects a tile, a chip appears at once under it. Info is neutral, caution is amber, blocked is greyed with its reason.

| Situation | What God sees |
| --- | --- |
| Mafia targets the Die-hard, shield intact | “He survives this shot and is not told. The shield breaks now and the next shot kills him.” |
| Mafia targets the Die-hard, shield already broken | “No shield left: he dies unless the Doctor saved him.” |
| Professional targets the Godfather while a Bodyguard lives | “The Bodyguard takes the shot and dies. The Godfather survives.” |
| Professional targets the Bodyguard directly, first time | “First direct shot: he survives and his shield breaks.” |
| Professional targets a citizen | “The Professional dies, even if the Doctor saved that citizen.” |
| Professional targets a mafia member Dr. Lecter saved | “Dr. Lecter saved this player tonight. The shot has no effect.” |
| Doctor picks himself after using the self-save | Tile disabled: “self-save already used” |
| Joker has used both marks, or tries the same side twice | Tile disabled with the reason |
| Detective checks the Godfather | “Answer to give: citizen” |
| Detective checks a player the Joker marked | “Answer to give:” the flipped result, spelled out |
| Die-hard inquiry | Tile shows “Inquiry (1 of 2 left)” |
| Sleepwalker sacrifices tonight | “Mafia cannot act. Their steps are fake wakes.” |
| Day: a silenced player’s turn | “Silenced today: skip or let him listen” |
| Day: accused player in a vote | Shown as not eligible to vote |
| Day: any vote | Live threshold, for example “5 of 9 needed” |
| Day: tie | “Tie: run the death lottery” |
| Day: two or more in defense | “Mayor power available” if the Mayor is alive and unused |
| After any elimination or night | Win-condition banner when a side has won |

**Day inputs**

- **Speaking:** God picks the start seat once. Next starts the next speaker’s timer in one tap and previews the following name. Pause and extend are secondary.
- **Challenge:** the speaker names the target aloud. God taps the timer icon on that player’s tile and the countdown starts at once on the God, public and challenged player’s screens. A running long-turn timer pauses and resumes afterwards. Used icons are disabled until the next round. The advisor cautions if the target has already spoken, but never blocks. Players need no phone input.&#32;
- **Votes:** the sheet lists the accused and the threshold. Default for every vote: a simple counter per accused, where God enters the number of raised hands. Tapping the names of raised hands is an optional setting for open votes: it gives a live tally and a full record for the recap. Closed votes always use counters. The app excludes accused players from voting.
- **Outcome:** the app computes it (to defense, eliminated, or tie) and offers it as a single Apply tap.
- **Elimination:** tap the player’s name. It applies with an undo toast, the last-move card is drawn automatically, and the win check runs.

**Optional audio aid (later milestone):** narrator lines read to God through earphones, so he rarely needs to look at the screen. Uses the browser’s speech voice if a Persian voice exists on the device, otherwise recorded clips the owner provides.

## 7. Architecture

One authoritative server on the owner’s laptop serves a single web app over plain HTTP on the local network. Every screen is a view of server state, filtered per audience.

*Diagram: One authoritative server; every screen is a filtered view (architecture · 3 clients, 1 server)*

Player, God and public clients all talk to the same server; only the gateway decides what each one sees.

**Suggested stack** (the implementer may substitute): Node.js with TypeScript, a small HTTP server with WebSocket support, a Vite-built single-page client, and a shared package holding the rules engine and role data so server and tests use the same code. State is an append-only event log with periodic snapshots written to disk (JSON files or SQLite), so a server restart resumes the game.

**Network**

- The server binds to all interfaces and prints its LAN address and a QR code at start. The public view shows the same QR.
- Plain HTTP only. The owner cannot configure the router, so there is no HTTPS, no domain, no installed certificates. Features that need a secure context are not used: no service worker, no PWA install, no Web Push, no Screen Wake Lock API.
- If the router isolates Wi-Fi clients, devices cannot reach the laptop. Test this first. Fallback: the laptop or a phone shares a hotspot and everyone joins it.

**Security model**

- The server decides what each client may see. Never send other players’ roles to a player’s browser. A client’s token fixes its audience: player, God or public.
- God access: a short PIN shown on the laptop, entered once on the God device.
- This is a trusted LAN game, not a hardened service. No accounts or passwords.

**Time**

- The server owns every timer and sends an end timestamp plus its own clock. Clients compute the remaining time locally and correct for clock offset. A late or reconnecting client therefore shows the right time.

**Screen lock and sleep (core requirement)**

Phones will lock. The game must never stall because of it.

- Keep-awake: on the first tap (“join”) the client starts a tiny looping hidden video, the technique used by the NoSleep.js library. It needs no secure context. It is restarted when the tab becomes visible again. It cannot stop a user from locking the phone manually.
- Players’ phones never block progress. Only God confirms steps.
- On reconnect or when the tab becomes visible, the client asks for a full state snapshot with a version number and redraws. It does not replay missed events.
- God’s commands carry unique ids. If the connection drops, the client queues them and resends. The server ignores duplicates.
- If God’s phone locks, the game waits at the same step. Reopening resumes it. A second God session on the laptop is the backup.
- Vibration and sound cues on the player’s turn are best-effort only, since a locked page may not run them. Nothing depends on them.

**Hosting**

The owner starts the server with one command. A short README tells how to find the laptop address and allow the port through the laptop firewall.

## 8. Immersion and fun features

The owner asked for all of these. Build order is in section 11.

- **Role art:** every role has a card image, used on the player’s role card, the reference page and the end recap. Images are supplied by the owner as data files (section 9).
- **Night and morning on the public screen:** the screen dims at night with a quiet ambient loop. The morning reveal of who died, by name only, plays when God triggers it.
- **Sound:** short cues for night fall, morning, timer end, a vote opening and elimination. God can mute or adjust volume. Sounds play from the public display, not from phones.
- **Narrator lines for God:** dramatic Persian text for the night prompts, the morning announcement and the elimination announcement, shown on God’s console to read aloud. A few variants per event so games do not repeat.
- **Timer feel:** a large ring on the speaker’s phone and the public screen that changes colour in the last seconds, and a vibration at the end where the phone allows it.
- **Last-move cards:** a card flip on the eliminated player’s phone, with the effect text.
- **End-of-game recap:** every role revealed, then a timeline of nights and days: who was shot, saved, investigated, voted out, with the Joker and Seller moves shown. Built from the event log.
- **Session history:** a list of past games with winners, rosters and roles, kept on the laptop.
- **Public roster:** player photos or avatars chosen at join time, shown on the public screen with alive or eliminated state.

## 9. Data, content and language

**Language.** The whole product is Persian. All user-facing strings live in one Persian file (`fa.json` or equivalent), keyed by id, with no English fallback shown to users. Layout is RTL. Use a bundled Persian font such as Vazirmatn, shipped with the app because the LAN may have no internet. Timers and counts may use Persian digits.

**Role definitions** are data files, not code. Each record:

```json
{
  "id": "doctor",
  "side": "citizen",
  "season": 1,
  "optional": false,
  "nightOrder": 7,
  "abilities": [{ "id": "save", "uses": null, "selfUses": 1 }],
  "name_fa": "...",
  "prompt_fa": "...",
  "reference_fa": "...",
  "art": "roles/doctor.webp"
}
```

**Core entities**

- Game: id, settings (counts, role list, timers, vote defaults, distribution mode), seating, status.
- Player: id, name, avatar, seat, token, connection state, role id, alive, ability usage counters, flags (silenced, ability removed).
- Event: monotonically increasing id, time, type, payload, actor. Game state is a fold over events. Undo removes the last event.
- NightRecord: inputs per role, resolution steps with reasons, final deaths.
- Vote: type, visibility mode, entries, outcome.
- Card deck: the last-move cards in play.

**Assets.** Role art, avatars and sounds are static files in an `assets/` folder that the owner fills in. The app reads a manifest that maps a role id to an image, so images can be added or replaced without code changes. A missing image falls back to a plain styled card.

**Content for the reference page and narrator lines** is Persian text kept in data files so the owner can edit it without touching code.

## 10. Defaults assumed and open decisions

Public sources do not document the exact wake order, and some role details differ between sources. The implementer uses these defaults and exposes each as a setting. The owner confirms or changes them.

| Topic | Default | Why open |
| --- | --- | --- |
| Night order | Section 3 list | Sources do not give the show’s wake order |
| First night | Mafia meet and the shot is allowed | Show’s intro-night rules are unclear. A “no shot on night 1” switch is provided |
| Challenged player’s own turn | A challenge is separate from the long turn and can come before or after it. One challenge per player per round | Owner decided: God starts it from his screen and the icon is disabled after use |
| Accusation threshold | At least half of living players | Persian Wikipedia says half. Other rule sets use half plus one |
| Doctor saving a mafia target of the Professional | No. Only Dr. Lecter does | Some sources let the Doctor save anyone |
| Doctor saving the same player two nights in a row | Allowed | Not stated |
| Joker and Godfather | Joker has no effect on the Godfather, who always reads citizen | Sources disagree |
| Die-hard when shot | Survives and is not told | One source says he is not told, others silent |
| Mayor | Cancels the elimination vote or eliminates one defendant, once | Another rule set calls it a veto with a return |
| Silenced player | Skips their long turn and cannot speak in defense | Not stated |
| Dizziness card | Seasons 1 to 3 version: one vote not counted | Season 4 version disables an ability for 24 hours. A setting switches |
| Seller timing | Acts before the Doctor in night order | Not stated |
| God access | PIN shown on the laptop | Owner has not specified |
| Player count | 6 to 20 supported, 12 is the reference game | Show uses 12 |
| Special roles | Every special role is optional and a game of only simple roles is valid | Owner wants this freedom |

## 11. Milestones and acceptance tests

Build in this order. Each milestone ends with a demo on real phones.

1. **Network spike.** Server on the laptop, three phones and one laptop browser connect over plain HTTP and exchange messages. Test: a phone locked for 60 seconds reconnects and shows current state. If devices cannot reach the laptop, switch to the hotspot fallback.
2. **Lobby, seating, setup, dealing.** Join by QR, name entry, setup screen with advice, automatic and manual role distribution, press-and-hold role card. Test: a player never receives another player’s role in any message, checked by inspecting WebSocket traffic.
3. **Day loop.** Seating-based turn order, synced timers on speaker, God and public screens, challenge picker, defense, votes with visibility modes, eliminations, last-move cards. Test: three screens show the same countdown within about half a second.
4. **Night loop.** God script with fake wakes, role inputs, resolution engine with reasons, override and undo, morning announcement, Die-hard inquiry. Test: unit tests for every rule in section 5 and for each default in section 10.
5. **Roles content.** Persian role cards, reference pages, narrator lines, all special roles selectable. Test: every role has name, prompt, reference text and art, with a visible fallback when art is missing.
6. **Polish and fun.** Animations, sounds, recap timeline, history, avatars. Test: full 12-player game played end to end by the group.

**Cross-cutting acceptance checks**

- A game survives a server restart and every client reconnect without losing state.
- Closing and reopening any phone returns it to the right screen.
- No English text appears in any user-facing screen.
- The public screen never shows a role, except roles made public by a Die-hard inquiry. Nothing reaches it that God has not published. A game with only Simple citizens and Simple mafia runs from lobby to win screen.
