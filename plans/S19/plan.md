# S19 plan — Day and night number in the views

## Summary
**What you get.** Nothing new on screen yet. Phones and the laptop now receive two numbers, so S14 can draw
«روز ۲» and «شب ۲» in the phone header and «صبح روز ۲» on the laptop's dawn screen. Both numbers are the same on
every phone and on the laptop: they are public and say nothing about any player or role.

**What you do.** Approve decisions 1 to 5. **Decision 3 changes a written rule:** today the architecture
("Audience filtering") and S8 decision 5 say that at night a phone gets only the phase, "nothing more". The
step needs the night number at night too (for «شب ۲» on the phone). It is fixed for the whole night, so it
cannot light up a phone while God calls roles. Please approve the change. The architecture line should then be
edited to "the phase and the night number" (a `/tweak`, not part of this step).

**Risky.** Low. The views are where a role leak would be, so the change is small and checked: the type check
allows exactly two new fields, every old test assertion must stay, and the God view is not touched.

**Decisions (my pick in bold).**
1. Names: **`dayNumber?: number` and `nightNumber?: number` at the top of both `PlayerView` and `PublicView`**;
   or a nested `numbers: { day, night }`. (`day` is already taken in `PublicView`.)
2. Which phase carries which: **night: `nightNumber` only; morning: both (`nightNumber` = the night just ended,
   `dayNumber` = the day this morning opens); day: `dayNumber` only; lobby, dealt and no game: neither**. Or
   both numbers in all three phases ("current, else the next one"). The pick is the minimum S14 needs.
3. The S8 test `[SECRECY:player] at night a player view is only the theme and the phase` asserts an exact
   shape. **Add `nightNumber` to the shape and keep the title** (`scripts/checks/S8.sh` names it word for word);
   or rename it and change `S8.sh` (a gate change; not wanted). See "Reported".
4. The public screen's existing `n` (theme B's board reads it): **keep it as it is**; `src/client/` is frozen in
   this step. Once S14 reads the new fields, a later step can drop `n`.
5. The introduction night: **`nightNumber: 0`, as the engine stores it**; S14 shows it as «شب معارفه».

**Persian strings:** none (S14 draws the numbers and adds the strings).

## Prerequisites and traced facts (checked 2026-12-20)
- `plans/S13/verification.md` exists; plan line 1 says "Latest implemented step: S13". S19's only dependency
  is met.
- **Numbers in the engine.** `NightStarted.n` = the previous night + 1; the introduction night is `n: 0`
  (`src/engine/decide.ts` startNight, `src/engine/night/decide.ts`). `DayStarted` sets `day.n` = previous
  day + 1 (`src/engine/evolve.ts`). So the day a morning opens is `(game.day?.n ?? 0) + 1`, *not* `night.n`:

  | First night setting | Sequence (phase: night, day) |
  |---|---|
  | `intro` (default, R30) | night 0 → day 1 → night 1 → morning (1, 2) → day 2 → night 2 → morning (2, 3) |
  | `full` | night 1 → morning (1, 1) → day 1 → night 2 → morning (2, 2) |
  | `introDay` | day 1 (no night yet) → night 1 → morning (1, 2) → day 2 |
- **Views today** (`src/views/`): `playerView` returns only `{kind, audience, theme, phase}` at night (unless
  ended) and has no number anywhere. `publicView` has one `n`: night → `night.n`, morning → `night.n`, day →
  `day.n` (and `day.n` again inside `day`). The God view gets the full `Game` and needs nothing.
- **View types are not in `src/protocol/`** (it only has `ViewFrame<V = unknown>`): `src/protocol/` does not change.
- **Client use.** `src/client/themes/b/public/Board.tsx` reads `view.n` by day; `Morning.tsx` and
  `player/Home.tsx` show «صبح» with no number (the open points in `plans/S10/` and `plans/S11/verification.md`).
