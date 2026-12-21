# S22 plan — Challenges: one per player per round, any time in the speaking stage

## Summary
**What you get.** God can start a challenge before the first speaker, between two turns, during a turn or after the
last turn. Every living player has one challenge per round. A turn that is running or paused still stops and comes back
with the time it had left. With no turn running, the challenge runs alone and nothing comes back afterwards. Today a
challenge needs a current speaker, is counted against that speaker, and each speaker may give only one. The laptop's
«چالش» panel now also appears when no turn is waiting. Its «توی نوبت …» line shows only when a turn really waits.
Before, the panel was hidden with no speaker, and between turns it named the last speaker.

**What you do.** Approve decisions 1 to 6, and say yes to the test change in "Reported" item 1. That change touches 4
old tests, not 2. Nothing blocks the build.

**Risky.** Medium-low. The engine change is small (one check, one event handler, one timer helper). The weak spots:
(a) a second challenge while one is still running, which was impossible before (decision 2); (b) the client fix in
both themes' laptop day screen (`public/Day.tsx`); (c) old step check scripts that list the replaced test titles
(Reported 4).

**Decisions (my pick in bold).**
1. "His own long turn" means **the long turn in progress: the running or paused `long` timer, or the one a challenge
   holds in `resumes`**. Once that turn has ended (time up or skipped), the player may take his challenge. The other
   option is `day.speaker`, which is the current *or last* speaker. That would block the last speaker for the rest of
   the round, so "after the last turn" would not work for him.
2. A challenge while another challenge runs: **allowed. The new one replaces the running one, and the waiting long turn
   moves over to it (`resumes` carried), so it still comes back.** This works like «نفر بعد», which also cuts the
   running turn. God is never blocked, and the undo toast covers a wrong tap. The other option is to refuse with the
   existing reason `timerRunning` («تایمر همین الان روشنه.»). But God has no skip button, so he would have to wait
   the challenge out.
3. A turn whose speaker left the table mid-turn: **the challenge pauses it and gives it back like any long turn**.
   This matches S6's open point: "keeps the long-turn timer until God starts the next speaker". The other option is
   to drop that turn when the challenge starts.
4. Public view: **add `day.waiting?: PlayerId`, the player whose long turn waits during the running challenge**. The
   laptop panel shows «توی نوبت {name}» only with it. Who is speaking is public, so this is no secret. The other option
   is a client-only fix that still prints the stale last speaker between turns.
5. `DayRecord.granted`: **keep the field, always `[]`, never written. The comment says it is unused since S22.** Then
   three exact-shape assertions (`intro.test.ts:30`, `flow.test.ts:27`, `script-morning.test.ts:372`) stay as they
   are. The other option is to delete it and edit those three expected objects.
6. Phones' «نوبتِ {name}» line: **leave as is (Reported 6)**. The other option is to send `speaker` only while that
   player's turn is in progress.

**Persian strings:** none. `disabled.speakerGranted` stays in `fa.json` and in `ENGINE_KEYS.disabled`, unused.

## Prerequisites and traced facts (checked 2026-12-21, HEAD `4558631`)
- Implementation plan line 1: "Latest implemented step: S21". S22 depends on S14 and S15. Both
  `plans/S14/verification.md` and `plans/S15/verification.md` say **Verifier: PASS**. `plans/ACTIVE` is absent.
- `src/engine/day/decide.ts` `startChallenge` (line 44) refuses `wrongStage` unless the stage is `speaking` with a
  living `day.speaker`. It then uses the tile's `challenge.disabled` and refuses `tileDisabled`.
- `src/engine/day/order.ts` `challengeDisabled` (lines 53-64) checks in this order: no living speaker gives
  `wrongStage`; `player === day.speaker` gives `isSpeaker`; then `silencedToday`; `challengeTaken`; and
  `day.granted.includes(day.speaker)` gives `speakerGranted`.
- `src/engine/evolve.ts` `ChallengeStarted` (lines 231-238) throws without `day.speaker`. It appends the speaker to
  `granted` and the player to `taken`. It then calls `challengeTimer(current, speaker, …)`, which pauses the current
  timer into `resumes` only if it is the speaker's `long` timer. If the current timer is a challenge, it is dropped
  together with its `resumes`. That case could not happen before (one grant per speaker); with decision 2 it can.
- `src/engine/day/timer.ts` `elapseTimer` gives back `resumes` running from its remaining time. `resumeTimer` also
  restarts a turn God had paused. Event payload `ChallengeStarted: { playerId }` (`events.ts`) does not change.
