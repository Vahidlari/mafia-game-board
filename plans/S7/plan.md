# S7 plan — Last-move card engine

## Summary
**What you get.** No new screen. The engine runs all six last-move cards. The day's eliminated player draws the
top card of the deck shuffled at dealing (R16, after the win hint, R3). Green Path and Red Carpet act on the next
day's votes (R17, R18). Final Shot and Dizziness are the first step of the coming night, with their effects
resolved (R14, R19). Insomnia skips the night (R15). Beautiful Mind can bring the drawer back and make a role
public (R20). Dizziness also covers the next day: a dizzy player's votes and Mayor power don't count, and God
gets reminders.
**What you do.** Approve this plan and decisions 1–10, then read the Persian table at the end (S11 and S13 copy
it into `fa.json`). After the build, read the `[R#]` test names in `plans/S7/verification.md`.
**Risky.** (1) Decision 1: with counters only (D11), the engine can't see whose hand went up. (2) Decision 4 makes
the night wait for the card, so two S6 tests need a draw step before they call the night (titles and assertions
unchanged). (3) `scripts/checks/S6.sh` will fail if S6 is ever re-verified, because one `[A1]` test is renamed
(the same pattern as S4 and S6). (4) `verify.sh S7` runs the armed `screenshots` check: run it alone.
**Decisions needed (my pick in bold).**
1. **Dizzy voter (R19 ex. 6, R21 ex. 3; open point from S6):** God enters *counted* hands, as built in S6.
   **The vote sheet lists the dizzy voter in `uncounted` (UX6: a plain dot on his tile, with no words). The
   threshold stays the same and the expected sum drops by one.** The tests check the engine's share of the work.
   Rejected: a per-row "the dotted voter raised for him" toggle that subtracts 1. It means more taps, more
   hidden state on the day screen, and it departs from D11.
2. **The draw is God's `drawCard` and takes the next card of `DeckShuffled.order` (no new randomness).** Only
   the day's eliminated player (vote, lottery or Mayor) can draw, once per day. An empty or switched-off deck
   draws nothing. Undo followed by a redraw gives the same card again, so God can't re-roll the card.
3. **Beautiful Mind takes effect when God publishes the card.** The guess (`setCardChoice{target, role}`) can be
   changed until then. On publishing, a right guess brings the drawer back and puts the role in `publicRoles`.
   R20 says both "when God confirms" and "once God publishes"; R16 says nothing reaches the public before
   publishing. The guess is checked against the role as dealt (a bought Doctor still counts as "Doctor",
   as in R28).
4. **`callNight` is refused `cardPending` while the day's card isn't finished:** there is an eliminated drawer
   and cards are left but nothing has been drawn; or Green Path, Red Carpet or Beautiful Mind has no choice yet;
   or Beautiful Mind isn't published. `endGame` is never blocked (R3). Without this, a forgotten tap would
   silently lose a card the rules say must be drawn.
5. **Final Shot and Dizziness are script step 0, `{kind: 'card', card, playerId}`, key `0:card`.** It offers
   every living player plus "no action", and it is never a fake wake. On a Final Shot night the mafia step
   still wakes but offers no target (note `noMafiaShot`), even on a Sleepwalker night.
6. **A dizzy holder's own step is marked fake `dizzy` but offers its real targets, greyed tiles included.**
   Limited uses he chooses are spent and the choice has no effect. The Detective's recorded answer is
   "citizen", with the chip `answerNotReal`. If the player is dizzy on a Sleepwalker night, dizziness takes
   precedence, so the use is spent (R19).
7. **Insomnia: `callNight` writes `NightCalled`, `NightStarted{n+1, script: [], insomnia: true}` and an empty
   `NightConfirmed` in one tap.** The morning has no items, and God taps the start seat for the next day.
8. **Dizziness in the day:** `NightConfirmed.effects.dizziness` sets `Player.dizzyUntil = {night, day}` (the day
   after, as for silence). A dizzy Mayor's call is due but not effective. A `cancel` or `eliminate` from him
   writes `MayorCalled{…, spent: true}` and spends the power (R19 ex. 7). The chip `mayorDizzy` appears on the
   eyes-closed call screen (S6 decision 6).
