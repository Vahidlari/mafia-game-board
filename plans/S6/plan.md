# S6 plan — Day engine

## Summary
**What you get.** No new screen. The engine runs God's whole day: start seat and speaking order that skips the
out and the silenced (R26, R25), long turns, challenges with their two limits and reasons, server timers that
pause, resume, extend and resume a paused long turn after a challenge; the accusation vote and the elimination
vote with live thresholds, the sum-check warning and visibility (R21, R22, R24); defense order; the Mayor's
secret call with fake calls (R27); the death lottery (R23); eliminations; the private win hint after every night
and elimination, and "End game" only on God's tap (R1, UX1). The night is called from the day (`NightCalled`).
**What you do.** Approve this plan and decisions 1–11; read the Persian table at the end (S13 copies it into
`fa.json`). After the build, read the `[R#]` test names in `plans/S6/verification.md`.
**Risky.** (1) Several event and command shapes change from the architecture sketch (decisions 3, 4, 6, 7);
nothing is stored yet, so it is safe now. (2) Re-running `scripts/checks/S4.sh` will fail after S6 (renamed test,
more engine keys); it is a past step's gate file and is not changed. (3) `verify.sh S6` runs the armed
`screenshots` check (build plus Chromium) though S6 has no screen: run it alone on 8 GB.
**Decisions needed (my pick in bold).**
1. **`callNight` is God's "night" tap from the day: one command writes `NightCalled` (closes the day, clears the
   timer) then `NightStarted{n+1, …}`. `startNight` is used only from dealing (and is refused from the day).** The
   S4 fixture `night()` switches to `callNight` from the day. Settles S4 decision 7.
2. **The day keeps a stage: speaking → accusation → defense → elimination → lottery → over.** Out-of-order
   commands are refused `wrongStage`. God may skip speaking or votes and call the night at any stage except an
   unfinished death lottery (a tie must be settled, R22). Defense turns are not forced before the vote.
3. **One tap applies a result** (spec 6A "Outcome … single Apply tap"): `applyVote` on an elimination writes
   `VoteApplied` + `Eliminated{vote}`; a red lottery pick writes `LotteryPicked` + `Eliminated{lottery}`; an
   effective Mayor elimination writes `MayorCalled` + `Eliminated{mayor}`. `eliminate` accepts only cause
   `other` (a player leaves the table; no card). `VoteApplied.outcome` becomes a typed `DayOutcome`.
4. **`openVote{kind, visibility?}`: the engine fills `accused`** (accusation: every living player in seat order
   from the start seat, less the Green Path hook; elimination: the defense list) and the R24 default when
   `visibility` is omitted. Re-opening the same vote before it is applied or posted switches its visibility
   and clears the counts. **`setVoteCounts{counts}` only; `hands` is dropped (D11).** Counts are the counted
   hands God enters.
5. **Applying a vote publishes its outcome** (R24 example 2); open counts reach `published.tally` only by
   `postTally`, refused `voteClosed` on a closed vote. The sum check is a warning on several-accused votes only.
6. **Mayor: `callMayor{choice: 'pass' | 'cancel' | {eliminate}}` (`pass` added).** Due when two or more are in
   defense and the Mayor is dealt, unless he is dead and public. Effective only when he is alive, not bought,
   unused and not in defense; then `cancel` or `eliminate` spends his use, `pass` spends nothing. The
   elimination vote is refused `mayorFirst` while a due call is not made. The call screen is an eyes-closed
   screen (midday sleep), so its chips may name the Mayor (R27 example 4 needs the "no effect" mark; UX6).
7. **`pickLottery{playerId, card?}`: with `card` (1..n) the app path, without it the physical path** (God taps
   the eliminated player). `LotteryPicked{playerId, card: number | null, red: boolean}`. Re-shuffling is refused
   once a card is picked.
8. **Timers are computed from each event's `at`.** A system `timerElapsed` before `endsAt` or on a paused timer is
   refused `timerNotDue`/`noRunningTimer` (stale timeout). **God may send `timerElapsed` as "skip"** (spec 6A
   principle 4). Starting the next speaker replaces any running timer.