- Fixtures (`tests/fixtures/games/*.json`) are event logs, and none has `ChallengeStarted`. Every logged
  `ChallengeStarted` had a speaker and folds the same way under the new code, except the unused `granted`.
- **Other places that assume a current speaker during a challenge:**
  - `src/client/themes/{a,b}/public/Day.tsx` line 50/49: `challenged && speaker`. With no speaker the panel is
    hidden. Between turns «توی نوبت {name}» (`public.challenge.during`) names the last speaker. **This is a
    defect** the new e2e finds, fixed here (decision 4).
  - The ring `who` (same files, line 67/65) comes from the timer owner, so it is correct with no speaker. Phones:
    `PlayerApp` shows `Turn` when `view.timer` is set, and `ownTimer` gives the challenged player his timer. Correct.
  - `src/views/player.ts:28` and `public.ts:27` send `day.speaker`, which is the current *or last* speaker. The God
    tile's highlight (`Speaking.tsx:48`) also uses it. See Reported 6.
  - `src/client/god/day/Tile.tsx:10`: the comment "a stage without a speaker says the stage is wrong" becomes
    stale. `Clock.tsx` handles a challenge with or without `resumes`, so it is correct.
  - Nothing about challenges is in the recap (`src/engine/recap.ts` does not exist yet, S17) or in
    `content/narration.json`.
  - The phone hint `player.turn.hint` «چالش رو با صدای بلند بده؛ خدا ثبتش می‌کنه.» is shown on the speaker's own
    turn. See Reported 7.

**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`, `src/views/`, `tests/views/`, `tests/protocol/`,
`docs/design/rules.md`, `tests/e2e/`, `tests/shots/`, `src/client/themes/a/public/Day.tsx`,
`src/client/themes/b/public/Day.tsx`. The last two are allowed only once the new e2e test is seen red on the panel.

No gate changes.

## Files and interfaces
- `docs/design/rules.md`, R26 only. Bullet 2 becomes: "Every living player has one challenge per round, a short
  talk outside his normal turn. God starts it whenever the group agrees, at any time in the speaking stage: before the
  first speaker, between two turns, during a turn or after the last turn. The app records who used his challenge and
  runs its timer." Bullet 3 becomes: "No challenge during defense or the votes. A silenced player cannot take one (R25).
  Nobody can take one during his own long turn. A long turn in progress (running or paused) pauses during the challenge
  and resumes from its remaining time when the challenge ends. With none in progress, nothing resumes. A challenge
  started while another runs ends that one, and the waiting turn still resumes." Change from spec: "spec 2 has the
  speaker name who gets the challenge. Since 2026-12-21 (the user's request), God starts it at any time in the
  speaking stage, one per player per round. Before that, a speaker could grant at most one during his long turn. «none
  during defense» and the default times are new." Examples: the seat-order example, the taken example and the 25 s
  example stay. The "already granted" example goes. Added: (a) "Given nobody has spoken yet today, when God starts a
  challenge for P, then P's timer runs alone and when it ends no timer runs." (b) "Given S's turn has ended and the
  next speaker has not started, when God starts a challenge for P, then P's timer runs alone and nothing resumes."
  (c) "Given God started a challenge for P during S's turn, when God starts one for Q in the same turn, then it
  starts." (d) "Given S is speaking his long turn, when God taps S's challenge icon, then it is disabled with the
  reason 'he is speaking'."
- `src/engine/day/order.ts`: add an exported `longTurnOf(state): PlayerId | undefined` (decision 1). In
  `challengeDisabled`, `wrongStage` now only means "not the speaking stage". `isSpeaker` comes from `longTurnOf`. The
  `speakerGranted` branch goes. Order: `isSpeaker`, `silencedToday`, `challengeTaken`.
- `src/engine/day/decide.ts` `startChallenge`: refuse `wrongStage` only when `day.stage !== 'speaking'`. Everything
  else stays the same.
- `src/engine/day/timer.ts`: the new signature is `challengeTimer(current, playerId, durationMs, at)`. A `long`
  current timer is paused into `resumes`. A `challenge` current timer hands over its `resumes`, if it has one. Any
  other case runs alone.
- `src/engine/evolve.ts` `ChallengeStarted`: no speaker needed and no throw. It appends `taken` and leaves `granted`
  alone (decision 5). `src/engine/types.ts`: update the comments on `speaker` and `granted`.
- `src/views/public.ts` `dayView`: when `timer.kind === 'challenge'` and `timer.resumes?.kind === 'long'`, set
  `view.waiting = timer.resumes.playerId`. Assign the field directly. `src/views/types.ts`: `PublicView.day` gets
  `waiting?: PlayerId`.
- If the e2e is red: in `src/client/themes/{a,b}/public/Day.tsx`, render the panel when `challenged`. Render the
  `public.challenge.during` line only when `day.waiting` is on the roster, with that player's name. Nothing else
  changes.
- `tests/shots/states/day.ts` gets a new public tv state `day-challenge-alone`, a challenge before the first speaker.
  Theme A's `-a` copy comes for free (`themeA.ts` maps `publicStates`).
- After the build: `npm run review` (S21 recording; it writes to `build/review/`, which is ignored).

## Tests first
New file `tests/engine/day/challenge.test.ts`, using the same fixtures as `speaking.test.ts` (`cast(BASE)`, `speak`,
`at`, `atMs`, `tryCmd`, `fullNight`, `toDefense`, `leave`). In the last column, "red" means the test must be seen
failing first.

| # | Title | Before |
|---|---|---|
| 1 | `[R26] before the first speaker: God starts P's challenge; it runs alone and when it ends no timer runs` | red |
| 2 | `[R26] between two turns: after S's turn ended (with a challenge in it), Q and S himself may each start one; each runs alone and nothing resumes` | red |
| 3 | `[R26] during a turn: S's running or God-paused long turn waits in the challenge and resumes from the same remaining time` | guard |
| 4 | `[R26] after the last turn: two players who have not taken a challenge may each take one before the vote opens` | red |
| 5 | `[R26] P took a challenge before the first speaker: a second one in S's turn is refused (challengeTaken)` | red |
| 6 | `[R26] S is speaking his own long turn: his challenge is refused (isSpeaker), also while a challenge holds his turn` | guard |
| 7 | `[R26] a silenced player is refused before the first speaker and between turns (silencedToday)` | red |
| 8 | `[R26] no challenge in the accusation vote, in defense or in the elimination vote` | guard |
| 9 | `[R26] after one challenge was started in S's turn, God may start a second for another player in the same turn` | red |
| 10 | `[R26] a challenge started while another runs ends it; S's waiting long turn resumes after the new one from its remaining time` | red |

