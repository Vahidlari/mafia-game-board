# S3 plan — Engine foundation: state, setup, seating, dealing

## Summary
**What you get.** No new screen. The pure rules engine that every later step extends, in `src/engine/`: all
ids, the full game state, every event and command type of the architecture, role data as typed data, and
`decide` / `evolve` / `fold`. It already runs a game from "create" to "day 1": theme (locked at dealing), lobby,
setup with R32's refusals and warnings, seating by clockwise taps (R33), automatic dealing from a seed, or
manual registration of physical cards on the introduction night with God-only mismatch notes (R30, R31). Night
actions, day, cards and views come in S4, S6, S7, S8; their commands are refused with `notYet` until then.
**What you do.** Approve this plan and decisions 1–9; read the Persian strings at the end (S9 copies them into
`fa.json`). After the build, read the `[R30]`–`[R33]` test names in `plans/S3/verification.md`.
**Risky.** (1) Event shapes frozen here are extended by S4–S7; nothing is stored yet, so that is safe until a
real game is saved. (2) `verify.sh S3` also runs the armed `screenshots` check (Chromium build and shots) though
S3 touches no screen: slow, must run alone on 8 GB. (3) The purity lint has a gap (decision 1).
**Decisions needed (my pick in bold).**
1. **Add `eslint.config.js` to S3's owned paths** to also ban `globalThis` and `console` in `src/engine/`: a probe
   today shows `globalThis.Date.now()` and `console.log()` pass the current lint. (Alternative: only a grep in
   `S3.sh`, which S4–S7 would have to copy.)
2. **Mafia count = mafia-side entries in `roleList`**; `roleList` holds special roles and any Simple mafia;
   remaining seats are Simple citizens. `playerCount` = players in the lobby, written into `SetupConfirmed`, not
   editable. (The architecture's `Settings` has no mafia count; the UI's mafia stepper adds or removes Simple
   mafia.) Default `roleList` = spec 3's 12-player list (Godfather, Dr. Lecter, 2 Simple mafia, Doctor,
   Detective, Professional, Die-hard, Mayor, Psychiatrist).
3. R32 "far from a third" has no threshold: **warn when the mafia count differs from ⌊players ÷ 3⌋ by 2 or more**
   (2 of 12 warns, 3 or 5 of 12 do not). (Alternative: any difference.)
4. R31 puts registration in the introduction night, which does not exist when `firstNight` is `full` or
   `introDay`. **Then the registration steps come first in night 1 (S4 builds that script) and no later day
   starts until it matches; an intro day runs unregistered (nobody acts).** (Alternative: setup refuses manual
   dealing unless `firstNight = intro`, a refusal not in R32.)
5. Intro-night call order for roles without a night step (R30 example 2 calls the Godfather): **Godfather, then
   Bodyguard right after the mafia step (both "in 2"); the Mayor (a day role) last.**
