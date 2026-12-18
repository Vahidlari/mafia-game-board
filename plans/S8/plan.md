# S8 plan — Server wiring, views and secrecy

## Summary
**What you get.** No new screen. `npm start` runs the real game on the server: God's commands go through the
engine. Each phone and the public screen get only their allow-listed view (`src/views/`). The game survives a
restart, and undo works. Profiles, photos and the last theme are kept on the laptop. Phones join with a profile,
and God can release a claim. God can close an unfinished game at any moment (decision 12). Timers fire on the
server. Seven fixture games feed the screenshot runner. The
`secrecy` check is armed, and role leaks are tested frame by frame over real sockets.
**What you do.** Approve decisions 1 to 12 and the two Persian tables. Decision 1 adds one owned path. Read the test
names after the build.
**Risky.** (1) Until S9/S10, the browser pages of `npm start` show only the shell's fallback; `npm run netcheck`
works as before. (2) The protocol game scripts are the largest tests so far (two full games over sockets). (3)
`verify.sh S8` runs the armed `screenshots` check (build plus Chromium): run it alone.
**Decisions needed (my pick in bold).**
1. **Add `content/terminal.json` to S8's owned paths.** S8 must print a terminal message for an unreadable game
   file, but that file is not on S8's list (reported below). The new lines are English, as you decided at S1.
   If you say no: `BLOCKED:` for those messages.
2. **Undo removes the newest *command* (every event with its `commandId`) plus any `TimerElapsed` after it.**
   God sends `undo{}`. The normal `at` check and the command id stop a double undo. The God view names what
   undo would remove (`undo:{commandId,type}`), so the toast can say it. `GameCreated` is never undone
   (`nothingToUndo`); use close (decision 12). Undoing `GameEnded` is allowed. Profile edits are not events and
   have no undo. The architecture says "last God event". That breaks on commands that write two or three events
   (`deal`, `callNight`, `applyVote`).
3. **The game file is `data/games/<gameId>.json` = `{ format: 1, events, undone: string[], closedAt? }`.** `undone` holds
   the last 50 undo ids, so a resent undo after a restart is not applied again. At start the server loads the
   unfinished game with the newest last event. If a file fails the schema or `fold` throws, it is skipped, left
   untouched, and the terminal names it. An ended or closed game is not reloaded.
4. **Claims live in sessions, not in the engine.** The engine has no "claimed again" event: `ClaimReleased` sets
   `hasPhone: false` for good. A claim is a player token for a `playerId` of the current game. The God view gets
   `claimed: PlayerId[]`, and S9 reads that, not `hasPhone`. Releasing a claim revokes the tokens. The phone gets
   `session: null` and the join view.
5. **At night a phone's view is only `{theme, phase:'night'}`, and the public view only adds the night number.**
   So nothing lights up a phone while God calls roles. This applies to roles registered on the introduction
   night too: a phone shows its role when the night ends (R31 "after registration").
6. **Morning secrecy.** The night's dead stay alive on phones and the public screen until God publishes "dead".
   If God starts the day without publishing, the day start shows them as out. The silenced player, the bought
   player and the inquiry list appear only when published. Only the current morning's items are shown.
7. **The `at` step key** (from `stepAt(game)`): `none`, `<gameId>:lobby`, `:dealt`, `:night:<n>:<cursor>`,
   `:morning:<n>`, `:day:<n>:<stage>:<speaker|->:<voteId|->`, `:ended`. Taps within one step queue fine. A
   second "Next" is stale.
8. **Join** is `join{id, profileId}` or `join{id, newProfile{name, avatar}}`. The answer is an `ack`, plus a
   `session` frame with the token. In the lobby, any free profile can join. After dealing, only unclaimed
   players of this game can. A new profile's name must be 1 to 12 characters and unique in the game (UX9,
   the engine's `nameTaken`). A phone already in the game is refused `alreadyJoined`.