9. **`winHint` is stored and recomputed by `evolve` after `NightConfirmed` and `Eliminated` only** (R1's check
   points; S7 adds the Beautiful Mind return). `endGame` writes `GameEnded{winner: winHint}` and is refused
   `noWin` without a hint; after it every command is refused `gameOver`.
10. **Introduction day (`firstNight: 'introDay'`): `startDay` from dealing opens day 1 flagged `intro`: speaking
    and challenges, votes refused, no registration check (S3 decision 4); `callNight` then opens night 1 exactly
    like a full first night (manual: registration steps first).**
11. **A challenge belongs to `day.speaker`, the current or last speaker.** "Before his turn" = God starts the turn
    and the challenge at once; the long turn then resumes whole.

## Prerequisites and traced facts (re-checked 2026-12-18)
- Repo at `98fcd61`, clean. `plans/S4/verification.md`: `**Verifier:** PASS` → V(S4). S5 also verified (W4 done).
- `npx vitest run tests/engine` → 11 files, 126 tests passed; JUnit at `reports/vitest.xml` (T11).
- T7: armed = `integrity toolchain offline screenshots strings-static strings-rendered rules-coverage`; S6
  arms nothing. Rules coverage then needs passed `[R#]` cases for R1, R21–R27 plus every verified step's R#.
- Engine today: day commands are in `NOT_YET_COMMANDS`; `evolve` throws on every day event but `DayStarted` and
  `Eliminated` (alive only); `DayRecord = {n, startSeat}`; `Player.silencedDay` = the day after the night
  (S4 decision 1); `startNight` runs from `day`; `startDay` from the intro night or `morning`;
  `USE_KEYS` in `night/abilities.ts` has no `mayor` entry; `winCheck` exists, `winHint` is never set.
- `[UX14]` in `tests/engine/purity.test.ts` checks every `key: '…'` literal against `ENGINE_KEYS` and the group
  list (S6 adds keys only to `refusal`, `disabled`, `chip`). T8 holds (no Persian in engine code).