New file `tests/views/challenge.test.ts`, built like `card.test.ts`:

| # | Title | Before |
|---|---|---|
| 11 | `[SECRECY:player] a challenge before the first speaker: the challenged phone gets the challenge timer, no speaker, and no role but its own nor a secret key; other phones get no timer` | guard |
| 12 | `[SECRECY:public] a challenge before the first speaker: the public view has the timer and challenged, no speaker, no waiting, no role nor secret key` | red (engine) |
| 13 | `[R26] public view: during S's turn the challenge names S as waiting; between turns and before the first speaker it has none` | red |

Test 12 runs `leaks(view, game, null)`, and test 11 runs `leaks(view, game, id)` (`tests/helpers/leaks.ts`).

New file `tests/e2e/challenge-any-time.spec.ts`, two browsers each (`toDay` / `toDayA`, `SMALL`, challenge 3 s):

| # | Title |
|---|---|
| 14 | `[R26] theme B: before the first speaker God taps P's challenge; P's phone and the laptop show the ring with P's name and the «چالش» panel without «توی نوبت»; between two turns the same; when it ends nothing resumes @S22` |
| 15 | `[R26] theme A: the same, in theme A @S22` |

Both e2e tests also check that P's phone and the laptop text hold no role name other than P's own (`seenText`,
`ROLE_NAMES`).

**Changed existing tests.** Approval is needed (Reported 1). Each change goes into `verification.md`.
- `tests/engine/day/speaking.test.ts`: (a) delete `[R26] S granted a challenge to P: Q's icon is disabled "this
  speaker already granted a challenge"`. Its `isSpeaker` line moves to test 6, and its replacement is test 9.
  (b) In `[R26] no challenge during defense; one long turn each`, remove line 101. It asserts that a challenge before
  any speaker is refused, which is now the opposite of R26 (see test 1). The rest of that test stays.
  (c) Rename `[R26] a speaker who left the table grants no challenge; a player who left takes none` to `[R26] after
  the speaker leaves the table a challenge can still start; a player who left takes none`. Its first assertion flips
  to an accepted challenge whose `resumes` is the departed speaker's turn (decision 3). The other assertions stay.