9. **Avatars:** the value is `set:<id>` (an S12 emblem avatar) or `photo:<profileId>-<n>.<jpg|webp>`. The upload
   is `POST /api/avatar[?profile=<id>]`. It takes raw bytes with `Authorization: Bearer <token>`: a player
   uploads for himself, God for any profile. The server checks the magic bytes (JPEG `FF D8 FF`, WebP
   `RIFF…WEBP`) and a 300 KB cap. It answers `{ok, avatar}` or `{ok:false, key}`, then `/avatars/<file>` serves
   the photo. If the profile is in the game, it also writes `AvatarChanged` (actor `system`).
10. **God-only commands besides the engine's:** `undo`, `closeGame` (decision 12), `editProfile{profileId, name?, avatar?}` and
    `deleteProfile{profileId}` (refused `profileInGame` while he is in the unfinished game). The server fills in
    the ids: `createGame{theme}` gets a new `gameId`; `addPlayer{profileId}` or `addPlayer{newProfile}` gets a
    new `playerId` and `hasPhone: false`. `timerElapsed` is server-only: from God it is refused `notAllowed`.
11. **Player view = architecture list only** (own seat, role, timer and card; roster; speaker; this morning's
    published items; the end). Tallies, outcomes, the lottery and the queue go to the public screen only.
12. **Close the game (your request): `closeGame{}` is God-only and works at any moment, with no winner.** It
    needs no engine change. The server writes `closedAt` into the game file (the events stay as they are, but
    the file is never reloaded) and drops the game from memory. Every screen then gets its no-game view: phones
    get the join view with `game:'none'` (their tokens no longer match a player), the public screen gets the
    address and QR, and God gets the create-game screen with the last theme. Nothing is revealed. No roles,
    no winner and no end scene are shown, because the engine's `GameEnded` reveal stays only for a real win
    (R34). God can say whatever he likes aloud. Close has no undo: it is one press-and-hold in S9. With no
    game it is refused `noGame`. A closed game leaves no history record (S17 reads only ended games).
    Rejected: revealing every role on close (more view states for little gain).

## Prerequisites and traced facts (re-checked 2026-12-18)
- HEAD `7d33cc1`, tree clean. `plans/S7/verification.md` has `**Verifier:** PASS`, so V(S7) holds. `npx vitest run` →
  31 files and 281 tests passed. JUnit is in `reports/vitest.xml` (T11).
- T7: the armed checks are `integrity toolchain offline screenshots strings-static strings-rendered rules-coverage`.
  S8 adds `secrecy` (T11: it needs passed `[SECRECY:player]` and `[SECRECY:public]` cases).
- Code today:
  - `Room` (`gateway/room.ts`) has `viewFor`, `handle`, `stepKey`, `storedAck`, `runningTimer` and `elapse`.
  - `app.ts` always starts the netcheck room, and `main.ts` refuses any other room.
  - `Ack.refused` is `{key}` from six fixed keys.
  - Sessions already store player tokens; `issuePlayerToken` is used only by tests.
  - `tests/fixtures/games/` is empty. Shots and e2e start the netcheck room explicitly (`ctx.ts`, `fixtures.ts`).
  - ESLint boundaries: views import only the engine; the gateway must not import `src/server/<rest>`; the store
    imports only the engine. So the game room goes in `src/server/game/` (like `netcheck/`).
