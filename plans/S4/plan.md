# S4 plan — Night engine

## Summary
**What you get.** No new screen. The engine runs God's whole night: the script in night order with fake wakes
and their 5–9 s pauses (R29), valid targets and greyed tiles with reasons, the advisor chips of spec 6A, the
answer to give the Detective (Joker flip, Godfather), one simultaneous resolution with a reason on every line
(R4–R13, R25, R28), overrides that God can change before confirming, confirmation that applies deaths,
shields, uses, silence, purchase and the inquiry list, and the five morning items in order (F3).
**What you do.** Approve this plan and decisions 1–10; read the Persian table at the end (S11 copies it into
`fa.json`). After the build, read the `[R#]` test names in `plans/S4/verification.md`.
**Risky.** (1) Rules contradict each other on day numbers (decision 1). (2) Night 2+ needs a day in between;
the day is S6's, so S4 opens two thin doors (decision 7). (3) `verify.sh S4` runs the armed `screenshots`
check (build plus Chromium) although S4 has no screen: run it alone on 8 GB; S5 may run in parallel, so verify
S4 only when nothing else heavy runs.
**Decisions needed (my pick in bold).**
1. R2 ex. 1 and R25 ex. 1 say "night 2 → day 2", but R30 numbers intro night → day 1 → night 1 → day 2. **The
   engine applies silence and the Sleepwalker to "the day after this night" (night n is followed by day n+1 by
   default, day n with a full first night); tests say "the next morning/day".** rules.md wording to fix by you.
2. R13 ex. 5 (Final Shot) needs cards, which S4's out-of-scope gives to S7. **S7 writes that `[R13]` test.**
3. On a Sleepwalker night, voided mafia-side inputs **spend no use** (Joker mark, Dr. Lecter self-save): R29
   "any input changes no outcome", whose only exception is a dizzy player (R19). (Alternative: they spend.)
4. A bought Godfather is a Simple mafia "in every respect" (R12): **no Bodyguard redirect, and a Joker mark on
   him flips the answer like on any mafia.**
5. Dr. Lecter's save on the Bodyguard against a direct Professional shot: **he lives, shield stays whole** (as
   R6 for the Doctor's save). (Alternative: shield breaks anyway.)
6. Overrides: **death ↔ life, shield breaks ↔ holds, silence / purchase / inquiry on ↔ off, only on computed
   lines; the Detective's answer is not overridable (already given by gesture).**
7. **`startNight` also runs from the `day` phase (night n+1) and `startDay` also runs from the `morning`
   phase; S6 adds the day-end guards and settles `NightCalled`.** `firstNight: 'full'` starts night 1 from
   dealing; `introDay` stays `notYet` (S6).
8. Manual dealing with a full first night: **night 1 = the registration steps, then the action steps** (S3
   decision 4). **`registerRole{simpleMafia}` is accepted even if no Simple mafia is in the list** (tapping
   "mafia" on the mafia step; S3 open point); `registrationIssues` already reports any leftover.
9. **Morning items are published strictly in order; `startDay` does not wait for them** (advice never blocks).
10. **One pause per step is drawn in `NightStarted`** (a step can turn fake mid-night after the Sleepwalker
    step); **`confirmNight` is refused until every step is walked.**

## Prerequisites and traced facts (re-checked 2026-12-18)
- Repo at `b33c532`, clean. `plans/S3/verification.md`: `**Verifier:** PASS`, `**Human check:** done` → V(S3).
- `npx vitest run tests/engine` → 7 files, 46 tests passed; JUnit at `reports/vitest.xml`.
- T7: armed = `integrity toolchain offline screenshots strings-static strings-rendered rules-coverage`. S4 arms
  nothing. T11: `lib.mjs` `testCases()` uses `classname + " " + name`; every R# on S4's and S3's Rules lines
  needs a passed `[R#]` case.
