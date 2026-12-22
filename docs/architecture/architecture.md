# Mafia Nights: architecture

**Status:** Approved 2026-12-17

Written in the architecture session (2026-12-17). Inputs: `Mafia Nights companion app implementation spec.md`
("the spec", section 7 is the starting point), `docs/design/ux-spec.md` (UX#), `docs/design/rules.md` (R#),
`docs/plan/master-plan.md`, and the gate in `scripts/verify.sh` with `scripts/checks/`. Decisions are
`### A<n> — title`, each with the rejected alternative. Where this document and the spec differ, this document
wins on technical matters; `rules.md` and `ux-spec.md` win on rules and behaviour.

Guiding constraint from the product manager: **balance features against complexity.** This is a friends' game
on one laptop. A finished or abandoned game is never replayed; only the game in progress must survive a server
restart, and finished games leave a summary for the recap and history.

## Components

```
 ┌───────────────── laptop ─────────────────┐
 │  Node server (one process)               │        Wi-Fi LAN, plain HTTP
 │   ├ HTTP: static dist/, assets/, upload  │◄────── player phones  (/)        audience: player
 │   ├ WebSocket gateway  (only send path)  │◄────── God phone(s)   (/god)     audience: god
 │   ├ engine (pure)  ├ views (projection)  │◄────── public screen  (/screen)  audience: public
 │   ├ timers  ├ store (data/)  ├ sessions  │        (laptop browser, full screen, optionally on a TV)
 │   └ terminal: address, God QR + PIN      │
 └──────────────────────────────────────────┘
```

- **Engine** (`src/engine/`): pure TypeScript rules. No I/O, no clock, no randomness of its own.
- **Views** (`src/views/`): one projection function per audience. It builds what that audience may see from
  the full game state.
- **Protocol** (`src/protocol/`): message types and inbound validation, shared by the server and clients.
- **Server** (`src/server/`): HTTP and static files, the WebSocket gateway, sessions and God pairing, timers,
  persistence, profiles and avatars, the QR code, and keeping the laptop awake.
- **Client** (`src/client/`): one Vite build with three entries (player, god, public), a shared shell, and
  three themes.
- **Content** (`content/`): Persian role texts, card texts, narrator lines and glossary. UI strings live in
  `src/client/fa.json`.
- **Assets** (`assets/`): emblem SVGs, avatars, fonts, the art manifest, and the keep-awake video.

## Data flow

1. A God device sends `command{id, type, payload, at}` over WebSocket.
2. The gateway checks the session's audience: only God sends game commands. It drops a duplicate `id` (it
   answers with the stored ack), then calls `decide(state, command, env)`. `env` carries the server's `now`
   and random values.
3. `decide` returns events or a refusal. The store appends the events and writes the game file. Then
   `state = evolve(state, event)` runs for each event.
4. For every connected client, the gateway computes `viewFor(state, audience)` and compares it with the last
   view sent to that client. It sends a full `view` frame only if something changed (A3).
5. Clients render the view. The God client also runs the engine's pure selectors (night script, resolution
   preview, advisor chips) on its full state, so a tile tap shows its chip instantly. The server stays the
   authority.
6. Timers: when a timer runs out, the server's timer service issues an internal command, which goes through
   the same path (A5).

## Module layout and owned boundaries

One npm package. Boundaries are folders, enforced by ESLint `no-restricted-imports` (A8).

