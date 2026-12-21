# S22 build notes

Status: **built**, nothing committed. The one block (below) was resolved by the user's choice (a) on 2026-12-21.

## Resolved block: `tests/engine/purity.test.ts` vs. the plan's "speakerGranted stays in ENGINE_KEYS"
The plan says `disabled.speakerGranted` stays in `fa.json` and in `ENGINE_KEYS.disabled`, unused, and check 5 wants
`git diff <base> -- src/engine/keys.ts` empty and no `key: 'speakerGranted'` in `src/engine/`. But the existing test
`[UX14] every reason key the engine can return is in ENGINE_KEYS` (`tests/engine/purity.test.ts:43`) asserts that
nothing listed in `ENGINE_KEYS` is unused, by finding `key: '<name>'` in `src/engine/`. With the `speakerGranted`
refusal gone (as the plan requires) that test fails:

```
FAIL  tests/engine/purity.test.ts > [UX14] every reason key the engine can return is in ENGINE_KEYS
AssertionError: expected [ 'speakerGranted' ] to deeply equal []
 Test Files  1 failed | 41 passed (42)
      Tests  1 failed | 360 passed (361)
```

The three constraints cannot all hold, and the test may not be weakened. Not guessed. The user picks one:
- **(a) Suggested:** delete `'speakerGranted'` from `ENGINE_KEYS.disabled` in `src/engine/keys.ts` (one line), and in
  `scripts/checks/S22.sh` check 5 allow exactly that change to `keys.ts`. `fa.json` keeps `disabled.speakerGranted`
  (unused; no check flags unused strings; `god-day`'s and `god-night`'s UX14 e2e tests still pass, they only need
  every listed key to have Persian text). `Tile.tsx`'s `DISABLED_KEYS` may keep the name (Reported 8).
- (b) Also delete `disabled.speakerGranted` from `fa.json` (then check 7 must allow that `fa.json` change too).

**Decision (2026-12-21, the user, relayed by the coordinator): option (a).** Changed plan items:
- "Persian strings" / decision 5 note: `disabled.speakerGranted` stays in `fa.json` (unused) but **is removed from
  `ENGINE_KEYS.disabled`** in `src/engine/keys.ts` (one line; the only change to that file).
- `scripts/checks/S22.sh` check 5: `events.ts` and `commands.ts` must be unchanged; `keys.ts` must equal the base
  with exactly that one line changed (the `disabled` list without `'speakerGranted'`). Tested both ways: passes now,
  and reports `src/engine/keys.ts changed beyond removing speakerGranted from disabled` when an extra line is added.
- The `[UX14]` purity test is unchanged and passes. `fa.json` is unchanged.

## Changed or replaced existing tests (approved in plan "Reported" item 1)
1. `tests/engine/day/speaking.test.ts`, deleted `[R26] S granted a challenge to P: Q's icon is disabled "this speaker
   already granted a challenge"`. It asserted the old one-grant-per-speaker rule. Its `isSpeaker` assertion is covered
   by the new test 6 (`[R26] S is speaking his own long turn: …`), its replacement is the new test 9
   (`[R26] after one challenge was started in S's turn, God may start a second …`).
2. `tests/engine/day/speaking.test.ts`, `[R26] no challenge during defense; one long turn each`: removed the one line
   `expect(tryCmd(cast(BASE), cmd('startChallenge', { playerId: 'p5' }))).toEqual(refused('wrongStage'));` (a challenge
   before any speaker refused). R26 now says the opposite (new test 1). Every other line of that test stays.
3. `tests/engine/day/speaking.test.ts`, renamed `[R26] a speaker who left the table grants no challenge; a player who
   left takes none` to `[R26] after the speaker leaves the table a challenge can still start; a player who left takes
   none`. Its first assertion flipped from `refused('wrongStage')` to an accepted challenge whose timer is
   `{ kind: 'challenge', playerId: 'p5', resumes: { kind: 'long', playerId: 'p1' } }` (decision 3). The other two
   assertions stay unchanged.
4. `tests/e2e/god-day.spec.ts`, the S13 test `…the icons then give the speaker-granted, challenge-taken, is-speaker and
   silenced reasons and send nothing @S13` is now `[R26] a challenge pauses the long turn and it resumes with the same
   remaining time on screen; the icons then give the challenge-taken, is-speaker and silenced reasons and send nothing,
   and C's icon is enabled @S22`. The `[C, 'speakerGranted']` row became
   `await expect(god.locator('[data-challenge="${C}"]')).not.toHaveAttribute('aria-disabled')` (no tap). All other
   steps are the same.

No other existing file under `tests/engine`, `tests/views`, `tests/protocol`, `tests/e2e`, `tests/fixtures` changed
(check 4 passes). `tests/shots/states/day.ts` gained the `day-challenge-alone` tv state (owned path, as planned).

## What changed
- `docs/design/rules.md`: R26 bullets 2 and 3, the change-from-spec line, examples (one removed, four added), as
  planned. Nothing outside `### R26`.
- `src/engine/day/order.ts`: new exported `longTurnOf(state)`; `challengeDisabled` gives `wrongStage` only outside the
  speaking stage, `isSpeaker` from `longTurnOf`, no `speakerGranted`.
- `src/engine/day/decide.ts`: `startChallenge` refuses `wrongStage` only when the stage is not `speaking`.
- `src/engine/day/timer.ts`: `challengeTimer(current, playerId, durationMs, at)`; a `long` current timer pauses into
  `resumes`, a `challenge` current timer hands over its `resumes`, otherwise alone.
