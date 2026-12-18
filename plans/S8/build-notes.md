# S8 build notes (implementer)

## Failing first
`npx vitest run tests/views tests/protocol/game-secrecy.test.ts tests/protocol/game-commands.test.ts
tests/protocol/game-join.test.ts tests/protocol/terminal.test.ts`, with the tests, helpers and fixture games written and
no S8 code: `Test Files  5 failed | 1 passed (6)` · `Tests  21 failed | 4 passed | 9 skipped (34)`.
- `tests/views/secrecy.test.ts`: `Cannot find module '../../src/views/index.ts'` (every `[SECRECY:*]`, `[R34]`, `[R1]` view test).
- Socket tests: `waitFor timed out after 3000 ms: God game view` (no game room; the two scripted-game `describe`s skipped
  their 9 tests after `beforeAll` failed); `[A6] an unreadable game file…`: `Cannot read properties of undefined (reading
  'replace')` (no `gameFileBad` line); `terminal.json holds every planned key…` failed on the four new keys.
- Passed before the code: `[D9] every fixture game folds…` (the fixtures are engine-only), `[A6] folding 1,000 events…`
  (engine-only), and the two unchanged S1 terminal tests.

## After the build (2026-12-18, this Mac)
- `npm run typecheck` → exit 0. `npm run lint` → exit 0.
- `npm run test` → `Test Files  37 passed (37)` · `Tests  322 passed (322)` (JUnit at `reports/vitest.xml`).
- T14 fact 4: `[A6] fold of 1000 events: 0.60 ms` (test output; limit 250 ms).
- `bash scripts/checks/S8.sh` →
  ```
  ok: S8: every planned S8 test passed
  ok: S8: SERVER_KEYS match the S8 string table
  ok: S8: src/views/ copies no state record wholesale
  ok: S8: no console output outside the terminal module
  ok: S8: the seven fixture games exist
  ok: S8: secrecy is armed
  ok: S8 checks
  ```
- Global checks run alone: `ok: integrity (50 changed file(s) since 7391052dc8)`, `ok: strings-static (105 files)`,
  `ok: rules-coverage (34 of 34 rules due)`, `ok: secrecy`. `offline` reports only `external-requests.json missing from
  the browser run` (it reads the shots output; `npm run shots` was not run).
- Mutation check: changing `roster()` to `{ ...p, alive }` fails 14 tests, including both fixture-state `[SECRECY:*]`
  view tests and all four scripted-socket `[SECRECY:*]` tests. Reverted.
- `PORT=0 node src/server/main.ts` (game) and `--room=netcheck` both start, print the block and stop on SIGTERM.
- Not run: `scripts/verify.sh S8`, `npm run shots`, `npm run e2e` (heavy; left to the verifier, one at a time).
  `tests/shots/ctx.ts` `startGame` was smoke-tested without a browser on the `end`, `night` and `day` fixtures.

## Files
- New: `src/views/{types,shared,step,player,public,join,god,index}.ts`; `src/protocol/{game,keys}.ts`;
  `src/server/game/{room,commands}.ts`; `src/server/store/{game,profiles,avatars,prefs}.ts`; `src/server/http/avatar.ts`;
  `tests/views/{secrecy,fixtures}.test.ts`; `tests/protocol/game-{secrecy,commands,join,schemas}.test.ts`;
  `tests/helpers/{game,leaks}.ts`; `tests/fixtures/games/build.ts` + the seven `.json`; `scripts/checks/S8.sh`.
- Changed: `src/protocol/{frames,schemas}.ts` (`JoinFrame`, `Ack.refused = {key, params?}`), `src/server/gateway/
  {room,gateway}.ts` (token per client, God actor `god:<sha256[0..8]>`, `join`, re-check of player tokens on every
  refresh), `src/server/sessions/sessions.ts` (`revokePlayer`, `claimed`, `prune`), `src/server/netcheck/room.ts`
  (`join` → `noGame`), `src/server/{app,main,terminal}.ts`, `content/terminal.json` (4 English lines),
  `src/client/shared/net/{connect,index}.ts` (`join(req)`), `tests/helpers/server.ts` (`room`, `random`, `files`),
  `tests/shots/ctx.ts` (`startGame`, `playerToken`), `tests/protocol/terminal.test.ts` (the planned key list gains the
  four S8 keys), `scripts/checks/armed` (+ `secrecy`). `package.json` unchanged; no new dependency.

## Choices inside the plan (no game rule guessed)
- **`RefusalKey` is now `string`** (with `NetcheckRefusalKey` for the S1 room). `src/client/shared/store.ts` types its
  toast key as `RefusalKey` and is not S8's; widening the alias keeps it compiling unchanged.
- **Own role on a phone:** automatic dealing from `dealt`; manual dealing in the morning, or in a day that is not the
  introduction day (decision 5: "when the night ends"). An unregistered manual player then shows Simple citizen (R31).
- **Public screen:** the vote (kind, visibility, accused) while it is not applied; tally, outcome and lottery only in the
  day; the published card in day and morning; timer = the running one only (no `resumes`). Player: today's own draw in
  the day.
- **Joins:** with no game `noGame`; an ended game `joinClosed`; a God-added phoneless player is claimed without a new
  event. A join is a `system` `PlayerAdded`, so undo can remove it (its token is then pruned).
- **Claims:** after every change the room prunes tokens to the game's players; `releaseClaim` revokes that player's.
- **Schemas:** `changeSettings.patch.timersSec` needs all three values (the engine's type); every value is still checked
  by the engine. A type test (`tests/protocol/game-schemas.test.ts`) asserts each engine schema's output is the
  engine's payload.
- **Avatar HTTP answers:** 200 `{ok, avatar}`; 401 `notAllowed` (no or unknown token); 403 `notAllowed` (a phone not in
  the game); 404 `unknownProfile`; 413 `imageTooBig`; 415 `badImage`. File numbers count up per profile.
- **Timers:** if an elapse cannot be saved, the server retries a second later instead of firing in a loop.
- **Shots:** an ended game is never reloaded (decision 3), so `startGame('end')` loads the log without its `GameEnded`
  and taps End game with a real command. `godConn()` reconnects with the saved token after a restart.

## Open (reported, not adapted)
- The plan's "Reported, not adapted" list stands (engine `hasPhone` after a re-claim, R31 vs night-only views, S6/S7
  open questions, S9 must read the "For S9" close-game section).
- Editing a profile's name does not rename a player already in the game (the engine has no rename event); only the
  avatar reaches the game (`AvatarChanged`).