- `tests/e2e/god-day.spec.ts`: the S13 test `…the icons then give the speaker-granted, challenge-taken, is-speaker
  and silenced reasons…` becomes `[R26] a challenge pauses the long turn and it resumes with the same remaining time
  on screen; the icons then give the challenge-taken, is-speaker and silenced reasons and send nothing, and C's icon
  is enabled @S22`. Same steps, but the `[C, 'speakerGranted']` row becomes "C has no `aria-disabled`" (no tap).
- Every other file in `tests/engine/`, `tests/views/`, `tests/protocol/` and `tests/e2e/` stays as it is.

## `scripts/checks/S22.sh`
Use the S20.sh frame (`fails`, `fail`, `ok`, `report`; base = line 2 of `plans/ACTIVE`). Toolchain has already run
typecheck, lint and vitest.
1. **Vitest titles passed.** Titles 1-13, plus the renamed (c), each is a passed testcase (decoding as `S20.sh`).
2. **E2e.** Run `npm run build`, then `awake npm run e2e -- --grep "@S13|@S14|@S15|@S22"`, sequentially as in S13.sh.
   Titles 14, 15 and the new god-day title must pass in both chromium and webkit. Every `@S13|@S14|@S15` case that
   ran must pass, except the S13 title that was replaced.
3. **Replaced titles gone.** Neither report has a case whose name contains `S granted a challenge to P`, `a speaker
   who left the table grants no challenge` or `speaker-granted`.
4. **Existing test files untouched.** `git diff --name-only <base>` over each file that exists at base in
   `tests/engine tests/views tests/protocol tests/e2e tests/fixtures` lists only `tests/engine/day/speaking.test.ts`
   and `tests/e2e/god-day.spec.ts`.
5. **Engine.** No `key: 'speakerGranted'` in `src/engine/`. `git diff <base> -- src/engine/events.ts
   src/engine/commands.ts src/engine/keys.ts` is empty. `granted` is written only in the `DayStarted` init.
6. **Views.** In `src/views/types.ts`, the only changed type line is `waiting?: PlayerId` inside `PublicView.day`
   (same comment-stripped block compare as `S20.sh` check 2). The S8 no-spread pattern finds nothing in `src/views/`.
7. **Clients.** Changed files under `src/client/` are a subset of the two `public/Day.tsx` files, and
   `src/client/fa.json` is unchanged.
8. **Rules text.** The R26 section has no "at most one challenge during his long turn", and it does contain "before
   the first speaker" and "between two turns". `git diff <base> -- docs/design/rules.md` touches only lines inside
   `### R26`.

End with `FAIL: S22 checks (n)` and exit 1, or `ok: S22 checks`.

## Persian strings
None. The panel without a waiting turn shows only the existing title «چالش». The ring already names the player.

## Reported, not adapted
1. **More than "the two tests" assert the old rule.** The acceptance allows replacing only the two tests about the
   speaker having granted. But `speaking.test.ts` line 101 (a challenge before any speaker is refused) and the S6 test
   "a speaker who left the table grants no challenge" also assert the old rule. They cannot keep every assertion, so
   the plan changes them as in (b) and (c) above. Please approve.
2. **The step says "none while it is the player's own long turn"**, but the engine only has `day.speaker`, the last
   speaker. Decision 1 decides what it means.
3. **A challenge during a challenge** becomes possible, and the step says nothing about it. Decision 2.
4. **`scripts/checks/S6.sh` (line 53) and `S13.sh` (line 35)** list the replaced titles word for word. Re-running
   `verify.sh S6` or `S13` will fail from now on. That is planned, as S6 recorded for `S4.sh`. No gate change.
5. **R25** still says "he cannot be granted a challenge". It is still true (nobody can start one for him), but the
   word is old. A `/tweak` could change it to "take a challenge".
6. **Phones and the God tile use `day.speaker`**, the last speaker. Between turns, others' phones keep «نوبتِ {name}»
   for a turn that is over, also while someone else's challenge runs. This was already the case after any elapsed turn.
   With challenges between turns it shows more often. It is a `/tweak` (decision 6).
7. **`player.turn.hint`** «چالش رو با صدای بلند بده؛ خدا ثبتش می‌کنه.» tells the speaker he gives the challenge.
   Under the new rule the group agrees and God starts it. If you want new wording, that is a `/tweak` (strings are
   out of scope).
8. `Tile.tsx`'s stale comment and the unused `disabled.speakerGranted` stay. Cleaning them up is a tweak.