- **Exact-shape assertions that the new field touches** (all night views):
  `tests/views/secrecy.test.ts` lines 91, 101, 102; `tests/protocol/game-secrecy.test.ts` line 134
  (`Object.keys(v).length === 4`) and 138; `tests/protocol/game-commands.test.ts` line 107 (restart mid-night,
  fixture `night`, public `n: 1`).
- **Leak helper.** `tests/helpers/leaks.ts` `SECRET_KEYS` matches whole keys; `dayNumber` and `nightNumber` are
  not in it, and the helper is not changed.
- **S8's rule on views** (`S8.sh` check 3: no `...state|game|night|day…`, `structuredClone`, `Object.assign`
  in `src/views/`) only runs in S8's verify; S19.sh repeats it.
- T7 (gate): integrity allows only the owned paths below, so "no file under `src/client/` changed" is already
  enforced and S19.sh does not repeat it. T11: the secrecy check needs passed `[SECRECY:*]` cases; it is armed.

**Owned paths:** `src/views/`, `src/protocol/`, `tests/views/`, `tests/protocol/`
(`src/protocol/` is listed by the plan; nothing in it is expected to change.)

No gate changes.

## Files and interfaces
- `src/views/types.ts`: add to `PlayerView` and to `PublicView`, with a doc comment each:
  - `dayNumber?: number`: by day the current day; in the morning the day it opens.
  - `nightNumber?: number`: at night the current night (0 = the introduction night); in the morning the night
    just ended.
  Update `PublicView.n`'s comment: kept for theme B's board; equals `nightNumber` at night and in the morning,
  `dayNumber` by day. No other type changes.
- `src/views/shared.ts`: `phaseNumbers(game: Game): { dayNumber?: number; nightNumber?: number }`, per the
  table in decision 2. It reads `game.phase`, `game.night?.n`, `game.day?.n` and nothing else. Fields are
  set one by one (no spread of a state record).
- `src/views/player.ts`: the night view becomes `{kind, audience, theme, phase:'night', nightNumber}`; the
  full view gets the same two fields from `phaseNumbers`, assigned field by field (also after End game, so
  an ended game keeps the numbers of its phase).
- `src/views/public.ts`: the night view and the full view get the two fields the same way; `n` is unchanged.
- `src/views/god.ts`, `join.ts`, `step.ts`, `index.ts`, `src/protocol/`: unchanged.

## Tests first (each seen failing before any `src/` change)
Rules line is "—", so there are no `R#` example tests. New file `tests/views/numbers.test.ts`, using
`viewFor` with the `ctx` of `secrecy.test.ts` and the fixtures `cast`, `night`, `confirm`, `toNextNight`,
`dealtGame`, `more`, `cmd`. Each test checks a joined phone (two different players, one of them mafia) and the
public view, and checks that a number is absent where decision 2 says so:
1. `[S19] default first night: night 0, day 1, night 1, the morning of night 1 and day 2, day 2, on every phone and the public screen`
2. `[S19] a full first night: night 1, the morning of night 1 and day 1, day 1, night 2`
3. `[S19] an introduction day: day 1 has no night number; night 1, then the morning of night 1 and day 2`
4. `[S19] the lobby, dealing and no game carry neither number; after End game by day the day number stays`
5. `[SECRECY:player] in every fixture state every phone and the public screen carry the same two numbers, only in the night, morning and day`
   — over every prefix of every fixture game (as in `secrecy.test.ts`). Expected values come from the events,
   not from the views code: by day, `dayNumber` = the count of `DayStarted`; in the morning, `dayNumber` = that
   count + 1 and `nightNumber` = the last `NightStarted.n`; at night, `nightNumber` = the last `NightStarted.n`.
   Values are non-negative integers.
6. `[SECRECY:player] at night every phone's view is the theme, the phase and the night number, and no God step of the night changes it`
   — night 1 of `cast(BASE)` walked step by step (inputs and `advanceStep`), and the manual introduction night
   with a registered role (`nightNumber: 0`): every phone's JSON is equal before and after each step.
7. `[SECRECY:public] at night the public view is the theme, the phase, n and the night number, and no God step of the night changes it`