| Path | Owns | May import | Tier |
|---|---|---|---|
| `src/engine/` | state types, events, commands, role and card mechanics, `decide`, `evolve`, `fold`, selectors (`nightScript`, `resolveNight`, `advise`, `winCheck`, `speakingOrder`, `thresholds`, `validateSetup`, `recap`) | nothing outside itself | core |
| `src/views/` | `viewFor` and the view types `PlayerView`, `PublicView`, `GodView` | engine | core |
| `src/protocol/` | client↔server message types, zod schemas for inbound messages | engine and views (types only) | core |
| `src/server/gateway/` | WebSocket handling, audience binding, command intake, idempotency, view fan-out | engine, views, protocol, store, sessions | core |
| `src/server/sessions/` | tokens, God pairing and approval, profile claims | protocol | core |
| `src/server/store/` | game file, undo, history, profiles file, avatar files | engine | core |
| `src/server/timers/` | arming the timeout for the running timer, re-arming after a restart | engine | core |
| `src/server/` (rest) | `main.ts`, HTTP and static files, upload, LAN address, QR, `caffeinate`, terminal keys | all of the above | standard |
| `src/client/shared/` | connection and reconnect, clock offset, view store, `t()` over `fa.json`, Persian digits, keep-awake, shared components (tiles, timer ring, card) | protocol, views (types), engine (God only, see A7) | standard |
| `src/client/god/` | God console (one layout, theme tokens) | shared, engine | standard |
| `src/client/player/`, `src/client/public/` | view shells; per-theme layouts under `src/client/themes/<a\|b\|c>/{player,public}/` | shared | standard |
| `src/client/themes/<a\|b\|c>/tokens.css` | design tokens (ux-spec "Design tokens") | — | standard |
| `src/client/fa.json` | every UI string (`stringFileName`) | — | content |
| `content/*.json` | Persian data in `_fa` keys: `roles.json`, `cards.json`, `narration.json`, `glossary.json` | — | content |
| `assets/` | `emblems/*.svg`, `avatars/*.svg`, `fonts/*.woff2` (copied from the mockups, with licences), `manifest.json`, `keepawake.mp4` | — | standard |
| `tests/engine/`, `tests/views/`, `tests/protocol/`, `tests/e2e/`, `tests/fixtures/`, `tests/shots/` | tests and the screenshot runner | anything | as the code tested |
| `data/` | runtime files, git-ignored | — | — |

**Building in parallel:** engine first (it has no dependencies). Views, protocol and the gateway can then be
built in parallel with the client shell, against the view types. Each theme's layouts are separate folders and
can be built in parallel once the shell exists. Content can be written alongside any of them, since it only
depends on ids from the engine.

## Data and event schema

### Ids
`PlayerId`: a server-made short string. `ProfileId`: same. `RoleId`: `simpleCitizen | doctor | detective |
professional | dieHard | mayor | psychiatrist | seller | sleepwalker | godfather | drLecter | joker |
simpleMafia | bodyguard`. `CardId`: `greenPath | redCarpet | beautifulMind | insomnia | dizziness |
finalShot`. `ThemeId`: `a | b | c`.

### Role mechanics (engine, `src/engine/roles.ts`, typed data)
```ts
{ id, side: 'citizen'|'mafia', season, nightStep: number|null,      // default order, rules.md "Role data points"
  action: { kind: 'save'|'saveMafia'|'ask'|'shoot'|'inquiry'|'silence'|'buy'|'sacrifice'|'mark'|'mayor'|null,
            uses: number|null, selfUses: number|null|'markMafia', targets: 'living'|'livingOthers'|'livingMafia'|'defendant' },
  passives: ('readsCitizen'|'mafiaShotShield'|'redirectFromGodfather'|'professionalShield'|'finalSay')[],
  fixedOrder: number }                                                // inquiry and setup list order (R28)
```
The resolver switches on `action.kind` and `passives`, never on role ids. Persian text sits in
`content/roles.json` under the same id (`name_fa`, `prompt_fa`, `reference_fa`, `example_fa`). Art comes
from `assets/manifest.json` (`roleId → file`), and a missing entry falls back to the emblem (A2).