- T13: data goes under the temporary `DATA_DIR` in every test. T14 fact 4 (fold time) is measured here.
- The engine selector `morningItems(state)` gives the morning entries.
- `evolve` sets `alive:false` and `inquiryLists` at `NightConfirmed`, before publishing (decision 6).
- Open points this step settles (S3–S7 `verification.md`):
  - S3: widen `ack.refused` to `{key, params?}`, which is done here. Raw events, `night.steps` and registration
    issues never reach players or the public.
  - S4: `NightStarted.script`, `NightConfirmed.lines`, `uses`, `shieldBroken` and `bought` are God-only.
  - S6: vote `counts` (open or closed, until posted), `day.mayor`, `MayorCalled.effective`, `redIndex`,
    `winHint` and every chip are God-only.
  - S7: `lastMoves` and its choices (the drawer sees his own card id only; the public sees the card after
    `CardPublished`), `dizzyUntil`, the step-0 input, `VoteSheet.uncounted`, `MayorCalled.spent` and the card
    step are God-only.
  - Views read state, never events. Selectors (chips, sheets, scripts) are never called for player or public.

**Owned paths:** `src/views/`, `src/protocol/`, `src/server/`, `src/client/shared/net/`, `tests/views/`, `tests/protocol/`, `tests/helpers/`, `tests/fixtures/`, `tests/shots/`, `package.json`, `package-lock.json`, `content/terminal.json` (decision 1)

No gate changes. `scripts/checks/S8.sh` and the `secrecy` line in `armed` are always allowed. There are no new
npm dependencies, and `package.json` is unchanged unless the implementer reports why.

## Files and interfaces
- `src/views/` (imports only the engine; every view is built field by field, with no spread of state records):
  - `types.ts` has `ViewCtx{address, joinQrSvg, profiles, claimed:Set, lastTheme, pairRequests, connected, log,
    undoable}` and the view types below. `RosterEntry{id,name,avatar,seat,alive,publicRole?}`.
    `TimerView{kind,playerId,durationMs,endsAt?,pausedRemainingMs?}` has no `resumes`.
  - `PlayerView{kind:'game',audience:'player',theme,phase, me{id,name,avatar,seat,alive,ownRole?},
    roster?, speaker?, timer?, card?{card,published}, morning?, ended?{winner}}`.
  - `PublicView{kind:'game',audience:'public',theme,phase,n?, address?,joinQrSvg? (no game or lobby),
    roster?, day?{n,stage,speaker?,challenged?,queue,vote?{kind,visibility,accused}}, timer?, morning?,
    tally?, outcome?, lottery?{tied,picks}, card?, ended?{winner}}`.
  - `JoinView{kind:'join',theme,game:'none'|'lobby'|'running', profiles:{profileId,name,avatar,claimed}[]}`.
  - `GodView{kind:'game',audience:'god',step,game:Game|null,profiles,claimed,lastTheme,pairRequests,connected,
    undo:{commandId,type}|null,log (last 30 events),address}`.
  - Roles appear only in `ownRole` and `publicRole` (R34): `publicRoles` before the end, every role after.
  - `viewFor(state, audience, ctx)` lives in `index.ts`, built from `player.ts`, `public.ts`, `join.ts`, `god.ts`
    and `shared.ts`. `shared.ts` holds `visibleAlive` and `publishedMorning` for decision 6, plus `ownTimer`
    (the top-level timer if it is his, else his paused `resumes`). `step.ts` holds `stepAt` (decision 7).
  - The public `queue` is the speaking order minus those who spoke. It drops today's silenced only once
    "silenced" is published. In defense it is the defense order minus those who defended.
- `src/protocol/`:
  - `frames.ts` adds `JoinFrame`. `Ack.refused` becomes `{key: string; params?}`.
  - `schemas.ts` adds the join schema.
  - `game.ts` has strict zod schemas for every God command. Engine commands get the payload of `CommandPayloads`
    (decision 10 shapes), with a type test that the two agree.
  - `keys.ts` has `SERVER_KEYS`: the new refusal keys of the table below.
- `src/server/gateway/`:
  - `room.ts`: `handle(cmd, env, actor)`, `join(frame, env, ctx)` → `{ack, playerId?}`, and
    `viewFor(aud, ctx)`.
  - `gateway.ts`:
    - It keeps each client's token. The God actor is `god:` + the first 8 hex characters of the token's sha256.
    - It routes `join` and issues the token.
    - After every change it re-checks player tokens: a revoked token gets `session:null` and the join view.
    - It still sends views only from `room.viewFor`.