- `src/engine/evolve.ts`: `ChallengeStarted` needs no speaker, appends only `taken` (`granted` stays `[]`).
- `src/engine/types.ts`: comments on `speaker` and `granted`.
- `src/views/public.ts`, `src/views/types.ts`: `day.waiting` set (field by field) when a challenge holds a `long` turn.
- `src/client/themes/{a,b}/public/Day.tsx` (after the e2e was seen red on the panel): the panel renders when
  `challenged`; the «توی نوبت {name}» line only with `day.waiting`, naming that player.
- `scripts/checks/S22.sh`: checks 1 to 8 as planned. No gate armed (plan: no gate changes).

## Deviations and notes
- Plan table marks test 11 (`[SECRECY:player] …`) as "guard". It was red before the change, for the same engine reason
  as test 12: the state it needs (a challenge before the first speaker) could not be built (`startChallenge refused:
  {"key":"wrongStage"}`). See `tests-red.txt`.
- First e2e draft ended A's turn with `node.send('timerElapsed')`; the server refuses that from a client
  (`notAllowed`), and God has no skip button. The test now sets the long turn to 4 s and waits for it to time out
  (`timersSec: { long: 4, challenge: 3, defense: 60 }`). The red-on-panel run was before this edit; it failed at the
  first step (before the first speaker, `expect(panel).toBeVisible()` line 49), which this edit does not touch.
- `npm run review` (plan: after the build) was not run here (heavy; left to the coordinator).
- `scripts/verify.sh` was not run (the coordinator runs it). The full `@S13|@S14|@S15|@S22` e2e run of check 2 was
  not run here; S22's own e2e and the S14 challenge e2e were run (below).

## Real output (after option (a))
- `npm run typecheck`: no output, exit 0. `npm run lint`: no output, exit 0.
- `npx vitest run`: `Test Files 42 passed (42)`, `Tests 361 passed (361)`.
- `npm run build`, then `caffeinate -d -i -u npx playwright test tests/e2e/god-day.spec.ts tests/e2e/player-day.spec.ts
  tests/e2e/challenge-any-time.spec.ts tests/e2e/god-night.spec.ts --grep "@S22|challenge|\[UX14\]"`:
  `12 passed (1.2m)`: both new e2e titles, the new god-day title, the S14 challenge-panel test and both UX14
  key/string e2e tests, each in chromium and webkit.
- `scripts/checks/S22.sh` without its e2e step (checks 1, 4 to 8): all `ok`, ends `ok: S22 checks`.
- Before option (a), full vitest was `1 failed | 360 passed` (the purity test).

## Fix round 1 (UI review round 1, `plans/S22/ui-review.md`)
- **Finding 1 and 2 (queue pushes or overlaps the roster).** Both `src/client/themes/{a,b}/public/Day.tsx`: the queue
  shows at most `QUEUE_ROWS = 6` names when it has more than 7, then one `+n` row (`<bdi dir="ltr">+{toFaDigits(n)}</bdi>`,
  digits only, no new Persian text). With 7 or fewer it lists them all, as before. No CSS file was changed (not owned).
- **Finding 3 (empty challenge box).** With no turn waiting, the challenge is a single pill, reusing each theme's vote
  pill class (`b-vote` / `a-vote`) with the title «چالش», at its own width and centred (inline style
  `inlineSize: fit-content; marginInline: auto`). It keeps `data-challenge-panel`, so the S22 e2e is unchanged. With a
  waiting turn the panel is the same as before («چالش» and «توی نوبت {name}»).
- **Layout recording.** `tests/shots/run.ts` also writes `layout-b.json`: every theme-B public tv shot (no `-a`
  suffix), measured by the same function as theme A with the `b-` class prefix (`.b-board, .b-strip,
  .b-end__roster`; stage `.b-day__main > *, .b-day__side > *`). Theme A's selectors and `layout-a.json` are unchanged.
- **Check.** `scripts/checks/S22.sh` check 9: for `public-tv-day-challenge-alone` and `public-tv-day-challenge` in
  `layout-b.json`, and their `-a` versions in `layout-a.json` (both under `plans/S22/shots/`, written by the screenshots
  check), fail when the entry or roster is missing, the shot is not 1280x720, the roster's bottom is past 720 or the
  stage's bottom is past the roster's top. Tested both ways: it passes on the new shots; with `layout-b.json` edited to
  stageBottom 595 and roster bottom 740 it printed two FAIL lines and `FAIL: S22 checks (2)` (file then restored).

### Real output (fix round 1)
- Shots regenerated: `SHOTS_DIR=plans/S22/shots npm run shots` -> `shots: 141 images in .../plans/S22/shots`.
- Layout of the S22 day shots (roster top/bottom, stage bottom): B `day-challenge-alone` 556/696, 494.4 (was stage
  ~595 over a roster at ~603 that ran past 720); B `day-challenge` 556/696, 503.4; A `day-challenge-alone-a` 572/696,
  503.2 (was 591.2 over 572); A `day-challenge-a` 572/696, 507.2. Every other public day shot of both themes also has
  stage bottom above roster top and roster bottom at 696.
- `npm run typecheck`, `npm run lint`: no output, exit 0. `npx vitest run`: `Tests 361 passed (361)`.
- `scripts/checks/S22.sh` without its e2e step: all `ok`, including check 9.
- `caffeinate -d -i -u npx playwright test tests/e2e/god-day.spec.ts tests/e2e/player-day.spec.ts
  tests/e2e/challenge-any-time.spec.ts tests/e2e/public-day.spec.ts --grep "@S22|challenge|midday"`: `10 passed (1.3m)`
  (chromium and webkit; the midday test also checks the queue).