### Game state (engine, sketch)
```ts
Game { id, theme, settings, phase, players: Player[], seats: PlayerId[], deck: CardId[], drawn: CardId[],
       publicRoles: Record<PlayerId, RoleId>, inquiryLists: RoleId[][], night?: NightRecord, day?: DayRecord,
       timer?: Timer, published: Published, winHint?: Side, ended?: { winner: Side } }
Player { id, profileId, name, avatar, hasPhone, seat, role?: RoleId, alive, uses: Record<string, number>,
         shieldBroken: boolean, bought: boolean, silencedDay?: number, dizzyUntil?: { night, day } }
Settings { playerCount, roleList: RoleId[], dealing: 'auto'|'manual', nightOrder: RoleId[], firstNight: 'intro'|'full'|'introDay',
           cards: CardId[], timersSec: { long, challenge, defense }, accusationVisibility: 'open'|'closed', fastMode }
NightRecord { n, steps: ScriptStep[], cursor, inputs: Record<StepKey, Choice>, overrides: Record<LineKey, Outcome>,
              fakeWakePausesMs: number[] }   // pauses drawn in NightStarted (R29)
Published { morning: ('end'|'dead'|'silenced'|'bought'|'inquiry')[], tally?, outcome?, card?, lottery? }
Timer { kind: 'long'|'challenge'|'defense', playerId, durationMs, endsAt?: number, pausedRemainingMs?: number,
        resumes?: Timer }   // the paused long turn during a challenge (R26)
```

### Events
Every event is `{ seq, at, type, payload, commandId, actor }`. `at` is the server time in ms. `actor` is
`god:<sessionId>` or `system`. **An event records what was decided, results included** (A1): the deal, the
shuffled deck and lottery, the night's effects as God confirmed them, and vote outcomes. `evolve` only
applies them.

| Phase | Events |
|---|---|
| Lobby, setup | `GameCreated{theme}`, `ThemeChanged`, `PlayerAdded{playerId, profile, hasPhone}`, `PlayerRemoved`, `ClaimReleased`, `AvatarChanged`, `SettingsChanged{patch}`, `SetupConfirmed{settings, warnings}`, `SeatsSet{order}` |
| Dealing | `RolesDealt{assignments}` (automatic, random), `RoleRegistered{playerId, roleId \| null}` (manual, R31), `DeckShuffled{order}` |
| Night | `NightStarted{n, script, fakeWakePausesMs}`, `NightInputSet{step, choice}`, `NightStepAdvanced`, `OutcomeOverridden{line, outcome}`, `NightConfirmed{effects, lines}` where `effects` = deaths, shield breaks, spent uses, silence, purchase, dizziness, inquiry list |
| Morning | `MorningItemPublished{item}` |
| Day | `DayStarted{startSeat}`, `SpeakerStarted{playerId}`, `ChallengeStarted{playerId}`, `TimerPaused`, `TimerResumed`, `TimerExtended{ms}`, `TimerElapsed` (system), `VoteOpened{kind, visibility, accused}`, `VoteCountsSet{counts \| hands}`, `VoteApplied{outcome}`, `TallyPosted`, `MayorCalled{choice, effective}`, `LotteryShuffled{redIndex}`, `LotteryPicked{playerId, card}`, `Eliminated{playerId, cause}`, `CardDrawn{playerId, card}`, `CardChoiceSet{choice}`, `CardPublished`, `NightCalled` |
| End | `GameEnded{winner}`, `RecapRevealed{}` |

The win hint is a selector (`winCheck`), not an event. God's "End game" tap writes `GameEnded` (R1, R3).
Reasons and advisor chips are `{ key, params }`, and `fa.json` turns them into Persian. No Persian appears in
code (`strings-static`).

## Protocol

One WebSocket per tab at `/ws`, JSON frames (A4).

**Client → server**
- `hello{ token?, pairCode?, clientId }` is the first frame. The token decides the audience; a client never
  names its own audience. No token on `/screen` means public. On `/` without a token, the phone gets a
  join-only view (the profile list).
- `join{ profileId | newProfile{name, avatarId} }`. The phone gets back a player token for this game and
  stores it in `localStorage`. With no game running, the phone waits in the join view.
- `command{ id, type, payload, at }`, God only. `id` is a UUID made on the client. `at` names the step the tap
  was made on (phase, night step or speaker, vote id). If the game has moved past that step, the server
  refuses quietly with `stale` and the client redraws. That stops two God devices both pressing Next.
- `pairRequest` / `pairDecision{ requestId, allow }`: a new God device asks; a paired one approves (UX7).
- `ping{ t0 }` for clock sync.

**Server → client**
- `view{ v, view, serverNow }` is always a full view for that client's audience. `v` counts that client's own
  views, so it reveals nothing about how many events happened (A3).