- `src/server/sessions/sessions.ts`: `revokePlayer(id)`, `claimed(): Set<string>`, and `prune(ids)` when a new
  game is created.
- `src/server/store/`:
  - `game.ts`: list, load, `save` (temp then rename), `undo` and `close` (decisions 2, 3 and 12).
  - `profiles.ts` (`data/profiles.json`; an unreadable file is renamed `profiles.bad.json` and the terminal says
    so), `avatars.ts` (`data/avatars/`) and `prefs.ts` (`data/prefs.json {lastTheme}`, written on `createGame` and
    `changeTheme`).
- `src/server/game/room.ts` (+ `commands.ts`) runs each command as: zod → server action or engine `decide` with
  `env{now, random}` → append → save (a failure refuses `saveFailed` and nothing is applied) → `evolve`.
  - Acks: an in-memory map holds the last 500. After a restart, every event's `commandId` and every `undone` id
    count as ok.
  - When the game has ended or been closed, `createGame` starts a new log. `closeGame` also prunes the player
    tokens, so phones go back to the join view.
- `src/server/http/avatar.ts` and `static.ts`: `POST /api/avatar`, `GET /avatars/<file>` (`no-cache`, strict name
  regex).
- `app.ts`:
  - `room: 'game' | 'netcheck'` and `random?` (tests and shots).
  - Re-arm the timer after every change and at start. The `timerElapsed` command has actor `system`.
- `main.ts`: the default room is `game`, and `--room=netcheck` keeps netcheck. `netcheck/room.ts` gets the new
  interface; its `join` is refused `noGame`.
- `src/client/shared/net/connect.ts`: `join(req)` returns the id; the ack comes as the usual `ack` event. It
  uses the wider `Ack` type.
- `tests/helpers/server.ts`: options `room`, `random`, `files` (pre-written data files).
- `tests/helpers/game.ts`:
  - The driver `step(cmd)`: send, await the ack, then a ping/pong barrier on every socket. The frames received
    are checked against God's view after that step.
  - It also holds the frame recorder.
- `tests/helpers/leaks.ts`:
  - `roleLeaks(view, allowed)`: role-id strings anywhere outside `ownRole`, `publicRole` and a published
    inquiry entry, or not allowed.
  - `sideLeaks`: `'mafia'` or `'citizen'` values before the end.
  - `secretKeys`: any of `role roleList nightOrder settings dizzy dizzyUntil shield shieldBroken uses bought
    silencedDay inputs marks steps script lines effects overrides fakeWakePausesMs confirmed deck drawn
    lastMoves choice redIndex counts mayor effective spent uncounted winHint inquiryLists publicRoles chips log
    events step pairRequests token commandId actor seq hasPhone`.
- `tests/fixtures/games/`: `build.ts` (seeded, engine commands, Persian names) writes `lobby dealt night morning
  day vote end .json` as `{events, clock, seed}` (D9). `tests/shots/ctx.ts` gets `startGame(name)`: it writes
  the file into `DATA_DIR/games/`, starts the game room, and exposes `playerToken(id)`. No new shot state yet.
- `content/terminal.json`: the new keys `gameResumed`, `gameFileBad`, `profilesBad` and `saveFailed` (English).