**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/` — no gate changes (`scripts/checks/S6.sh` is new and always allowed).

## Files and interfaces (`src/engine/`, pure; no role-id literal in `day/`: the Mayor is found by `action.kind`)
- `day/hooks.ts`: `excludedFromAccusation(state)`, `addedToDefense(state)`, `uncountedVoters(state)` → empty
  `Set<PlayerId>` (S7 fills them; vote sheet and sum check already call them).
- `day/order.ts`: `speakingOrder(state)` (living, not silenced today, clockwise from `startSeat`, which may be an
  empty seat); `defenseOrder(state)` (defense list ∪ `addedToDefense`, seat order from the start seat);
  `nextSpeaker(state)` (next unspoken in the stage's order, or null); `dayTiles(state)` → per living player in
  that order `{ playerId, spoke, challengeUsed, silenced, challenge: { disabled?: Reason, chips: Chip[] } }`.
- `day/vote.ts`: `thresholds(state)` → `{ living, eligible, accusation: ⌈living÷2⌉, elimination: ⌈eligible÷2⌉ }`;
  `voteSheet(state)` → `{ id, kind, visibility, rows: { playerId, count, chips }[], needed: number | null,
  notEligible: PlayerId[], sum: { entered, expected } | null, outcome: DayOutcome, notes: Chip[] }`.
  `DayOutcome = { kind: 'defense', players } | { kind: 'nobody' } | { kind: 'eliminated' | 'stays', playerId } |
  { kind: 'tie', players } | { kind: 'mayorEliminated', playerId } | { kind: 'mayorCancel' }`.
- `day/mayor.ts`: `mayorCall(state)` → `{ due, effective, chips }`.
- `day/timer.ts`: pure helpers used by `evolve`: start, pause (`pausedRemainingMs = endsAt − at`), resume,
  extend (+ms to `endsAt` or `pausedRemainingMs` and `durationMs`), challenge (running or paused long turn kept
  in `resumes` with its remaining ms), elapse (challenge → resume the long turn at `at + remaining`; else none).
- `day/decide.ts`: `planDay(state, command, env)` for `startSpeaker`, `startChallenge`, `pauseTimer`,
  `resumeTimer`, `extendTimer{ms > 0}`, `timerElapsed`, `openVote`, `setVoteCounts`, `postTally`, `applyVote`,
  `callMayor`, `shuffleLottery` (`redIndex` 1..n from `env.random`), `pickLottery`, `eliminate`, `callNight`,
  `endGame`. `startSpeaker` gives a `long` timer in speaking, a `defense` timer in defense (silenced defendant
  allowed), refused `notASpeaker` for out, silenced (speaking), already spoken or not a defendant.
  `startChallenge` refused `tileDisabled` per `dayTiles`, `wrongStage` outside speaking or without a speaker.
- `types.ts`: `DayRecord { n, startSeat, intro, stage, speaker?, spoke, granted, taken, vote?: { id (seq of
  VoteOpened), kind, visibility, accused, counts, posted, applied }, defense, defended, mayor?: { choice,
  effective }, lottery?: { tied, redIndex?, picks }, eliminated?: { playerId, cause } }` (`eliminated` = the day
  elimination S7 draws the card for); `Published.outcome: DayOutcome`, `Published.lottery: { tied, picks }`
  (never `redIndex`).
- `events.ts` / `commands.ts`: decisions 3, 4, 6, 7; `VoteCountsSet{counts}`; `TimerElapsed{kind}`. Day commands
  leave `NOT_YET_COMMANDS`, which keeps `drawCard`, `setCardChoice`, `publishCard`.
- `evolve.ts`: every day event; `DayStarted` resets `published` tally, outcome, lottery and the timer;
  `Eliminated` sets `day.eliminated` and stage `over` for causes vote, lottery, mayor; `winHint` per decision 9;
  `GameEnded` sets `ended`. `MayorCalled` effective non-pass adds `uses.mayor`.
- `decide.ts`: `gameOver` guard first; `startDay` also from `dealt` with `introDay`; `startNight` from `day`
  removed (`night/decide.ts`). `night/abilities.ts`: `USE_KEYS.mayor = ['mayor']`. `keys.ts`: the table below.

## Tests first (`tests/engine/day/*.test.ts`; helpers in `tests/fixtures/day.ts`)
Helpers (real commands, Persian names, clock via `env(seed, now)`): `speak(g, id, now)`, `accuse(g, counts)`,
`toDefense(g, ids)`, `vote(g, counts)`, `atMs(ms)`. R1 examples 2 and 3 have fewer than 6 players, the setup
minimum (R32): the fixture reaches those counts through earlier night deaths. Seen failing first.
- R1: `[R1] 3 mafia, 4 citizens: mafia kill A, the Professional shoots citizen B: 3 against 2, the hint says
  mafia` · `[R1] 2 mafia, 3 citizens: a citizen voted out: 2 against 2, the hint says mafia` · `[R1] 1 mafia,
  2 citizens: the last mafia voted out: the hint says citizens` · `[R1] 1 mafia, 2 citizens: mafia kill a
  citizen, the Professional kills the last mafia: citizens, checked first` · `[R1] the hint is set after night
  confirmation and after each Eliminated; no command but endGame writes GameEnded`.
- R21: `[R21] 9 alive: 5 hands send P to defense, 4 do not` · `[R21] 10 alive: 5 hands send P to defense` ·
  `[R21] V raises for both P and Q: both counts include him` · `[R21] thresholds use living and eligible counts,
  never the counted hands` · `[R21] the accusation sheet lists every living player in seat order from the start
  seat`.
- R22: `[R22] 9 alive, P alone in defense: 4 of 8 eligible eliminate P, 3 do not` · `[R22] P 4, Q 3 with 7
  eligible: P is eliminated` · `[R22] P 3, Q 3, R 0 with 6 eligible: P and Q go to the death lottery` · `[R22] P
  4, Q 2 with 7 eligible: the console warns 6 of 7 entered` · `[R22] nobody in defense: no elimination vote and
  the day ends without an elimination` · `[R22] defense turns run in seat order from the start seat;
  defendants are not eligible`.
- R23: `[R23] P and Q tied, P calls card 2 and it is red: P is eliminated, Q stays` · `[R23] P, Q and R tied:
  exactly one is eliminated, for any shuffle` · `[R23] physical cards: God taps the eliminated player`.
- R24: `[R24] open accusation vote: after the tally is posted, published shows each accused's counted votes` ·
  `[R24] closed elimination vote: applying publishes only who was eliminated; the tally cannot be posted` ·
  `[R24] defaults: accusation from the setting, one accused open, several closed; God can switch before the
  result`.
- R25 (day): `[R25] P silenced on the night before: his long turn is skipped and the console moves to the next
  speaker` · `[R25] P silenced: his challenge icon is disabled "silenced today"` · `[R25] P silenced and in
  defense: he counts as a voter in the accusation vote and his defense timer runs`.
- R26: `[R26] seats 1–9, 4 eliminated, start seat 8: order 8, 9, 1, 2, 3, 5, 6, 7` · `[R26] S granted a
  challenge to P: Q's icon is disabled "this speaker already granted a challenge"` · `[R26] P took a challenge
  this round: his icon is disabled "challenge already taken this round"` · `[R26] S has 25 s left: the challenge
  pauses him at 25 s and he resumes from 25 s` · `[R26] pause, resume and extend change the running timer; a
  system timerElapsed before the end is refused` · `[R26] no challenge during defense; one long turn each`.
- R27: `[R27] P and Q in defense, Mayor unused, signals Q: Q is eliminated and no vote is held` · `[R27] P and Q
  in defense, Mayor signals cancel: nobody is eliminated that day` · `[R27] only P in defense: no Mayor call,
  the one-accused vote runs` · `[R27] the Mayor in defense with P: the call is marked no effect` · `[R27] the
  Mayor dead, role not public, two in defense: the call is still made` · `[R27] bought, used or dead Mayor: no
  effect; dead and public: no call; the vote waits for the call`.
- Others: `[UX1] with a hint, play goes on; endGame writes GameEnded with the hinted side; without a hint it is
  refused; nothing is accepted after the end` · `[R33] speakingOrder follows a moved seat` · `[R30] introduction
  day: speaking only, votes refused, then night 1 with the action steps` · `[A1] callNight closes the day with
  NightCalled and starts the next night` · `[A1] fold equals step-by-step evolve over a full day: speaking,
  challenge, both votes, Mayor, lottery` · `[A1] card commands are refused with notYet` (renames S3/S4's
  `[A1] day and card commands are refused with notYet`).
- Updated, not deleted: `[R30] the introduction night starts only from dealing, and day 1 only from it` and
  `[R30] full first night: …` expect `wrongPhase` (not `notYet`) for `startNight` with `introDay`; the
  `night()` fixture calls `callNight` from the day. Every S3/S4 test title stays except the `[A1]` rename.
- R1's last example (screens) is S8's; R21 example 3 (dizzy voter) is S7's; R1 day examples use real votes.
- No client receives anything new (views are S8): no `[SECRECY:*]` case here. For S8: `day.vote.counts` of a
  closed vote, `day.mayor`, `day.lottery.redIndex`, `winHint` and every chip are God-only; the public boundary is
  `published` (tally only after `postTally`, outcome, lottery picks without `redIndex`).

## `scripts/checks/S6.sh` (same frame as `S4.sh`; toolchain already ran typecheck, lint, tests)
1. Every test title in "Tests first" above (S6 titles and the renamed `[A1]`) is a passed `<testcase>` in
   `reports/vitest.xml` (literal list in the script).
2. `ENGINE_KEYS` (all groups) equals the key rows of `plans/S3/plan.md` ∪ `plans/S4/plan.md` ∪
   `plans/S6/plan.md` (+ `refusal.badCommand`); every S6 row has Persian text. Same row pattern as `S4.sh`.
3. No role-id string literal (any of `ROLE_IDS`, single or double quotes) in `src/engine/night/` or
   `src/engine/day/`.
4. `draft('GameEnded'` occurs exactly once under `src/engine/` (only `endGame` writes it, R1/UX1).

## Persian strings (for `src/client/fa.json`, copied by S13; God console; day chips name no role)
| Key | Persian text | Shown |
|---|---|---|
| `refusal.wrongStage` | الان توی این مرحلهٔ روز نمی‌شه این کار رو کرد. | toast, day |
| `refusal.notASpeaker` | این بازیکن الان نوبت صحبت نداره. | toast, speaking and defense |
| `refusal.noRunningTimer` | الان تایمری روشن نیست. | toast, pause and extend |
| `refusal.timerNotDue` | هنوز وقت این تایمر تموم نشده. | toast (stale timeout) |
| `refusal.voteClosed` | این رأی‌گیری با چشم بسته بود؛ فقط نتیجه‌اش اعلام می‌شه. | vote sheet |
| `refusal.mayorFirst` | اول خواب نیم‌روز رو اجرا کن، بعد برو سراغ رأی‌گیری خروج. | vote sheet |
| `refusal.cardTaken` | این کارت قبلاً برداشته شده؛ یه عدد دیگه. | death lottery |
| `refusal.noWin` | هنوز هیچ طرفی نبرده. | end game |
| `refusal.gameOver` | بازی تموم شده. | toast |
| `disabled.speakerGranted` | این سخنران چالشش رو داده | grey challenge icon |
| `disabled.challengeTaken` | این دور چالشش رو گرفته | grey challenge icon |
| `disabled.silencedToday` | امروز ساکته | grey challenge icon |
| `disabled.isSpeaker` | الان خودش داره صحبت می‌کنه | grey challenge icon |
| `chip.threshold` | {needed} رأی از {voters} نفر لازمه | neutral, vote sheet |
| `chip.toDefense` | می‌ره دفاع | neutral, accusation row |
| `chip.eliminated` | بیرون می‌ره | amber, elimination row |
| `chip.stays` | می‌مونه | neutral, elimination row |
| `chip.tie` | مساوی شد: قرعهٔ مرگ رو اجرا کن | amber, elimination sheet |
| `chip.sumMismatch` | {entered} رأی از {expected} وارد شده | amber, elimination sheet |
| `chip.notEligible` | توی دفاعه؛ رأی نمی‌ده | neutral, elimination sheet |
| `chip.silencedSkip` | امروز ساکته؛ نوبتش رد می‌شه و فقط گوش می‌ده | neutral, speaking tile |
| `chip.silentDefense` | امروز ساکته؛ وقت دفاعش در سکوت می‌گذره | neutral, defense tile |
| `chip.challengeAfterSpoke` | قبلاً صحبتش رو کرده | amber, challenge icon |
| `chip.noDefense` | کسی دفاع نرفت؛ امروز کسی بیرون نمی‌ره | neutral, after the accusation vote |
| `chip.mayorCall` | خواب نیم‌روز: شهردار رو صدا بزن | neutral, Mayor call (eyes closed) |
| `chip.mayorNoEffect` | این صدا زدن اثری نداره؛ فقط برای حفظ راز صداش بزن | amber, Mayor call (eyes closed) |

## Reported, not adapted
- Implementation plan S6: acceptance "every example of R21" includes example 3 (dizzy voter), which its In scope
  gives to S7. With counters only (D11) the engine cannot tell whose hand was raised: S7 must decide how God
  leaves out a dizzy hand (this plan: God enters counted hands; `uncountedVoters` lowers only the sum check).
- Architecture "Events": `VoteCountsSet{counts | hands}` (drop `hands`, D11), `VoteApplied{outcome}` typed,
  `MayorCalled` gains `pass`, `LotteryPicked` gains the card number, `Published.outcome/lottery` shapes,
  `DayRecord` fields, `NightCalled` + `NightStarted` split (decision 1). To amend in the architecture.
- Spec 6A advisor "Mayor power available if the Mayor is alive and unused" conflicts with R27 (fake calls) and
  UX6 (no secret state by day); rules.md and ux-spec win, the chip is not built.
- rules.md R2/R25 day numbering (S4 decision 1) still reads "night 2 → day 2"; tests say "the night before".
- `scripts/checks/S4.sh` check 1 (renamed `[A1]` title) and check 2 (new keys) fail if S4 is re-verified, like
  `S3.sh` after S4. Past steps' gate files are not changed here.
