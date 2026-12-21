# S20 plan — Public view: last-move card only on the day it was published

## Summary
**What you get.** Nothing new on screen. The laptop's data now holds the last-move card only on the day God
published it. Today the public view keeps every published card for the rest of the game: from day 3 on the room
would still see day 2's card, also while today's drawer holds a new card God has not published yet. After this
step S14 can draw «کارت حرکت آخر» on the laptop without that mistake.

**What you do.** Approve decisions 1 to 5. Nothing blocks the build.

**Risky.** Low. One condition in `src/views/public.ts`. The change can only remove the card from the public view.
It never adds anything. The old view tests must stay byte for byte, and the engine, player view and God view are
not touched. One visible effect: the card no longer shows **in the morning** after its night. Today's code keeps
it there, but no screen draws it yet, so nobody loses anything.

**Decisions (my pick in bold).**
1. Which draw counts: **`todaysDraw(game)`, the engine selector the card commands already use** (exported via
   `src/engine/index.ts`); or `lastMoves.at(-1)` with `day === game.day.n`, as the step text says. Both give the
   same draw, because there is one draw per day and draws are appended in order.
2. Where the shown value comes from: **`game.published.card`, shown only while today's draw is published** (keeps
   the architecture line "only what sits in `state.published`"); or `todaysDraw(game).card`. Both hold the same
   value, because `evolve` `CardPublished` copies `last.card`.
3. Phases: **by day only, from the publish until the night starts (also after «شب» is called, stage `over`).
   Night and morning carry no card.** Or keep it through the next morning. The step text says absent in the morning.
4. After End game by day (the phase stays `day`): **the card stays if it was published that day**; or drop it on
   `ended`. S14's end scene decides whether to draw it.
5. Existing test files: **every file under `tests/views/` that exists at the base commit stays byte-identical**
   (S20.sh check 3). No existing view or protocol test reads the public `card`, so none needs a change.

**Persian strings:** none.