## Tests first (each seen failing first; `tests/views/*.test.ts` unit, `tests/protocol/game-*.test.ts` sockets)
- Views: `[SECRECY:player] across every fixture state, no player view holds a role but its own or a public one, nor a secret key` · `[SECRECY:public] across every fixture state, no public view holds a role, a side or a secret key before the end` · `[SECRECY:player] the leak detector flags a projection that spreads the full player record` · `[SECRECY:player] at night a player view is only the theme and the phase` · `[SECRECY:public] night deaths, the silenced, the bought and the inquiry list stay hidden until God publishes each`
- `[R34] P is mafia: his roster shows the other mafia exactly like everyone else` · `[R34] D is dizzy: the public view equals the same state without dizziness` · `[R34] the inquiry listed the Doctor and a Simple citizen: no role is attached to any name on the public roster` · `[R1] a reached win leaves every player and public view unchanged until God taps End game`
- Sockets: `[SECRECY:player] automatic dealing, every role, dizziness, purchase, inquiry, end: every phone frame passes the role, side and key checks` · `[SECRECY:public] automatic dealing, every role, dizziness, purchase, inquiry, end: every public frame passes the checks` · `[SECRECY:player] manual dealing with a right Beautiful Mind guess: every phone frame passes the checks` · `[SECRECY:public] manual dealing with a right Beautiful Mind guess: every public frame passes the checks`
- `[R31] automatic dealing: each phone's frames hold exactly its own role and the public socket none` · `[R31] manual registration complete: P's phone shows the role God registered once the introduction night ends` · `[R34] P is eliminated: his reconnect snapshot holds no more roles than a living player's` · `[R34] God taps End game: the public screen and every phone get every player's role` · `[R3] with the hint, God taps End game: no card is drawn and the public screen shows the end`
- `[A3] during a whole night of God steps no phone gets a frame and the public screen gets only the night scene` · `[A4] a resent command gets the stored ack and is applied once, also after a restart` · `[A4] a tap made on an earlier step is refused stale` · `[A4] players and the public cannot send commands; timerElapsed from God is refused`
- `[A6] restart mid-night: every client reconnects to the same view` · `[A5] restart mid-timer: the turn still ends on time` · `[A6] an unreadable game file is not loaded and the terminal names it` · `[A6] folding 1,000 events prints its time and stays under 250 ms` (records T14 fact 4)
- `[UX5] undo of a published morning item returns the public view to the earlier state` · `[UX5] undo removes the newest command with any timer end after it; the same undo id again changes nothing, also after a restart` · `[UX5] the game creation cannot be undone`
- `[UX8] a phone joins with a free profile or a new one; a claimed profile is refused` · `[UX8] a duplicate name in one game is refused nameTaken` · `[UX8] after dealing only unclaimed players of the game can be claimed` · `[UX8] releasing a claim sends that phone back to the join view` · `[UX8] God adds a phoneless player, edits a profile, and cannot delete one in the game` · `[UX8] avatar upload: JPEG and WebP under 300 KB are stored; over 300 KB, PNG bytes named .jpg, or no token are refused` · `[UX13] the last theme is saved in prefs and offered for the next game` · `[D9] every fixture game folds and equals what build.ts produces`
- Close: `[SECRECY:player] God closes the game mid-day: every phone goes to the join view and no frame holds a role` · `[SECRECY:public] God closes the game mid-night: the public screen goes to the no-game view and no frame holds a role or a winner` · `[A6] a closed game is not reloaded after a restart and God can create a new game`
- The S1 netcheck tests stay unchanged and passing (`npm run netcheck` still works).

## `scripts/checks/S8.sh` (same frame as `S7.sh`; the toolchain already ran typecheck, lint and tests)
1. Every title in "Tests first" is a passed `<testcase>` in `reports/vitest.xml` (a literal list).
2. `SERVER_KEYS` equals the `refusal.*` rows of the table below, and each row has Persian text. No server key
   repeats an engine key.
3. No spread (`...state|game|g|player|p|night|day|timer|published`), `structuredClone(` or `Object.assign(`
   in `src/views/`.
4. No `console.` in `src/server/`, `src/views/` or `src/protocol/`. Terminal lines go only through `terminal.ts`.
5. The seven files in `tests/fixtures/games/` exist and parse as `{events, clock, seed}`.
6. `secrecy` is listed in `scripts/checks/armed`.