9. **Draws are kept as `Game.lastMoves: {day, playerId, card, choice?, published}[]`.** The hooks read the
   entry from the day before, so a new draw late in the day can't erase today's Green Path or Red Carpet.
10. **`NOT_YET_COMMANDS` becomes empty, but the `notYet` guard and key stay.** The S3/S4 test `[A1] card
    commands are refused with notYet` is renamed (see Tests).

## Prerequisites and traced facts (re-checked 2026-12-18)
- Repo at `69c6901`, clean. `plans/S6/verification.md` contains `**Verifier:** PASS`, so V(S6) holds.
- `npx vitest run tests/engine` gives 16 files and 174 tests passed. JUnit goes to `reports/vitest.xml` (T11).
- T7: armed checks are `integrity toolchain offline screenshots strings-static strings-rendered rules-coverage`,
  and S7 arms nothing. Rules coverage then needs `[R#]` for R3 and R14–R20, plus every verified step's rules.
- Engine today:
  - `drawCard`, `setCardChoice` and `publishCard` are in `NOT_YET_COMMANDS`, and `evolve` throws on the card
    events.
  - `DeckShuffled{order}` is written at dealing, with `Settings.cards` as the enabled list (default: all six).
  - `day/hooks.ts` returns empty sets.
  - `NightEffects.dizziness` and `Player.dizzyUntil` exist but are never set.
  - `MayorCalled` spends the power only when it is effective.
  - `isPublicDead` already reads `publicRoles` (R20 ex. 5 / R29).
  - The `[UX14]` purity test requires every `key: '…'` literal to be in exactly one `ENGINE_KEYS` group.
- S4 open point "R13 ex. 5 (Final Shot) is S7's test" is taken here. S6 open point "R21 ex. 3" is decision 1.
  The other open points from S4 and S6 are not S7's.