- `ack{ id, ok | refused{ key } }`. Acks are stored per `commandId`, so a resend gets the same answer.
- `pong{ t0, serverNow }`.

**Reconnect and idempotency.**
- Clients reconnect on close, on `visibilitychange` to visible, and on `online`. Backoff runs 0.5, 1, 2 then
  3 s and repeats.
- After `hello`, the server sends the current full view. Missed frames are never replayed (spec 7).
- The God client keeps unacknowledged commands in memory and resends them in order after reconnecting. The
  server ignores ids it has already applied. Each event stores its `commandId`, so idempotency also holds
  after a server restart.
- If the God page itself reloads, its unsent taps are lost. God sees the true state and taps again.
- The server pings every 10 s and drops sockets that don't answer.

**HTTP.**
- `GET /`, `/god`, `/screen`, `/assets/*`, `/avatars/*`.
- `POST /api/avatar` (player or God token): one JPEG or WebP the phone has resized to at most 512 px. The
  server checks the magic bytes and a 300 KB cap.
- Nothing else. There is no REST API for game state.

## Audience filtering

This is where the worst possible bug would be, so there is one rule: **the gateway's only way to send game
data is `viewFor(state, audience)`**. No code path sends events or raw state to a player or the public
screen (A3).

- `viewFor(state, {kind:'god'})` returns the full `Game` plus the pairing requests.
- `viewFor(state, {kind:'player', playerId})` builds a `PlayerView` field by field, from an allow-list:
  - own id, name, seat and alive status, plus the own role once dealt or registered (R31);
  - the roster: name, avatar, seat, alive status, and the public role only where `publicRoles` or
    `ended` allows (R20, R28, R34);
  - phase: shown as just `night` during the night, nothing more;
  - speaker id;
  - the own timer only (players see who is speaking, not the other timers);
  - the own last-move card and the text for what to do;
  - published morning items;
  - recap and all roles only after `GameEnded`.
  - Never: other players' roles, sides or teammates, uses, shields, marks, dizziness, night inputs or vote
    details beyond what is published.
- `viewFor(state, {kind:'public'})` returns a `PublicView` from public play state only:
  - lobby QR and address;
  - phase, roster, speaker, queue, challenged player and timer;
  - only what sits in `state.published`: morning items, posted tallies, vote outcomes, the published card and
    the lottery;
  - public roles, and the end-of-game reveal.
- **The types back this up:** `PlayerView` and `PublicView` hold roles only in `publicRole?` and `ownRole?`,
  so a leak would need a typed field added on purpose.
- **Send only on change:** clients get a frame only when their projected view changes. During the night a
  player's view does not change, so a phone gets nothing while God works the script, and frame timing gives
  nothing away.

## Timers

- The server owns every timer. It is stored in state as `endsAt` (server ms) or `pausedRemainingMs`. Start,
  pause, resume and extend are events stamped with `env.now`.
- Each `view` frame carries `serverNow`. Clients take the median offset of 5 ping/pong samples (lowest
  round-trip times) after each connect, then one sample every 30 s. They draw the remaining time locally with
  `requestAnimationFrame`. A late joiner computes the same remaining time.
- The timer service arms one `setTimeout` for the running timer. When it fires, it issues the internal
  command `timerElapsed`, which ends a challenge and resumes the paused long turn (R26). After a restart it
  re-arms from state. A timer that ran out while the server was down ends at once.
- The last 10 s colour change and the phone vibration (best effort) are client-side only.

## Persistence and undo

- **Current game:** `data/games/<gameId>.json` holds `{ events }`. It is rewritten after every command
  (write to a temp file, then rename, so a crash leaves the old or the new file). At startup the server loads
  an unfinished game and runs `fold(events)`.
- **No snapshots, no event versioning.** Folding about 1,000 events at startup and on undo is cheap
  (estimate, unverified). Don't change event shapes while a game is in progress. A restart with an
  incompatible file refuses to load it and says so in the terminal; the game is then lost, which the product
  manager accepts.
- **Undo** (UX5): removes the last God event and any `system` events after it, re-folds, and saves. The
  press-and-hold for published results is a client concern. Undoing a `DeckShuffled`, a deal or a lottery
  draws again on the redo.