## Persian strings (for `src/client/fa.json`; S9 and S10 copy them; the existing engine keys are reused)
| Key | Persian text | Shown |
|---|---|---|
| `refusal.nothingToUndo` | چیزی برای واگرد نمونده. | undo toast, event log |
| `refusal.profileClaimed` | این پروفایل رو یه گوشی دیگه برداشته. | join, profile tile |
| `refusal.joinClosed` | بازی شروع شده؛ فقط بازیکنای همین بازی می‌تونن وصل شن. | join |
| `refusal.alreadyJoined` | این گوشی همین الان توی بازیه. | join |
| `refusal.unknownProfile` | این پروفایل دیگه وجود نداره. | join, lobby |
| `refusal.badName` | اسم باید بین ۱ تا ۱۲ حرف باشه. | join, add player, edit profile |
| `refusal.imageTooBig` | این عکس خیلی سنگینه؛ یه عکس دیگه امتحان کن. | photo upload |
| `refusal.badImage` | این فایل عکس به درد بخوری نیست؛ یه عکس دیگه انتخاب کن. | photo upload |
| `refusal.saveFailed` | بازی ذخیره نشد؛ لپ‌تاپ رو یه نگاه بنداز و دوباره بزن. | any God action |

## For S9 (God console): the close-game control
S8 builds the server side only. S9 adds a "close game" control to the God console's menu, shown whenever a game
exists, in any phase. It needs a press-and-hold of about 1.5 s (UX5 style, no confirm dialog). Releasing early
does nothing. It sends `closeGame{}`. On the ack, the console shows the create-game screen and the toast below.
S10 needs nothing new: phones and the public screen already show their no-game views.
| Key | Persian text | Shown |
|---|---|---|
| `god.closeGame` | بستن بازی | God menu button |
| `god.closeGameHold` | برای بستن بازی نگه دار. نقشی نشون داده نمی‌شه و برگشت هم نداره. | under the button while holding |
| `god.gameClosed` | بازی بسته شد. هر وقت خواستی یه بازی تازه بساز. | toast after closing |

## Reported, not adapted
- **Plan vs owned paths:** S8 must print terminal messages (incompatible file), but `content/terminal.json` is
  owned only by S1. Decision 1 asks for it. D8 and T8 still say the terminal text is Persian, while S1 switched
  it to English (already reported at S5).
- **Architecture "Persistence and undo":** "last God event and following system events" does not fit commands
  that write several events, or joins (decision 2). The file shape is `{events}`; S8 adds `format` and `undone`
  (decision 3).
- **Architecture "Protocol":** `ack{refused{key}}` becomes `{key, params?}`. `join` is answered with `ack` and
  `session`. `viewFor` takes a third argument, `ctx`.
- **Engine gap:** no event marks a released player as claimed again, so `Player.hasPhone` stays false after a
  re-claim (decision 4). A later core step may add `PlayerClaimed`; S8 cannot change `src/engine/`.
- **R31 vs architecture "night shows only night":** a role registered on the introduction night reaches the
  phone when the night ends (decision 5).
- Still open, not S8's: S6's lottery question (a tied player leaves during the death lottery) and S7's Beautiful
  Mind question (the guessed player leaves before publishing).
- The S9 step text in `implementation-plan.md` doesn't mention the close control yet. Its planner must read the
  "For S9" section above.

## Changed after the user's note (game termination; the app assists God, it doesn't control him)
- Decision 12 is new: God can close a game at any moment, server-side only, with no engine change, no reveal
  and no undo.
- Decision 2 is simpler: `undo{}` has no `commandId` and no extra stale rule. The God view says what it would
  remove.
- Decision 8 is looser: a new name only needs to be unique in the game (UX9), not across every saved profile.
- Kept as they are: decisions 5 and 6 (secrecy, not control) and the `deleteProfile` refusal while the player is
  in the game (protects the game, doesn't stop God).