## Prerequisites and traced facts (checked 2026-12-21)
- HEAD `cc68cd1`. `docs/plan/implementation-plan.md` line 1: "Latest implemented step: S19".
  `plans/S19/verification.md`: `**Verifier:** PASS`, decisions approved. S20 depends only on S19 (plan table
  line 241). `plans/S14/` is untracked (S14's plan, waiting on this step). `plans/ACTIVE` does not exist yet.
  The build creates it with the base commit on line 2.
- **Engine (read only).** `CardDrawn` appends `{day: day.n, playerId, card, published: false}` to `lastMoves`.
  `CardPublished` sets the latest draw's `published: true` and `published.card = last.card`. `DayStarted` copies
  `published.card` into the new day's `published` (`src/engine/evolve.ts` lines 205-220, 316-330). Nothing ever
  clears it. `drawCard`, `setCardChoice` and `publishCard` are refused outside `phase === 'day'` and work only on
  `todaysDraw` (`src/engine/cards/decide.ts`). So a card is drawn and published only by day, at most once per day.
- **Public view today** (`src/views/public.ts` line 63): `if (game.published.card && (phase is day or morning))
  view.card = game.published.card`. The night view returns before this line, so it has no card. The bug: a card
  shown on a later day and in the next morning.
- **Player view** (`src/views/player.ts` line 31) already matches the draw to `game.day.n` and to `phase === 'day'`.
  It is out of scope and does not change.
- **Who reads the public `card`.** No file under `src/client/` reads it (grep `view.card`). In `tests/views/` and
  `tests/protocol/`, no test asserts the public `card`. `[R34] D is dizzy` (`secrecy.test.ts` line 172) compares
  two public views of the same state, so both lose the card together and the test still holds.
- Fixture `dayInsomnia.json` has one `CardPublished` followed by later states, so the fixture-wide test below
  also sees a stale card.
- **Gate.** Integrity allows only the owned paths, so "no file under `src/client/`, `src/engine/`,
  `src/protocol/` changed" is enforced already. The secrecy gate needs passing `[SECRECY:*]` tests; it is armed.
- **Architecture "Audience filtering"**, public view: "only what sits in `state.published`: … the published card".
  Decision 2 keeps that, and S20 only narrows when the card is shown. No contradiction.

**Owned paths:** `src/views/`, `tests/views/`

No gate changes.

## Files and interfaces
- `src/views/public.ts`: replace the card line with this rule. `view.card = game.published.card` only when
  `game.phase === 'day'`, `todaysDraw(game)?.published` is true and `game.published.card` is set. Import
  `todaysDraw` from `../engine/index.ts`. Add one comment line naming S20 and the reason (the engine keeps
  `published.card` for the whole game). Assign the field directly, never by spread.
- `src/views/types.ts`: only the doc comment on `PublicView.card` changes: "The card God published today; by day
  only (S20)." No field changes.
- `src/views/player.ts`, `god.ts`, `join.ts`, `step.ts`, `shared.ts`, `index.ts`: unchanged.

## Tests first
Rules line is "—", so there are no `R#` example tests. New file `tests/views/card.test.ts`, framed like
`numbers.test.ts`: the same `ctx`, `viewFor` only, `json()` round trip. It uses the fixtures `cast`, `BASE`,
`night`, `confirm`, `toNextNight` (`tests/fixtures/night.ts`), `outByVote`, `draw`, `choose`, `publish`,
`finishCard`, `passNight`, `drawnToday` (`tests/fixtures/cards.ts`) and `leave` (`tests/fixtures/day.ts`).

Scripted game `twoDays`: `cast(BASE, { cards: ['greenPath', 'redCarpet'] })` (both day cards with a target
choice and no night step). Day 1: `outByVote` p10, then `finishCard` (draw, choice, publish), then `passNight`.
Day 2: `outByVote` a living player who is neither the card's target nor the Mayor, then `draw` only, so the
draw is not published. The test reads which card came first with `drawnToday`. It never assumes the shuffle.

| # | Title | Before the change |
|---|---|---|
| 1 | `[S20] God publishes today's card: the public view shows it by day, also after the night is called` | passes (guard) |
| 2 | `[S20] the next day the public view no longer shows yesterday's card, before any draw today` | red |
| 3 | `[S20] today's draw is not yet published: the public view shows no card, neither today's nor yesterday's; after publishing it shows today's` | red |
| 4 | `[S20] the night and the morning after a published card carry no card` | red (morning) |
| 5 | `[S20] after End game on the day of a published card the public view still shows it` | passes (guard) |
| 6 | `[SECRECY:public] in every state the public view holds a card only by day while today's draw is published, and never the id of an unpublished draw` | red |

- Test 1: after `publish`, `card` equals `drawnToday`. It is still there after `callNight` while `phase` is still
  `day`. Two phones' views are the same before and after (the player view is unchanged).
- Test 5: after the day-1 publish, `leave` the citizens until `winHint` (as in `[R1]` in `secrecy.test.ts`),
  then `endGame`. `ended` is set and `card` is still day 1's card.
- Test 6 checks every prefix of every fixture game (as `fixtureStates()` in `secrecy.test.ts`) and every prefix
  of `twoDays`'s events (folded). For each state, `card` is present exactly when `phase === 'day'` and
  `todaysDraw(state)?.published`, and then it equals that draw's card. For every draw in `lastMoves` with
  `published: false`, its card id does not occur anywhere in `JSON.stringify(publicView(state))`. The test also
  asserts that it saw at least one state with a card and at least one state with an unpublished draw, so it
  cannot pass empty.

Tests 1 and 5 pass before the change. They guard decisions 3 and 4, and `tests-red.txt` records them as passing
before the code. The other four must be seen failing before any `src/` change. Existing tests: no change (decision 5).

## `scripts/checks/S20.sh`
Frame of `S19.sh`: `fails`, `fail`, `ok`, `report`. Base = line 2 of `plans/ACTIVE`. The toolchain check has
already run typecheck, lint and vitest into `reports/vitest.xml`.
1. **Planned titles passed.** The six titles above, as a literal list, are each a passed testcase. Use the same
   decoding and match as `S19.sh` (name starts with the title, or contains ` > <title>`). A missing title fails,
   and so does a failed or skipped one.
2. **No view type field changed.** For every `export type <X> = { ... };` block in `src/views/types.ts`, compare
   the base (`git show`) with now. Drop the comment lines. The remaining lines must be identical, and no block
   may be added or removed.
3. **Existing view tests unchanged.** `git diff --name-only <base> -- <each file in tests/views at base>` is empty.
4. **Only the public view changed in `src/views/`.** `git diff --name-only <base> -- src/views` lists only
   `src/views/public.ts` and `src/views/types.ts`, and no untracked file (`git ls-files -o --exclude-standard
   src/views`).
5. **Views built field by field.** No line in `src/views/**/*.ts` matches the S8 pattern
   `/\.\.\.(state|game|g|player|p|night|day|timer|published)\b|structuredClone\(|Object\.assign\(/`.
6. **The stale rule is gone.** `src/views/public.ts` does not contain `phase === 'morning'` on a line that sets
   `view.card`, and the line that sets `view.card` sits in a block that names `todaysDraw`. This is a grep on the
   five lines around each `view.card =`. Behaviour is still proven by tests 2 to 4 and 6.

End with `FAIL: S20 checks (n)` and exit 1, or `ok: S20 checks`.

## Persian strings
None. S14 draws the card on the laptop with `public.card.title` (its table).

## Reported, not adapted
1. **The step text names `lastMoves.at(-1)`.** Decision 1 uses the engine's `todaysDraw` instead. It returns the
   same draw (one draw per day, appended in day order) and is the selector the card commands use. If you want the
   literal text, pick the other option. The tests do not change.
2. **Morning change.** S8's view showed the published card in the morning too. The step drops it (decision 3).
   No screen reads it yet, so no screenshot changes.
3. **Engine record kept.** `Published.card` stays in the engine for the whole game (out of scope). God's view
   still receives it, and S17's recap may use it. A later cleanup could clear it on `NightStarted`. That would be
   an engine step, not this one.
4. **Architecture wording.** "Only what sits in `state.published`: … the published card" still holds, but it does
   not say "today's". A `/tweak` could add "today's, by day" next to S19's pending tweak of the same section.