6. Day 1 needs a command now (its R31 guard is S3's), but the day is S6's. **S3 implements `startDay{startSeat}`
   only from the introduction night: guard + `DayStarted` setting phase `day`, day 1, start seat; S6 extends it.**
7. "Release a claim" is undefined in the state. **`ClaimReleased` keeps the player, sets `hasPhone: false`; S8
   revokes the token, and any re-claim of that profile by a phone is S8's join logic.**
8. **Seat orders may be partial** (S9 may send one command per tap; undo = event undo); dealing is refused
   until every player is seated. After dealing, a seat order must hold every player.
9. **"Detective before Joker" is refused whenever the night order has it**, whether or not both are dealt.

## Prerequisites and traced facts (re-checked 2026-12-18)
- Repo at `277ee5e`, clean. `plans/S2/verification.md` holds `**Verifier:** PASS` and `**Human check:** done`
  → H(S2) met. No `src/engine/`, no `tests/engine/`; `tests/fixtures/games/` is empty.
- T7: armed now = `integrity toolchain offline screenshots strings-static strings-rendered`; S3 adds
  `rules-coverage`. Integrity reads `**Gate changes:**` from this plan at the base commit.
- T11 holds: `scripts/lib.mjs` `testCases()` uses `classname + " " + name`; skipped counts as failed.
- T8 holds: `tests/` and `fixtures/` paths are not product source, so Persian fixture names are fine; Persian in
  `src/engine/` fails `strings-static` (none planned: engine output is keys).
- Engine purity lint exists (`eslint.config.js` lines 109–146: `Date`, timers, `crypto`, `process`, DOM globals,
  `Math.random` incl. destructuring, every built-in module, `react`, `ws`, `qrcode`) plus the "imports nothing
  outside `src/engine/`" boundary. Gap probed with the ESLint API: `globalThis.Date.now()` and `console.log(1)`
  in `src/engine/x.ts` → no message (decision 1).
- `tsconfig.json`: `erasableSyntaxOnly` (no `enum`, `namespace`), `allowImportingTsExtensions`; Node 24 runs
  `.ts` directly (T1, S1). Vitest runs `tests/**/*.test.ts`, JUnit → `reports/vitest.xml`.
- `src/client/fa.json` exists with `refusal.*` keys (including `refusal.badCommand`, reused here). It is **not**
  in S3's owned paths: this plan holds the Persian table, `src/engine/keys.ts` exports the key list, and S9
  ("every engine reason and chip key used by these screens is in `fa.json`") copies the strings.
- `src/protocol/frames.ts`: `Ack.refused` is `{ key: RefusalKey }` with no params and a closed key list
  (reported below; S8's to widen).

**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`, `eslint.config.js` (decision 1: the engine
purity block only)

Gate changes: none (`scripts/checks/S3.sh` is new and `scripts/checks/armed` gains `rules-coverage`; both always
allowed). If decision 1 is declined, `eslint.config.js` leaves the owned paths and `S3.sh` check 3 carries it.

## Files and interfaces (`src/engine/`, erasable TypeScript, no Persian, no imports outside itself)
- `ids.ts`: `PlayerId`, `ProfileId` (strings), `RoleId` (14), `CardId` (6), `ThemeId` (`a|b|c`), `Side`;
  `ROLE_IDS`, `CARD_IDS` as `const` arrays (S5 checks content ids against them).
- `roles.ts` (A2): `ROLES: Record<RoleId, RoleData>`, `RoleData = { id, side, season: '1-3'|'4', nightStep:
  number|null, action: Action|null, passives, fixedOrder }`, `Action = { kind, uses: number|null, selfUses:
  number|null|'markMafia', targets: 'living'|'livingOthers'|'livingMafia'|'defendant'|'none' }`, kinds and
  passives exactly as architecture. Rows per "Role data points": Godfather `action null`, passives
  `readsCitizen, finalSay`; Bodyguard `redirectFromGodfather, professionalShield`; Die-hard `inquiry`, uses 2,
  targets `none`, `mafiaShotShield`; Sleepwalker `sacrifice`, 1, `none`; Mayor `mayor`, 1, `defendant`,
  `nightStep null`; "in 2" roles `nightStep null` (they wake with the mafia team). `DEFAULT_NIGHT_ORDER:
  NightSlot[]` with `NightSlot = RoleId | 'mafia'` (1 Sleepwalker, 2 `'mafia'`, 3 … 10 Die-hard; the card
  drawer stays the fixed first step, S7); `FIXED_ROLE_ORDER` (14, rules.md); `sideOf(roleId)`.
- `types.ts`: `Game { id, seq, theme, settings, phase, confirmed?: { warnings }, players, seats, deck, drawn,
  publicRoles, inquiryLists, night?, day?, timer?, published, winHint?, ended? }`, `Player`, `Settings`,
  `NightRecord`, `ScriptStep` (S3 kinds: `introMafia`, `introRole{roleId}`; S4 adds), `DayRecord { n, startSeat }`
  (S6 adds), `Published`, `Timer` — all per architecture plus the deltas reported below. `Phase` in S3: `lobby`,
  `dealt`, `night`, `day` (S4/S6 add more). `Reason = { key: string, params?: Record<string, string|number> }`.
- `events.ts`: payload type per event of the architecture table (every row, including night, day, card, end);
  envelope `{ seq, at, type, payload, commandId, actor }`, `actor = 'system' | \`god:${string}\``.
- `commands.ts`: `Command = { id, type, payload, actor }` union. S3 implements: `createGame{gameId, theme}`,
  `changeTheme`, `addPlayer{playerId, profile{profileId, name, avatar}, hasPhone}`, `removePlayer`,
  `releaseClaim`, `changeAvatar{playerId, avatar|null}`, `changeSettings{patch}`, `confirmSetup`,
  `setSeats{order}`, `moveSeat{playerId, toSeat}`, `deal`, `startNight` (from `dealt` only → intro night),
  `advanceStep`, `registerRole{playerId, roleId|null}`, `startDay{startSeat}` (decision 6). Declared, refused
  `notYet`: every other command for the night, morning, day, cards and `endGame`.
- `decide.ts`: `decide(state | null, command, env) → { ok: true, events } | { ok: false, refused: Reason }`;
  `env = { now: number, random: () => number }`; full envelopes (`seq` = state.seq + i, `at` = `env.now`).
  `evolve.ts`: `evolve(state | null, event) → Game` (no mutation). `fold.ts`: `fold(events)`.
- Rules in decide: `changeTheme` refused `themeLocked` once dealt (UX13); lobby and settings changes refused
  `dealtAlready` after dealing and drop `confirmed` before it; `addPlayer` refuses `nameTaken` (same name, case
  and spaces trimmed) and `profileInGame`; `changeSettings` checks shape (`badCommand`: cards ⊆ `CARD_IDS`,
  night order a permutation of `DEFAULT_NIGHT_ORDER`, timers positive integers, no `playerCount`);
  `confirmSetup` refused with the first refusal of `validateSetup`, else `SetupConfirmed{settings + playerCount,
  warnings}`; `deal` needs `confirmed` (`setupNotConfirmed`), all seated (`seatsIncomplete{seated, total}`) and
  still-valid setup; auto → `RolesDealt{assignments}` (Fisher–Yates of `dealList` with `env.random`, given to
  seats in order) then `DeckShuffled{order}` (enabled cards; `[]` when the deck is off); manual → only
  `DeckShuffled`. `registerRole` (manual only, `notManual`; role must be in the deal list, `roleNotInGame`) any
  time after dealing; `null` clears the entry. `startDay` from the intro night refused `registrationMismatch`
  while issues exist.
- `setup.ts`: `validateSetup(state, settings?) → { refusals: Reason[], warnings: Reason[] }` in the order
  players 6–20, no mafia, mafia ≥ citizens, special role twice, more roles than players, Detective before Joker;
  warnings `mafiaSuggestion{suggested, players}` (decision 3), Bodyguard w/o Godfather, Joker w/o Detective,
  Dr. Lecter w/o Professional; `suggestedMafia(n) = ⌊n ÷ 3⌋`; `dealList(settings, n)`.
- `seating.ts`: `moveSeat(order, playerId, toSeat)` (players between shift by one). `Player.seat` = index + 1.
- `registration.ts`: `roleOf(state, playerId)` (manual: unregistered = Simple citizen); `registrationIssues(state)
  → Reason[]`: `mafiaCount{have, want}`, `roleTapped{role, count}` (count ≥ 2), `roleMissing{role}`; empty ⇔
  registered multiset equals the deal list.
- `intro.ts`: `introScript(state)`: auto → `[introMafia]`; manual → `introMafia`, then each dealt special role
  (decision 5 order). `NightStarted{n: 0, script, fakeWakePausesMs: []}`.
- `win.ts`: `winCheck(state) → Side | null` (citizen check first; null before dealing).
- `keys.ts`: `ENGINE_KEYS = { refusal: [...], warning: [...], registration: [...] }`. `index.ts` re-exports.
- `eslint.config.js` (decision 1): add `globalThis` and `console` to the engine's `no-restricted-globals`.

## Tests first (`tests/engine/`, helpers in `tests/fixtures/engine.ts`)
Helpers: Persian names (سارا، علی، مریم، رضا، نگار، امید، لیلا، حسین، پریسا، بهرام، شیما، کاوه، …),
`seeded(seed)` (mulberry32), `env(seed, now)`, `run(state, commands)` (decide + evolve, throws on refusal,
returns state and events), `lobby(n)`, `seatedGame(n, settingsPatch)`, `dealtGame(n, settingsPatch, seed)`.
Written and seen failing before the engine; S3.sh requires each name to pass.
- R30: `[R30] automatic dealing: the introduction night has one mafia step, no inputs, then day 1` ·
  `[R30] manual with Doctor, Detective and Godfather: mafia, then Godfather, Doctor, Detective` ·
  `[R30] after the introduction night nobody has died and no use is spent`.
- R31: `[R31] automatic dealing gives every seated player exactly one role, together the deal list` (engine half;
  frames are S8's) · `[R31] manual: 3 of 4 mafia tapped gives "mafia: 3 of 4" and day 1 is refused` ·
  `[R31] manual: Doctor tapped on P then Q is reported as tapped twice` · `[R31] manual: the registered role is
  the player's role` (engine half; the phone is S8's) · `[R31] manual: a correction after day 1 is a
  RoleRegistered event in the log` · `[R31] untapped players are Simple citizens, tapped mafia without a special
  role are Simple mafia`.
- R32 examples: `[R32] 8 players with 4 mafia is refused (mafia equal to citizens)` · `[R32] 12 players with 4
  mafia and only Simple roles is accepted` · `[R32] 12 players with 2 mafia is accepted with the warning
  "usually 4 mafia for 12 players"` · `[R32] Bodyguard without Godfather is accepted with a warning` · `[R32] 21
  players is refused`. Cases: `[R32] refused: no mafia` · `[R32] refused: 5 players` · `[R32] refused: a special
  role chosen twice` · `[R32] refused: more roles than players` · `[R32] refused: Detective before Joker in the
  night order` · `[R32] warning: Joker without Detective` · `[R32] warning: Dr. Lecter without Professional` ·
  `[R32] 6 and 20 players are accepted` · `[R32] 12 players with 3 or 5 mafia get no mafia-count warning`.
- R33: `[R33] tapping C, A, F, B, E, D makes C seat 1 and D seat 6` · `[R33] moving B from seat 4 to seat 2
  shifts the seats in between` (asserts `seats` and each `Player.seat`; S6's `speakingOrder` reads `seats`).
- Others: `[A1] fold equals step-by-step evolve for a 12-player lobby-to-deal game; folding twice is
  deep-equal` · `[A1] decide and evolve never mutate their input` (deep-frozen state) · `[A1] the same seed deals
  the same roles and deck; another seed deals differently` · `[A1] a refused command returns no events` ·
  `[A1] night, day and card commands are refused with notYet` · `[UX13] theme changes until dealing and is
  refused after` · `[UX3] a partial seat order is kept and dealing waits for every player` · `[UX8] a duplicate
  name or a second claim of one profile is refused` · `[UX8] releasing a claim keeps the player without a
  phone` · `[R32] a lobby or settings change after confirming needs a new confirm` · `[A2] roles.ts matches the
  Role data points table row by row` (literal copy of the table in the test) · `[A2] default night order and
  fixed role order match rules.md` · `[A8] lint: every src/engine file passes the purity rules` ·
  `[A8] lint: globalThis.Date and console in the engine fail` (inline code via `lintText`) · `[UX14] every
  reason key the engine can return is in ENGINE_KEYS` (scans `src/engine/**` for `key: '…'` literals) ·
  `winCheck basics: citizens first, mafia at equal or more, none before dealing` (R1 examples are S6's, D4).

## `scripts/checks/S3.sh`
`set -uo pipefail`, repo root, `. scripts/env.sh`, collect failures, exit 1 on any (toolchain already ran
typecheck, lint and tests):
1. Every test name listed in "Tests first" matches a passed `<testcase>` in `reports/vitest.xml`.
2. `node` imports `src/engine/keys.ts`; each key appears in this plan's string table as `` `refusal.<k>` ``,
   `` `warning.<k>` `` or `` `registration.<k>` ``, and every table key is in `ENGINE_KEYS` (or is
   `refusal.badCommand`, already in `fa.json`).
3. `grep` under `src/engine/`: no `globalThis`, `console.`, `Math.random`, `Date`, `require(`, `import(`.
4. Nothing changed since the base commit in `eslint.config.js` outside the engine purity block (diff lines
   must only add names to that block's list).

## Persian strings (for `src/client/fa.json`, copied by S9; `{role}` gets the role's `name_fa`)
| Key | Persian text | Shown (God console) |
|---|---|---|
| `refusal.notYet` | این بخش هنوز ساخته نشده. | toast, until S4–S7 |
| `refusal.noGame` | هنوز بازی‌ای ساخته نشده. | toast |
| `refusal.gameExists` | یه بازی همین الان در جریانه. | toast, create game |
| `refusal.wrongPhase` | الان وقت این کار نیست. | toast |
| `refusal.themeLocked` | نقش‌ها پخش شدن؛ دیگه نمی‌شه تم رو عوض کرد. | theme picker after dealing |
| `refusal.dealtAlready` | نقش‌ها پخش شدن؛ دیگه نمی‌شه بازیکن یا تنظیمات رو عوض کرد. | lobby, setup |
| `refusal.nameTaken` | این نام گرفته شده | join, add player (UX9 text) |
| `refusal.profileInGame` | این پروفایل همین الان توی بازیه. | add player |
| `refusal.unknownPlayer` | این بازیکن توی بازی نیست. | toast |
| `refusal.setupNotConfirmed` | اول تنظیمات بازی رو تأیید کن. | deal button |
| `refusal.seatsIncomplete` | اول همه رو بنشون؛ {seated} از {total} نفر نشستن. | deal button |
| `refusal.notManual` | نقش‌ها خودکار پخش شدن؛ ثبت دستی لازم نیست. | registration |
| `refusal.roleNotInGame` | {role} توی این بازی نیست. | registration |
| `refusal.registrationMismatch` | نقش‌های ثبت‌شده با فهرست بازی جور نیست؛ اول درستش کن. | day 1 button |
| `refusal.noMafia` | بازی بی‌مافیا نمی‌شه؛ دست‌کم یه مافیا بذار. | setup |
| `refusal.mafiaNotFewer` | مافیا باید از شهروندها کمتر باشه؛ الان {mafia} مافیا و {citizens} شهروند داری. | setup |
| `refusal.roleTwice` | {role} دو بار انتخاب شده؛ هر نقش ویژه فقط یه بار. | setup |
| `refusal.tooManyRoles` | {roles} نقش انتخاب کردی ولی فقط {players} بازیکن داری. | setup |
| `refusal.tooFewPlayers` | دست‌کم {min} بازیکن لازمه؛ الان فقط {players} نفر هستن. | setup |
| `refusal.tooManyPlayers` | حداکثر {max} بازیکن؛ الان {players} نفر هستن. | setup |
| `refusal.detectiveBeforeJoker` | توی ترتیب شب، جوکر باید قبل از کارآگاه بیدار بشه. | setup |
| `warning.mafiaSuggestion` | معمولاً برای {players} بازیکن {suggested} تا مافیا می‌ذارن. | setup, amber |
| `warning.bodyguardWithoutGodfather` | محافظ هست ولی پدرخوانده نیست؛ کسی نیست که ازش محافظت کنه. | setup, amber |
| `warning.jokerWithoutDetective` | جوکر هست ولی کارآگاه نیست؛ علامت جوکر اثری نداره. | setup, amber |
| `warning.lecterWithoutProfessional` | دکتر لکتر هست ولی حرفه‌ای نیست؛ نجات لکتر اثری نداره. | setup, amber |
| `registration.mafiaCount` | مافیا: {have} از {want} | intro night chip |
| `registration.roleTapped` | {role} روی {count} نفر زده شده | intro night chip |
| `registration.roleMissing` | {role} هنوز ثبت نشده | intro night chip |

## Reported, not adapted
- Architecture "Protocol" `ack{ refused{ key } }` vs "Data and event schema" refusals `{ key, params }`; and
  `RefusalKey` is a closed list of six. S8 must widen the ack (S3 cannot edit `src/protocol/`).
- Schema deltas from the architecture sketch (approve, then the architecture should be amended): `nightOrder`
  holds `'mafia'` (the team step is no role); `action` may be `null` and `targets` may be `'none'`; `season` is
  `'1-3' | '4'`; `GameCreated` carries `gameId`; `Game` gains `seq` and `confirmed`.
- Decisions 4–7 fill gaps in rules.md R30/R31 and UX8; the implementation plan's S3 owned paths lack
  `eslint.config.js` (decision 1).
- R33 example 2's "speaking order follows" is tested here through `seats`; S6 should add an `[R33]`-free check
  that `speakingOrder` follows a moved seat.
- R31 examples 1 and 4 are about phones; S3 tests their engine half, S8 the frames (D4 names only R31 ex. 1).