- **End of game:** `GameEnded` writes `data/history/<date>-<gameId>.json` with `{ date, theme, winner,
  players: [{name, avatar, role}], recap }`, where `recap` is the timeline computed once by the engine's
  `recap(events)`. The history list (spec 8) reads these files. The event file is kept but never replayed.
- **Profiles:** `data/profiles.json` and `data/avatars/<profileId>.jpg|webp`. The last-used theme is in
  `data/prefs.json` (UX13).
- **Sessions:** God sessions and player tokens are saved in `data/sessions.json`, so phones and the God
  device keep their identity across a restart. The pairing code and PIN are new for each game (UX7).

## Client

- **React 19 + Vite + TypeScript** (A7). One Vite build with three HTML entries: `index.html` (player),
  `god.html`, `screen.html`. The server maps `/god` and `/screen` to them.
- **State:** one small store per tab holds the last `view`, read through `useSyncExternalStore`. No state
  library.
- **RTL:**
  - `<html lang="fa" dir="rtl">` and CSS logical properties only.
  - Player names render inside `<bdi>` with `unicode-bidi: isolate`.
  - The LAN address sits in its own `dir="ltr"` box marked `data-latin="address"` (UX9).
- **Digits:** our own `toFaDigits()` in `shared/format.ts`, not `Intl` (A7).
- **Themes:**
  - Each theme's tokens are CSS custom properties set on `<html data-theme>`.
  - Public and player layouts are per-theme components chosen by `view.theme`.
  - The God console is one layout that reads the tokens. It switches to the `night-bg`/`night-ink` tokens
    whenever `phase` is night.
- **Motion:** CSS transitions and the Web Animations API, within the ux-spec budget. `prefers-reduced-motion`
  swaps movements for plain fades. No animation library.
- **Fonts:** Vazirmatn, Lalezar, Aref Ruqaa and Markazi Text as local `woff2` files with `@font-face`.
- **Offline:** nothing is loaded from outside the laptop. The QR code is made on the server (npm `qrcode`) as
  SVG for the public view and as text for the terminal.
- **Keep-awake (phones):** on the first tap, a muted, inline, looping tiny video from `assets/` (the
  NoSleep.js technique, reimplemented, without the library). It restarts on `visibilitychange`.
- **Laptop awake:** the server spawns `caffeinate -dims -w <server pid>` on macOS.
- **Photos:** a file input with `accept="image/*"`. The phone draws the photo onto a canvas at most 512 px
  wide and uploads it as JPEG.
- **Secure-context features are not used:** no service worker, Wake Lock, Web Push or camera API (spec 7).

## Test strategy

| Level | Tool | What | Names |
|---|---|---|---|
| Engine | Vitest | every given/when/then example in `rules.md` as a test: *given* = events built with fixture helpers, *when* = a command, *then* = events, state or selector output | `[R<n>] …` |
| Views | Vitest | `viewFor` on scripted states; for each player and the public audience, the serialized view holds no forbidden role id or secret field | `[SECRECY:player] …`, `[SECRECY:public] …` |
| Protocol | Vitest, real server on a random port, real `ws` clients | scripted full games (automatic and manual dealing, every role, dizziness, purchase, inquiry, Beautiful Mind, end) while recording **every frame** each player and public socket receives; asserts each frame's role ids ⊆ own role ∪ public roles at that moment, and no secret keys (`dizzy`, `shield`, `uses`, `inputs`, `marks`); also reconnect, duplicate commands, `stale` refusal, restart resume | `[SECRECY:player]`, `[SECRECY:public]`, `[A4] …` |
| Browser | Playwright (Chromium, WebKit as a stand-in for iPhone Safari) | flows per step; `npm run shots` | — |
| Devices | the product manager, on real phones | network spike, lock 60 s and return, timer sync within about 0.5 s, keep-awake | a `BLOCKED:` line until done |