- Engine today: `NOT_YET_COMMANDS` holds the night and morning commands; `evolve` throws on night events
  after `NightStepAdvanced`; `ScriptStep` has only intro kinds; `Phase` lacks `morning`; `roles.ts` has the
  passives `finalSay`, `readsCitizen`, `mafiaShotShield`, `redirectFromGodfather`, `professionalShield`.
- `[UX14]` in `tests/engine/purity.test.ts` scans `key: '…'` literals against three `ENGINE_KEYS` groups. T8 holds.

**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/` — no gate changes (`scripts/checks/S4.sh` is new and always allowed).

## Files and interfaces (`src/engine/`, pure, no role-id literals in `night/`)
- `night/abilities.ts`: `holderOf(state, roleId)`, `isActive(player)` (alive at night start and not bought),
  `activePassive(state, player, passive, roles)`, `usesLeft(player, action)` (`uses` keys: `self`, `inquiry`,
  `silence`, `buy`, `sacrifice`, `markCitizen`, `markMafia`), `isPublicDead(state, roleId)` (holder dead and
  role in `publicRoles` or any `inquiryLists`). Every selector takes `roles = ROLES` as last parameter.
- `night/script.ts`: `nightScript(state, roles?)`: for each `settings.nightOrder` slot: `'mafia'` → team step
  while any mafia-side player lives; a dealt role with a night step → `role` step unless `isPublicDead`. Static
  fake reasons: `dead`, `noUses`, `abilitySold`. `stepStatus(state, i, roles?)` adds `sleepwalkerNight` to
  mafia-side steps once a real Sleepwalker step holds `option: 'use'`. `stepKey(i, step)` = `<i>:<roleId|mafia
  |introMafia|introRole>`. Pauses: `5000 + ⌊random × 4001⌋` per step.
- `night/advise.ts`: `advise(state, i, roles?) → { key, fake, pauseMs, tiles: { playerId, disabled?, chips }[],
  notes: Chip[], answer?: 'mafia'|'citizen' }`; `Chip = Reason & { tone: 'neutral'|'amber' }`. Targets from
  `action.targets` (mafia step: living citizen-side); not-offered players are absent; disabled tiles carry
  `selfSaveUsed`, `citizenMarkUsed`, `mafiaMarkUsed`. Fake step: every living player, nothing disabled.
  Chips and tones as in the Persian table; `answer` from `detectiveAnswer(state, target, roles?)`.
- `night/resolve.ts`: `resolveNight(state, roles?) → { lines: Line[], raw: Line[], effects: NightEffects }`;
  `Line = { key: LineKey, subject: PlayerId, outcome: Outcome, reason: Reason }`, keys `death:<id>`,
  `shield:<id>`, `silence:<id>`, `purchase:<id>`, `inquiry:<id>`, `answer:<id>`. Simultaneous, switching on
  `action.kind` and passives only. Inquiry list = dealt roles of every dead player after tonight's (overridden)
  deaths, fixed role order. Deaths listed in seat order.
- `night/morning.ts`: `morningItems(state) → { item, players?, roles? }[]`: `end`, `dead` (ids, maybe empty),
  then `silenced`, `bought`, `inquiry` when present. Ids and roles only; never a cause.
- `night/decide.ts`: `planNight(state, command, env)`, called from `decide.ts` for `startNight` (n ≥ 1),
  `advanceStep`, `setNightInput`, `overrideOutcome`, `confirmNight`, `publishMorningItem`; `startDay` gains
  the `morning` phase. Inputs only on steps ≤ cursor, refused on intro steps; option `'use'` for `targets: 'none'`.
- `types.ts`: `Phase` + `morning`; `ScriptStep` + `{ kind: 'mafia', fake }`, `{ kind: 'role', roleId, fake }`;
  `Outcome = { key }`; `Line`; `NightRecord.confirmed?: { effects, lines }`.
- `events.ts`: `OutcomeOverridden{line, outcome, original: Line}`, `NightConfirmed{effects, lines: Line[]}`.
- `evolve.ts`: `NightStarted` resets `published.morning`; `NightInputSet`, `OutcomeOverridden`,
  `NightConfirmed` (alive, `shieldBroken`, `uses`, `silencedDay`, `bought`, `inquiryLists`, phase `morning`),
  `MorningItemPublished`, `Eliminated` (alive false only, for the R28 fixture; the `eliminate` command stays S6's).
- `commands.ts`: night and morning commands leave `NOT_YET_COMMANDS`. `registration.ts`/`decide.ts`:
  decision 8. `keys.ts`: groups `disabled`, `fake`, `chip`, `line`, `outcome` added; S4 refusals appended.
  Every key is written as a `key: '…'` literal (the `[UX14]` scan) and no key repeats across groups.

## Tests first (`tests/engine/night/*.test.ts`; helpers in `tests/fixtures/night.ts`)
Helpers (real commands, Persian names): `cast(roles[], patch?)` = manual dealing, every seat registered,
intro night walked, day 1 started; `night(g, inputs)` starts the next night, sets inputs by role id or
`mafia`, walks every step; `confirm(g)`; `toNextNight(g)` publishes the morning, starts the day;
`inject(g, type, payload)` appends one event (used only for `Eliminated`). Seen failing first.
- R2: `[R2] the Sleepwalker who sacrificed is in the next morning's dead list by id only, no role or cause` ·
  `[R2] 3 mafia and 4 citizens, the Sleepwalker sacrifices: 3 against 3 and winCheck says mafia`.
- R4: `[R4] mafia shoot the Professional, he shoots the Godfather, no Bodyguard: both die` · `[R4] mafia shoot
  the Doctor who saved himself: the Doctor lives` · `[R4] mafia shoot the Professional, he shoots an unsaved
  Dr. Lecter: both die` · `[R4] mafia shoot the Detective: his answer that night stands and is recorded`.
- R5: `[R5] mafia target C, Doctor saved C: C lives` · `[R5] mafia target C, Doctor saved D: C dies` ·
  `[R5] no shot: nobody dies from the mafia` · `[R5] the mafia step offers no mafia-side player`.
- R6: `[R6] whole shield, no save: the Die-hard lives, the shield breaks, the morning shows nothing` ·
  `[R6] broken shield, no save: the Die-hard dies` · `[R6] whole shield, Doctor saved him: lives, shield
  still whole` · `[R6] broken shield, Doctor saved him: lives`.
- R7: `[R7] self-save used: the Doctor's own tile is disabled "self-save already used"` · `[R7] P saved on
  night 1 is offered on night 2` · `[R7] Doctor saved mafia M, the Professional shoots M: M dies`.
- R8: `[R8] Professional shoots citizen C whom the Doctor saved: C lives, the Professional dies` ·
  `[R8] Professional shoots the Die-hard with a whole shield: unharmed, shield whole, the Professional dies` ·
  `[R8] Professional shoots Simple mafia M, Dr. Lecter saved someone else: M dies`.
- R9: `[R9] Dr. Lecter saved M, the Professional shoots M: M lives` · `[R9] Lecter's self-save used: his own
  tile is disabled "self-save already used"` · `[R9] the Dr. Lecter step offers only living mafia-side players`.
- R10: `[R10] shot at the Godfather, Bodyguard alive and unsaved: Bodyguard dies, Godfather lives` · `[R10]
  shot at the Godfather, Lecter saved the Bodyguard: nobody dies` · `[R10] shot at the Godfather, Lecter saved
  the Godfather: Bodyguard dies, Godfather lives` · `[R10] direct shot, whole shield: the Bodyguard lives, the
  shield breaks` · `[R10] direct shot, broken shield, no save: the Bodyguard dies` · `[R10] Bodyguard dead, no
  Lecter save: the Godfather dies`.
- R11: `[R11] unmarked Simple mafia: answer "mafia"` · `[R11] the Godfather: answer "citizen"` · `[R11] Joker
  marked citizen C tonight: answer "mafia"` · `[R11] Joker marked M on night 2: answer about M on night 3 is
  "mafia"` · `[R11] Joker marks the Godfather: answer "citizen", mafia-side mark spent` · `[R11] citizen mark
  spent: citizen-side tiles disabled "citizen mark already used"` · `[R11] Joker marks himself: answer
  "citizen", mafia-side mark spent`.
- R12: `[R12] Seller buys the Doctor on night 3, the Doctor saves C that night: C lives` · `[R12] Doctor
  bought on night 3: night 4's Doctor step is a fake wake "ability sold" and its input has no effect` ·
  `[R12] Godfather bought on night 2: answer on night 3 is "mafia"` · `[R12] Godfather bought on night 2:
  answer on night 2 is "citizen"` · `[R12] Die-hard with a whole shield bought on night 2, shot on night 3
  unsaved: he dies` · `[R12] Bodyguard bought: a shot at the Godfather kills him unless Lecter saved him` ·
  `[R12] purchase used: the Seller's later step is a fake wake`.
- R13: `[R13] sacrifice: the mafia point at unsaved C, C lives` · `[R13] sacrifice: Lecter saved M, the
  Professional shoots M, M dies` · `[R13] sacrifice: Joker marked C, answer about C is "citizen"` · `[R13]
  sacrifice: the Bodyguard still takes the shot at the Godfather`.
- R25 (night): `[R25] the Psychiatrist step does not offer his own tile` · `[R25] both silences used: the
  Psychiatrist step is a fake wake`.
- R28: `[R28] inquiry on night 2 lists Godfather, Doctor, Professional, Simple citizen in fixed order, no
  names` · `[R28] a bought eliminated Doctor is listed as Doctor` · `[R28] the Die-hard asks and is killed
  that night: the list is still announced` · `[R28] both inquiries used: the Die-hard step is a fake wake`.
- R29: `[R29] Joker alive with both marks used: called as a fake wake` · `[R29] dead Doctor, no inquiry:
  called as a fake wake` · `[R29] dead Doctor listed by an inquiry: no Doctor step next night` · `[R29] no
  Seller in the setup: no Seller step on any night` · `[R29] a fake wake's pause is between 5 and 9 seconds`.
- Acceptance and decisions: `[A2] a role that reuses "save" under another id saves` (roles table passed in) ·
  `[R4] an override changes the confirmed effect and is logged with the original line` · `[R12] Seller buys
  the Godfather on night 2: "citizen" that night, "mafia" on night 3` · `[R29] one pause per step, all
  5000–9000 ms, same seed same pauses` · `[R13] sacrifice night: voided mafia-side inputs spend no use` ·
  `[R12] bought Godfather: no Bodyguard redirect` · `[R10] Lecter saved the Bodyguard against a direct shot:
  lives, shield whole` · `[R4] confirm is refused until every step is walked; inputs only on reached steps` ·
  `[R4] overrides: allowed outcomes per line; the answer line is refused` · `[R5] mafia step note: Godfather
  decides; dead or bought Godfather: mafia agree` · `[R6] mafia step chips for the Die-hard: whole, broken` ·
  `[R10] Professional step chips: citizen, Lecter-saved, Godfather with Bodyguard, first direct shot` ·
  `[R28] Die-hard step chip: inquiries left` · `[R29] morning items in order: end, dead in seat order,
  silenced, bought, inquiry; out of order is refused` · `[R30] full first night: night 1 has the action steps;
  manual adds the registration steps first` · `[R31] tapping a player as mafia registers Simple mafia even with
  none in the list` · `[A1] fold equals step-by-step evolve over three nights and days`.
- Updated S3 tests (not deleted): `[R30] automatic dealing …` expects `stepHasNoInput` for an intro input;
  `[R30] the introduction night starts only from dealing …` checks `introDay` for `notYet`; `[A1] night, day
  and card commands are refused with notYet` becomes `[A1] day and card commands are refused with notYet`;
  `[UX14] every reason key …` reads every `ENGINE_KEYS` group.
- No client receives anything new (views are S8), so no `[SECRECY:*]` case here. For S8: script, inputs,
  pauses, chips, lines, effects, uses, shields and `bought` are God-only; morning items carry ids and roles only.

## `scripts/checks/S4.sh` (same frame as `S3.sh`; toolchain already ran typecheck, lint, tests)
1. Every test title in "Tests first" above (the S4 ones and the four updated titles) is a passed `<testcase>`
   in `reports/vitest.xml` (literal list in the script).
2. `ENGINE_KEYS` (all groups) equals the key rows of `plans/S3/plan.md` ∪ `plans/S4/plan.md` (+
   `refusal.badCommand`); every S4 row has Persian text. Row pattern `` | `group.key` | text | where | ``.
3. No role-id string literal (any of `ROLE_IDS`, single or double quotes) in `src/engine/night/`.

## Persian strings (for `src/client/fa.json`, copied by S11; God console, night screens show roles)
| Key | Persian text | Shown |
|---|---|---|
| `refusal.stepNotReached` | هنوز به این مرحله نرسیدی. | toast, night step |
| `refusal.stepHasNoInput` | این مرحله انتخابی نداره؛ فقط بیدار می‌شن. | toast, intro night |
| `refusal.notATarget` | این بازیکن برای این نقش قابل انتخاب نیست. | toast |
| `refusal.tileDisabled` | این گزینه الان غیرفعاله. | toast |
| `refusal.stepsNotDone` | اول همهٔ مرحله‌های شب رو برو؛ {done} از {total} رفتی. | confirm night |
| `refusal.badOverride` | این نتیجه رو نمی‌شه این‌طوری عوض کرد. | resolution |
| `refusal.notNextItem` | اعلام‌های صبح به ترتیبه؛ اول قبلی رو اعلام کن. | morning panel |
| `disabled.selfSaveUsed` | نجات خودش رو قبلاً خرج کرده | grey tile |
| `disabled.citizenMarkUsed` | علامت روی شهروند رو قبلاً زده | grey tile |
| `disabled.mafiaMarkUsed` | علامت روی مافیا رو قبلاً زده | grey tile |
| `fake.dead` | بیداری نمایشی: صاحب این نقش بیرون رفته | step banner |
| `fake.noUses` | بیداری نمایشی: توانایی‌اش تموم شده | step banner |
| `fake.abilitySold` | بیداری نمایشی: توانایی‌اش فروخته شده | step banner |
| `fake.sleepwalkerNight` | بیداری نمایشی: خوابگرد خودش رو فدا کرده، مافیا امشب کاری نمی‌تونه بکنه | step banner |
| `chip.dieHardShieldWhole` | این شلیک رو زنده می‌مونه و خبردار نمی‌شه؛ سپرش می‌شکنه و شلیک بعدی می‌کشدش. | amber |
| `chip.dieHardShieldBroken` | سپری نمونده: می‌میره، مگه اینکه دکتر نجاتش داده باشه. | amber |
| `chip.bodyguardTakesShot` | تیر به محافظ می‌خوره و می‌میره؛ پدرخوانده زنده می‌مونه. | amber |
| `chip.bodyguardShieldWhole` | اولین شلیک مستقیم: زنده می‌مونه و سپرش می‌شکنه. | amber |
| `chip.professionalDiesOnCitizen` | حرفه‌ای می‌میره، حتی اگه دکتر این شهروند رو نجات داده باشه. | amber |
| `chip.lecterSavedTarget` | دکتر لکتر امشب این بازیکن رو نجات داده؛ شلیک اثری نداره. | amber |
| `chip.markNoEffectGodfather` | بی‌اثر: پدرخوانده خودش جواب شهروند می‌گیره؛ علامت مافیایی جوکر خرج می‌شه. | amber |
| `chip.mafiaCannotAct` | مافیا امشب نمی‌تونه کاری بکنه؛ مرحله‌هاشون بیداری نمایشیه. | amber, Sleepwalker step |
| `chip.answerMafia` | جوابی که می‌دی: مافیا | neutral, large |
| `chip.answerCitizen` | جوابی که می‌دی: شهروند | neutral, large |
| `chip.jokerFlipped` | جوکر امشب این بازیکن رو علامت زده؛ جواب برعکس شده. | neutral |
| `chip.inquiriesLeft` | استعلام ({left} از {total} مونده) | neutral, Die-hard step |
| `chip.godfatherDecides` | انتخاب آخر با پدرخوانده‌ست. | neutral, mafia step |
| `chip.mafiaAgree` | پدرخوانده نیست؛ مافیا با هم به توافق می‌رسن. | neutral, mafia step |
| `line.mafiaShot` | مافیا بهش شلیک کرد | resolution |
| `line.doctorSaved` | مافیا شلیک کرد، دکتر نجاتش داد | resolution |
| `line.mafiaVoid` | خوابگرد فدا شد؛ شلیک مافیا بی‌اثره | resolution |
| `line.dieHardShield` | سپر جان‌سخت شلیک مافیا رو گرفت | resolution |
| `line.professionalHitMafia` | حرفه‌ای به یه مافیا شلیک کرد | resolution |
| `line.professionalHitCitizen` | حرفه‌ای به یه شهروند شلیک کرد و خودش می‌میره | resolution |
| `line.lecterSaved` | حرفه‌ای شلیک کرد، دکتر لکتر نجاتش داد | resolution |
| `line.bodyguardTookShot` | محافظ تیر حرفه‌ای رو به جای پدرخوانده خورد | resolution |
| `line.bodyguardShield` | سپر محافظ شلیک مستقیم حرفه‌ای رو گرفت | resolution |
| `line.sacrifice` | خوابگرد خودش رو فدا کرد | resolution |
| `line.silence` | روانپزشک ساکتش کرد؛ روز بعد ساکته | resolution |
| `line.purchase` | فروشنده خریدش؛ از صبح دیگه توانایی‌ای نداره | resolution |
| `line.inquiry` | جان‌سخت استعلام خواست | resolution |
| `line.detectiveAnswer` | کارآگاه درباره‌اش پرسید | resolution |
| `outcome.dies` | می‌میره | resolution |
| `outcome.lives` | زنده می‌مونه | resolution |
| `outcome.shieldBreaks` | سپرش می‌شکنه | resolution |
| `outcome.shieldHolds` | سپرش سالم می‌مونه | resolution |
| `outcome.silenced` | ساکت می‌شه | resolution |
| `outcome.bought` | خریده می‌شه | resolution |
| `outcome.inquiryGiven` | صبح استعلام اعلام می‌شه | resolution |
| `outcome.none` | هیچی | resolution, override |
| `outcome.saysMafia` | جواب داده شد: مافیا | resolution |
| `outcome.saysCitizen` | جواب داده شد: شهروند | resolution |

## Reported, not adapted
- rules.md: R2 ex. 1 and R25 ex. 1 ("night 2 → day 2") contradict R30's numbering (decision 1).
- Implementation plan S4: acceptance "every example of R13" includes ex. 5 (Final Shot), which its out-of-scope
  gives to S7 (decision 2). R28 ex. 1 needs day eliminations (S6): S4 evolves `Eliminated` and the test injects
  that event; the `eliminate` command stays `notYet`.
- Architecture: `NightCalled` and `NightStarted` both exist with no stated split (decision 7, S6 settles).
  Schema deltas to amend: `OutcomeOverridden` gains `original` (S4 acceptance asks for it), `NightConfirmed.lines`
  are `Line[]`, `Phase` gains `morning`, `NightRecord.confirmed`, new `ScriptStep` kinds, `ENGINE_KEYS` groups.
- Renaming S3's `[A1] night, day and card commands …` test means `scripts/checks/S3.sh` check 1 would fail if
  `verify.sh S3` were run again; it is a past step's check and is not changed here (gate file).
- S3 open point "`startDay` from the intro night is not guarded against an unwalked script" is not taken up.