Existing tests: only the exact shapes listed under prerequisites gain `nightNumber` (lines 91 and 102: `1`;
line 101: `0`; game-secrecy 138 and game-commands 107: `1`), and game-secrecy 134 becomes `=== 5` with its
comment "the theme, the phase and the night number". Titles stay. No other line in an existing test changes.

## `scripts/checks/S19.sh` (frame of `S13.sh`: `fails`, `fail`, `ok`, `report`; base = line 2 of `plans/ACTIVE`; the toolchain check already ran typecheck, lint and vitest into `reports/vitest.xml`)
1. **Planned titles passed.** Read `reports/vitest.xml` (decode as in `S8.sh`). Each of the 7 titles above,
   plus the 3 changed existing ones, is a passed testcase (name starts with the title):
   `[SECRECY:player] at night a player view is only the theme and the phase`,
   `[A3] during a whole night of God steps no phone gets a frame and the public screen gets only the night scene`,
   `[A6] restart mid-night: every client reconnects to the same view`. A missing or failed title fails.
2. **Only two new view fields.** Extract the field names of each `export type <X>View = { ... };` block from
   `src/views/types.ts` at the base commit (`git show`) and now. `PlayerView` and `PublicView` must each gain
   exactly `dayNumber` and `nightNumber`, typed `?: number`, and lose nothing; `GodView` and `JoinView` are
   unchanged; `RosterEntry`, `TimerView`, `MorningView` are unchanged.
3. **No assertion lost.** For each test file under `tests/views/` and `tests/protocol/` that exists at the base
   commit: from `git diff <base> -- <file>`, every removed non-blank, non-comment line must equal some added
   line after the added line is normalised (remove `, nightNumber: <digits>` and `, dayNumber: <digits>`,
   turn `length === 5` into `length === 4`); and the count of `expect(` in the file is not lower than at base.
4. **Views built field by field.** No line in `src/views/**/*.ts` matches S8's pattern
   `/\.\.\.(state|game|g|player|p|night|day|timer|published)\b|structuredClone\(|Object\.assign\(/`.
5. **God view untouched.** `git diff --name-only <base> -- src/views/god.ts src/views/join.ts src/views/step.ts
   tests/helpers` is empty (`tests/helpers` is outside the owned paths; listed for the reader, integrity also
   fails it).

End with `FAIL: S19 checks (n)` and exit 1, or `ok: S19 checks`.

## Persian strings
None. S14 adds the strings that draw these numbers (its plan's table).

## Reported, not adapted
1. **Architecture vs. this step.** `docs/architecture/architecture.md`, "Audience filtering", player view:
   "phase: shown as just `night` during the night, nothing more"; `plans/S8/plan.md` decision 5: "At night a
   phone's view is only `{theme, phase:'night'}`". S19's goal (the phone header «شب n» by night) needs the night
   number there. Precedence puts the architecture above this plan, so the build needs the user's approval
   (decision 3) and the architecture line should be updated by `/tweak`. Secrecy argument: the number is set by
   `NightStarted`, the same event that switches the phase, so no extra frame is sent during the night (test 6
   and the A3 protocol test check it).
2. **The step's acceptance contradicts itself.** "The secrecy tests pass unchanged" cannot hold for
   `[SECRECY:player] at night a player view is only the theme and the phase`, whose exact shape must gain
   `nightNumber`; the next acceptance line ("exact-shape assertions gain only the two new fields") allows it.
   The plan follows the second line. The test title becomes slightly out of date ("only the theme and the
   phase"); it is kept because `scripts/checks/S8.sh` names it.
3. **Morning numbers differ from `night.n`.** With the default introduction night, the morning after night 1
   opens day 2, so `dayNumber` ≠ `nightNumber` in the morning. S14 must use `dayNumber` for «صبح روز n», not `n`.
4. `PublicView.day.n` and `PublicView.n` now repeat `dayNumber` by day. Left for a later cleanup (decision 4).