**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`. There are no gate changes:
`scripts/checks/S7.sh` is new and always allowed.

## Files and interfaces (`src/engine/`, pure; no role-id literal in `night/`, `day/`, `cards/`)
- `cards/data.ts`: `CARD_DATA: Record<CardId, { when: 'day' | 'night' | 'skipNight'; choice: 'target' | 'guess' | 'none' }>`
  (greenPath and redCarpet: day/target; beautifulMind: day/guess; finalShot and dizziness: night/none by day;
  insomnia: skipNight/none). The code switches on this data, never on scattered card literals.
- `cards/deck.ts`:
  - `nextCard(state)`: the first card in `deck` that is not in `drawn`, or null.
  - `todaysDraw(state)`: the `lastMoves` entry for `day.n`.
  - `cardPending(state)`: the `Reason` for decision 4, or null.
  - `cardOffer(state)` → `{ card, drawer, choice, targets: PlayerId[], roles: RoleId[] }`. Targets are living
    players in seat order. For a guess, `roles` are the roles in the game in fixed role order; a mafia drawer
    gets citizen-side roles only.
- `cards/effects.ts`:
  - `cardFor(state, 'greenPath' | 'redCarpet')`: the living target of yesterday's draw.
  - `nightCardStep(state)`: the step to put first.
  - `dizzyTonight(state)`: the step-0 Dizziness input.
  - `dizzyToday(state, player)`.
- `cards/decide.ts`: `planCards(state, command)` handles the following.
  - `drawCard{playerId}`: refused `noDrawer`, `notATarget`, `cardDrawn` or `deckEmpty`.
  - `setCardChoice{choice}`: refused `noCard`, `noChoiceNeeded`, `notATarget`, `roleNotOffered` or
    `cardPublished`.
  - `publishCard`: refused `noCard`, `choiceFirst` or `cardPublished`. For Beautiful Mind it adds
    `returns`/`reveals`.
- `types.ts`:
  - `CardChoice = { target: PlayerId; role?: RoleId }`.
  - `LastMove`; `Game.lastMoves`.
  - `ScriptStep` gains the `card` kind.
  - `NightRecord.insomnia?`.
  - `VoteSheet.uncounted: PlayerId[]` (in `day/vote.ts`).
- `events.ts`:
  - `CardChoiceSet{choice: CardChoice}`.
  - `CardPublished{returns?: PlayerId; reveals?: {playerId, role}}`.
  - `NightStarted{…, insomnia?: true}`.
  - `MayorCalled{…, spent?: true}`. The field is optional, so the S6 payload assertions stay as they are.
- `commands.ts`: `setCardChoice{choice: CardChoice}`; `NOT_YET_COMMANDS = []`.
- `evolve.ts`:
  - `CardDrawn` pushes to `drawn` and `lastMoves`.
  - `CardChoiceSet` sets the choice.
  - `CardPublished` sets `published.card` and `lastMoves[-1].published`. With `returns`, it sets the drawer
    alive, sets `publicRoles`, and runs `withWinHint` (R20, R1).
  - `NightConfirmed` sets `dizzyUntil`.
  - `MayorCalled` with `spent` spends the power.
- `night/`:
  - `nightStarted` prepends the card step.
  - `stepStatus` adds `dizzy`, placed after the static fake reasons and before `sleepwalkerNight`.
  - `sacrificeTonight` ignores a dizzy Sleepwalker.
  - `offers`: a `dizzy` step offers its real targets; the card step offers living players; the mafia step on a
    Final Shot night offers none.
  - `resolveNight`: a Final Shot follows the mafia-shot rules with these reasons: void on a sacrifice night,
    `finalShotSaved` with a Doctor save, `finalShotShield` with the Die-hard shield; Lecter's save and the
    Bodyguard redirect don't apply. Line `dizzy:<id>` has outcome `dizzied` and is not overridable. A dizzy
    step spends only, except the Detective's line `dizzyAnswer`. `effects.dizziness` comes from the dizzy line.
  - `advise` shows the Die-hard shield chips on the Final Shot step, the note `noMafiaShot`, and
    `answerNotReal`. `setNightInput` records "citizen" for a dizzy Detective.
- `day/`:
  - `hooks.ts` is filled from `cards/effects.ts`.
  - `mayor.ts`: dizzy → not effective, chip `mayorDizzy`, `dizzy: true`.
  - `decide.ts`: `callNight` checks `cardPending`. On Insomnia it writes the three events of decision 7.
- `night/morning.ts`: an Insomnia night has no items.
- `keys.ts`: the keys in the table below.
- `index.ts`: exports `cards/`.
- `decide.ts`: the card commands go to `planCards`.

## Tests first (`tests/engine/cards/*.test.ts`; helpers in `tests/fixtures/cards.ts`)
Helpers use real commands and Persian names:
- `cast(roles, { cards })` limits the deck so the drawn card is known. With two cards, the test reads
  `deck[0]`.
- `outByVote(g, id)`, `draw(g)`, `choose(g, choice)`, `publish(g)`, `finishCard(g)`.
- `night()` in `tests/fixtures/night.ts` accepts a `card` slot.

Day numbers follow the examples (intro night → day 1 → night 1 → day 2). Each test is seen failing first.
- R3: `[R3] 3 mafia, 4 citizens: a citizen voted out (3 against 3): the hint says mafia and no card is drawn yet` · `[R3] with the hint, God ends the game: no card is drawn` · `[R3] with the hint, God continues: the drawer draws; a right Beautiful Mind guess brings him back, 3 against 4, the hint is gone`
- R13: `[R13] Final Shot active and the Sleepwalker sacrifices himself: the drawer shoots citizen C and C lives`
- R14: `[R14] Final Shot active: the night opens with the drawer's step and the mafia step offers no shot` · `[R14] Final Shot at Simple mafia M with Dr. Lecter saving M: M dies` · `[R14] Final Shot at citizen C with the Doctor saving C: C lives` · `[R14] Final Shot at the Die-hard, shield whole, no Doctor save: he lives and his shield breaks` · `[R14] Final Shot at the Godfather with the Bodyguard alive: the Godfather dies, no redirect`
- R15: `[R15] Insomnia active: ending the day goes to the next day without a night script and every use is unchanged` · `[R15] Insomnia active: the Sleepwalker still has his use the next day`
- R16: `[R16] deck of Insomnia and Final Shot: after one is drawn, the next draw can only be the other` · `[R16] every enabled card drawn: a player voted out draws nothing` · `[R16] the Mayor eliminates a defendant: that player draws a card` · `[R16] a player who dies at night draws no card` · `[R16] a full game draws each enabled card at most once; with the deck off no card is ever drawn` · `[R16] the night waits for the day's card: drawn, its choice entered, Beautiful Mind published`
- R17: `[R17] the drawer on day 2 chose P: the accusation vote of day 3 does not offer P` · `[R17] the drawer on day 2 chose P and P died that night: on day 3 the card has no effect`
- R18: `[R18] the drawer on day 2 chose P: day 3's accusation sends nobody, P alone is in defense and the one-accused vote follows` · `[R18] the drawer on day 2 chose P: day 3's accusation sends Q, P and Q are both in defense`
- R19: `[R19] the Doctor is dizzy: he saves citizen C, the mafia shoot C, C dies` · `[R19] the Doctor is dizzy and saves himself: no effect, his self-save is spent` · `[R19] the Detective is dizzy: asked about Simple mafia M, the answer is a fixed "citizen" with a note that it is not real` · `[R19] the Professional is dizzy: he shoots citizen C and nobody dies, the Professional included` · `[R19] the Sleepwalker is dizzy: he sacrifices himself, the mafia act normally, he lives and his use is spent` · `[R19] P dizzy on day 3 with 9 voting: P's hand for Q is left out of Q's count; the sheet marks P uncounted and the threshold stays` · `[R19] the Mayor is dizzy on day 3: his power does nothing and is spent` · `[R19] the Die-hard with a whole shield is dizzy: the mafia shoot him, he lives and his shield breaks` · `[R19] a dizzy player's step is marked dizzy; the Joker's, Psychiatrist's, Seller's and Die-hard's choices are spent with no effect` · `[R19] dizziness covers that night and the next day only, and nothing published names it`
- R20: `[R20] citizen drawer D names P as the Detective and P is: on publishing, D is alive again and P's role is public` · `[R20] mafia drawer: only citizen-side roles are offered` · `[R20] D names P as Simple citizen and P is one: D returns and P is shown as Simple citizen` · `[R20] D names P as the Doctor and P is Simple mafia: D stays out and no role is shown` · `[R20] P revealed as the Doctor and later dead: the next night has no Doctor step`
- R21: `[R21] 9 alive and voter V dizzy: P's 5 hands include V's, God enters the 4 counted, P does not go to defense`
- A1: `[A1] undoing CardDrawn and drawing again gives the same card from the same remaining deck` · `[A1] fold equals step-by-step evolve over a game that plays every card` · `[A1] every declared command is implemented: none is refused with notYet`. This renames the S3/S4 test `[A1] card commands are refused with notYet`.
- Updated, not deleted: in S6's `[UX1] with a hint, play goes on; …` and `[A1] fold equals step-by-step evolve
  over a full day: …`, the day ends in an elimination, so `finishCard(g)` runs before `callNight`. Their titles
  and assertions stay. Every other existing title stays.
- No client receives anything new (views are S8's), so there is no `[SECRECY:*]` case here. For S8, these must
  stay God-only:
  - `lastMoves` and their choices (each draw also goes to its drawer, and the card name and effect go to the
    public only after `CardPublished`);
  - `dizzyUntil` and the step-0 input;
  - `VoteSheet.uncounted`;
  - `MayorCalled.spent`;
  - every chip.

## `scripts/checks/S7.sh` (same frame as `S6.sh`; toolchain already ran typecheck, lint and tests)
1. Every title in "Tests first" above (the S7 titles and the renamed `[A1]`) is a passed `<testcase>` in
   `reports/vitest.xml`. The script holds a literal list.
2. `ENGINE_KEYS` (all groups) equals the key rows of the S3, S4, S6 and S7 `plan.md` files (+
   `refusal.badCommand`), and every S7 row has Persian text. Same row pattern as `S6.sh`.
3. No role-id string literal in `src/engine/night/`, `src/engine/day/` or `src/engine/cards/`.
4. `draft('GameEnded'` occurs exactly once under `src/engine/`.
5. No `random` in `src/engine/cards/`: draws come from the shuffled deck (decision 2).

## Persian strings (for `src/client/fa.json`; S11 copies the night rows and S13 the day rows; none names a role by day)
| Key | Persian text | Shown |
|---|---|---|
| `refusal.noDrawer` | امروز کسی با رأی، قرعه یا شهردار بیرون نرفته که کارت بکشه. | toast, last-move card |
| `refusal.cardDrawn` | کارت امروز قبلاً کشیده شده. | toast, last-move card |
| `refusal.deckEmpty` | کارتی توی دسته نمونده؛ امروز کارتی کشیده نمی‌شه. | toast, last-move card |
| `refusal.noCard` | امروز هنوز کارتی کشیده نشده. | toast, last-move card |
| `refusal.noChoiceNeeded` | این کارت الان انتخابی نمی‌خواد. | toast, last-move card |
| `refusal.cardPublished` | کارت اعلام شده؛ برای عوض کردنش واگرد بزن. | toast, last-move card |
| `refusal.choiceFirst` | اول انتخاب کسی که کارت کشیده رو ثبت کن. | publish button |
| `refusal.cardPending` | اول کار کارت حرکت آخر رو تموم کن، بعد شب کن. | night button |
| `refusal.roleNotOffered` | این نقش رو نمی‌شه حدس زد. | Beautiful Mind guess |
| `fake.dizzy` | بیداری نمایشی: این بازیکن گیجه؛ انتخابش رو ثبت کن، اثری نداره ولی اگه توانایی‌اش محدوده یکی خرج می‌شه | step banner |
| `chip.noMafiaShot` | امشب شلیک نهایی داریم؛ مافیا بیدار می‌شن ولی شلیک ندارن. | neutral, mafia step |
| `chip.answerNotReal` | جواب واقعی نیست: کارآگاه گیجه، فقط «شهروند» نشون بده. | amber, Detective step |
| `chip.mayorDizzy` | شهردار گیجه: هر تصمیمی بگیره بی‌اثره و قدرتش می‌سوزه. | amber, Mayor call (eyes closed) |
| `line.finalShot` | شلیک نهایی بهش خورد | resolution |
| `line.finalShotSaved` | شلیک نهایی خورد، دکتر نجاتش داد | resolution |
| `line.finalShotShield` | سپر جان‌سخت شلیک نهایی رو گرفت | resolution |
| `line.finalShotVoid` | خوابگرد فدا شد؛ شلیک نهایی بی‌اثره | resolution |
| `line.dizziness` | با کارت گیجی انتخاب شد | resolution |
| `line.dizzyAnswer` | کارآگاه گیج بود؛ این جواب واقعی نبود | resolution |
| `outcome.dizzied` | امشب و فردا گیجه | resolution |

## Reported, not adapted
- **D11 against R19 ex. 6 and R21 ex. 3:** both examples are worded as if the engine counts each voter's hand.
  With counters only, God leaves the dizzy hand out himself (decision 1). Re-word the examples or reopen D11.
- **R20:** "when God confirms" and "once God publishes it" name two different moments; decision 3 treats them
  as one. Please re-word R20.
- **Architecture "Events":** the following deltas need amending there:
  - the shapes of `CardChoiceSet`, `CardPublished{returns?, reveals?}`, `NightStarted.insomnia` and
    `MayorCalled.spent`;
  - `Game.lastMoves`;
  - the `card` script step;
  - `VoteSheet.uncounted`.
- `scripts/checks/S6.sh` check 1 (the renamed `[A1]` title) and check 2 (the S7 keys) fail if S6 is
  re-verified, as `S4.sh` did after S6. Past steps' gate files are not changed here.