**Gate contract** (the checks in `scripts/checks/global/` stay unchanged except where listed):
- `package.json` scripts:
  - `typecheck`: `tsc --noEmit`.
  - `lint`: ESLint flat config with typescript-eslint, including the boundary rules and, in `src/engine/`, a
    ban on `Date`, `Math.random`, `setTimeout` and Node or DOM imports.
  - `test`: Vitest with the JUnit reporter writing `reports/vitest.xml`. It runs the engine, views and
    protocol tests. Browser tests are not part of `npm test`, because of memory on this machine.
  - `e2e`: Playwright with the JUnit reporter writing `reports/e2e.xml`. Step checks call it.
  - `shots`: see below.
  - `build`, `start`.
- `npm run shots`:
  1. Builds once if `dist/` is stale, then starts the server on a free port with `DATA_DIR` set to a
     temporary folder, loaded from fixture event files in `tests/fixtures/games/` with a fixed seed and clock.
  2. Opens each view (`player`, `god`, `public`) at `phone` 390×844 and `tv` 1280×720, plus named states.
  3. Writes `$SHOTS_DIR/<view>-<size>[-<state>].png` and `visible-text.json`, leaving out elements with a
     `data-latin` attribute.
  4. Writes `external-requests.json`: Playwright aborts and records every request to anywhere other than the
     test server.
  5. Uses one browser at a time.
- Persian text only in `src/client/fa.json` and `content/*.json` (`_fa` keys). Fixture names in `tests/` are
  Persian.
- **Gate change for the first UI step:** `strings-rendered.mjs` must also skip `data-latin="name"` (player
  names may be Latin, UX9), and the header comment must say so. Listed under `**Gate changes:**` in that
  step's plan.

## Decisions

### A1 — The event log records decisions, results included; it covers the game in progress only
`decide(state, command, env) → events | refusal`, `evolve(state, event) → state`, `fold(events)`. Random
draws and God-confirmed night effects are stored in the events. Resolution, script, advisor and win check are
pure selectors. Undo = drop the last God event and re-fold. Finished games keep a summary and recap, and are
never replayed.
**Rejected:** a log of inputs only, recomputed on every fold (an engine fix would rewrite deaths already
announced, and overrides become fragile patches). A Redux-style reducer with a snapshot stack (the log stops
being the truth, and the recap needs a second log). Replay tooling and event versioning (no need, as decided
by the product manager).

### A2 — Role mechanics are typed engine data; Persian text is content
`src/engine/roles.ts` holds side, default night step, action kind, uses, targets and passives per role. The
resolver works on kinds and passives. `content/roles.json` holds the `_fa` texts by id, and
`assets/manifest.json` holds the art. Adding a role that reuses existing kinds needs only data; a new behaviour
needs engine code and tests. The spec's `optional` field is gone (R32).
**Rejected:** one JSON record per role mixing rules and text (spec 9). It is untyped, the owner editing text
could break rules, and the gate's `strings-static` rule wants Persian only in content files.

### A3 — Allow-list projections, full views, sent only when changed
`viewFor` builds each audience's view from allowed fields. Every frame is the full view for that client. A
client gets a frame only if its view changed, and its version counts its own views.
**Rejected:** sending full state with secrets deleted (a deny-list; any new field leaks by default). Diffs or
patches (more code, and leaks hide in patch logic). A global version number (it would tell phones how much
happened at night).

### A4 — One WebSocket, the token fixes the audience, commands are id-checked and step-addressed
Covered in "Protocol". Commands carry a client UUID (resends are harmless) and the step they were made on (a
stale tap from a second God device is refused, not applied twice).
**Rejected:** HTTP POST for commands plus WebSocket for views (two paths to secure and keep in order). Socket.IO
(extra protocol and library; its reconnect does not remove the need for full views). Optimistic concurrency on
the global event count (every queued tap after the first would be refused).

### A5 — Server-owned timers, end time plus clock offset
Covered in "Timers".
**Rejected:** the server sending a tick every second (laggy on weak Wi-Fi, wasteful, and wrong after a phone
wakes). Clients running timers from their own start time (drift between devices).

### A6 — One JSON file per game, rewritten atomically; history as summaries
Covered in "Persistence and undo".
**Rejected:** SQLite (a native module to build, schema work, and no query need). Append-only JSONL with
snapshots (more moving parts, for a log of about 1,000 events).

### A7 — React, Vite, plain CSS tokens, no extra client libraries
React 19 with Vite and TypeScript. State through `useSyncExternalStore`. CSS custom properties per theme.
Own Persian-digit formatter. The God client bundles the engine for instant advisor chips.
**Rejected:** Svelte 5 (smaller bundles and built-in transitions, but agents write React more reliably; this is
judgment, not measured). Vanilla DOM (three themes of layouts would get messy). `Intl.NumberFormat('fa-IR')`
for digits (behaviour across phone browsers not verified). A separate God app (two builds for no gain).

### A8 — One npm package; boundaries by folder and lint
Folders and owners as in "Module layout". `no-restricted-imports` enforces the import table, and the engine
purity ban is a lint rule.
**Rejected:** npm workspaces with separate packages (more config and build steps for agents to get wrong, with
the same boundaries).

### A9 — Vitest for engine, views and protocol; Playwright for browser and shots
`npm test` stays light (Vitest only, JUnit to `reports/`). Browser runs are separate and one at a time
(8 GB machine). Secrecy is tested at the frame level over real sockets.
**Rejected:** Jest (slower TypeScript setup, no gain). Browser tests inside `npm test` (memory, and every check
run would launch browsers). Only unit-level secrecy tests (they would miss a leak in the gateway).

### A10 — God pairing by one-time code, later Gods approved by a paired God
At start and for each new game, the terminal prints a QR code for `http://<lan>:<port>/god#pair=<code>`
and a 6-digit PIN (the same secret, for typing). It is valid until one device uses it, which then gets a God
session token. Any later God device sends `pairRequest`, and a paired God approves it. Pressing `g` in the
terminal prints a fresh code when no God device is left (UX7). Player tokens come from `join`, and God can
release a claim. The public screen needs no token.
**Rejected:** a fixed PIN typed on every God login (spec 7); readable by the room if shown on the laptop.

### A11 — Keep devices awake without secure-context APIs
Phones: a hidden, muted, inline, looping video started on the first tap and restarted when the tab becomes
visible. Laptop: `caffeinate` launched by the server.
**Rejected:** the Screen Wake Lock API (needs HTTPS, spec 7). The NoSleep.js package itself (a small dependency
whose embedded media we can't easily inspect; the technique is a few lines).

### A12 — The phone shrinks photos; the server only checks them
The phone resizes the photo on a canvas to at most 512 px JPEG before upload. The server checks the type and
size and stores the file.
**Rejected:** server-side image processing with `sharp` (a native dependency, heavy on this machine, not
needed).

## Unverified facts
Each must be confirmed by a test or on a real device before it is relied on.
1. iPhone Safari and Android Chrome keep a page awake with a muted, inline, looping video, and still allow it
   to start from a tap over plain HTTP. Their behaviour has changed between versions.
2. iPhone Safari closes the WebSocket when the phone locks, and `visibilitychange` fires on unlock (the
   reconnect design assumes the worst case either way).
3. Timer agreement within about 0.5 s across phones on this Wi-Fi with the clock-offset method.
4. Folding about 1,000 events takes milliseconds (estimate).
5. Phone browsers decode a camera photo (HEIC on iPhone) into a canvas from a file input.
6. The npm `qrcode` package renders both SVG and terminal output with no network access.
7. `caffeinate -dims -w <pid>` keeps this Mac and its display awake on battery and on mains power.
8. Playwright WebKit is close enough to iPhone Safari for layout screenshots; real phones remain the reference.
9. The router allows client-to-client traffic (spec 7; hotspot as the fallback). Milestone 1 tests it.
10. Agents produce more reliable React code than Svelte 5 code (judgment behind A7).

## Paths protected from `/tweak`
`/derive-plan` copies these into `scripts/protected-paths`:
`src/engine/`, `src/views/`, `src/protocol/`, `src/server/gateway/`, `src/server/sessions/`, `src/server/store/`,
`src/server/timers/`, `tests/engine/`, `tests/views/`, `tests/protocol/`, `tests/fixtures/`, `eslint.config.js`,
`vitest.config.ts`, `docs/architecture/architecture.md`.
