# S25 plan — Record physical last-move cards

## Summary
**What you get.** When you deal with paper cards («با کارت کاغذی»), the app no longer draws a last-move card by itself.
After a player is voted out, God's screen shows the cards still in the deck, each with its picture and name, under
«کارتی که … کشید رو بزن.». God taps the card the player took at the table. From there everything is as today: the card shows
on that player's phone, God enters the choice, God publishes. A wrong tap is taken back with the usual undo (press and
hold, because the player's phone has already shown the card). With automatic dealing nothing changes.
**What you do.** Approve decisions 1–6 (one yes covers all) and read the two new Persian strings. After updating, reload
God's page once: an old open page would still send the old "draw" and be refused.
**Risky.** (1) Most engine card tests play paper-card games, so the shared test helper has to name a card. In a trial copy
that left all but two earlier test bodies working as they are (decision 5). (2) Those tests then no longer exercise the
app's own draw, so this step adds tests for it. (3) Secrecy: the recorded card may reach only the drawer's phone and God
until it is published. Tests check every message sent.

**Decisions (my pick in bold).**
1. **Cards are listed in one fixed order, two rows of three, all visible without scrolling on a 390×844 phone.** Rejected:
   the shuffled deck order (cards would move around from game to game).
2. **One tap records, with no confirm button.** The step asks for this. The bottom button stays empty until a card is
   recorded; then it is «کارت رو اعلام کن», as today.
3. **The deck is still shuffled and logged with paper cards, but the order is not used.** Old saved games keep working, and
   undoing a paper deal relies on that log line.
4. **A card that is switched off or already drawn is refused with one new message (`cardNotOffered`).** A missing card
   with paper dealing, or a named card with automatic dealing, gets the existing «این دستور رو نشناختم.». God's screen
   can send none of these, so no further text is worth writing.
5. **Two earlier test bodies change, with titles and expected results kept.** `[A1] undoing CardDrawn and drawing again
   gives the same card…` moves to an automatic game, the only mode where the app draws. The paper-card Beautiful Mind game
   in `game-secrecy.test.ts` names its card. No assertion is removed or loosened.
6. **The event log keeps «کارت حرکت آخر کشیده شد» for both modes.** It is true for a paper card too.

## Prerequisites and traced facts (checked 2026-12-22, HEAD `3ab041c`)
- S7, S13, S23, S24 and S28 have `PASS` and `**Verifier:** PASS` in their `verification.md`. There is no `plans/ACTIVE`, and
  the tree is clean. Node is `v24.24.0`, Chromium-1259 and WebKit-2405 are installed, 12 GiB is free, and all eight global
  checks are armed.
- `rules.md` R16 and `ux-spec.md` F4 and UX15 already hold the new rule (commit `843cb71`). This step edits no document.
- `drawCard` (`src/engine/cards/decide.ts`) always takes `nextCard(state)`, whatever the dealing mode. The payload is
  `{ playerId }` in `commands.ts:51` and `protocol/game.ts:115`, and that schema is strict, so a `card` key is refused today.
- `state.deck` is the shuffled `settings.cards`, in both modes, and settings cannot change after dealing. So "switched on
  and not yet recorded" is `deck` minus `drawn`.
- `evolve` for `CardDrawn` already accepts any card. `cardPending` and `Over.tsx` only ask whether `nextCard` is null, which
  is right in both modes. None of them changes.
- The player view gives `card` only to the day's drawer; the public view gives it only once published. `src/views/` does
  not change and is not owned.
- `drawCard` and `CardDrawn` are already in `HOLD_COMMANDS` and `HOLD_EVENTS` (`god/undo.ts`).
- `cast()` in `tests/fixtures/night.ts` deals manually, and so does the `endRecap` builder.
- **Trial in a scratch copy** (engine and protocol change only; nothing in the repo was touched):
  - With no test change, 62 of 410 vitest cases failed.
  - With the `draw` helper naming `nextCard`, the new key in `keys.ts` and its string in `fa.json`, what failed was the
    `[A1] undoing…` case and the paper-card game in `game-secrecy.test.ts` (its 3 cases were skipped by the failed setup).
    406 passed.
  - With the six draws of `buildEndRecap` naming their cards, `build.ts` wrote all 22 fixture files byte for byte as
    committed. Typecheck was clean, and so was lint on the engine, protocol and fixture files.
- Every e2e, shots and review game that draws a card today uses automatic dealing (searched for `dealing` and `manual`), so
  none of them changes.

**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`, `src/protocol/`, `tests/protocol/`, `src/client/god/`,
`src/client/fa.json`, `tests/e2e/`, `tests/shots/`

No gate changes and no new npm dependency.

## Files and interfaces
- **Engine.**
  - `commands.ts`: `drawCard: { playerId: PlayerId; card?: CardId }`, with a comment: manual dealing only, required there.
  - `cards/deck.ts`: new `cardsLeft(state: Game): CardId[]`, the deck minus the drawn cards in `CARD_IDS` order. `nextCard`
    is unchanged.
  - `cards/decide.ts`: today's checks stay first and in the same order (`wrongPhase`, `badCommand` for the player id,
    `unknownPlayer`, `noDrawer`, `notATarget`, `cardDrawn`, `deckEmpty`). Then:
    - manual: a missing or unknown card is `badCommand`; a card not in `cardsLeft` is `cardNotOffered`; otherwise
      `CardDrawn { playerId, card }` with the named card;
    - automatic: any `card` key is `badCommand`; otherwise `nextCard`, as today.
  - `keys.ts`: `cardNotOffered` in `ENGINE_KEYS.refusal`, after `roleNotOffered`.
  - `events.ts`, `evolve.ts`, `types.ts`, `recap.ts` and `cards/{data,effects}.ts` are unchanged.
- **Protocol.** `drawCard: obj({ playerId: id, card: z.enum(CARDS).optional() })`.
- **God console.**
  - `day/LastMove.tsx`: only the branch before the draw changes. With `game.settings.dealing === 'manual'` and cards left it
    shows the narrator line, the prompt `god.card.record` (name in `<Name>`), and
    `<ul data-card-picker>` with one `<button data-card-pick={id}>` per `cardsLeft(game)` holding `<CardArt id={id} />`. A
    tap sends `drawCard { playerId: drawerId, card: id }`. There is no `draw-card` button in this mode. The automatic
    branch, the empty-deck line and everything after the draw stay as they are. No role is shown (UX6).
  - `god.css`: `.card-picks`, a grid of three equal columns. Each button is at least `--touch-god` high, with art of about
    56 px and the name at 15 px or more, centred, wrapping rather than cut. Logical properties only. The overrides are
    scoped to `.card-picks`, so the large card after the draw is unchanged.
- **Fixtures.**
  - `cards.ts`: `draw(g, card?)` names `card ?? nextCard(state)` in a manual game and sends no card in an automatic one.
  - `night.ts` or `cards.ts`: `castAuto(n, patch)`, an automatic game walked to day 1.
  - `games/build.ts`: the six `endRecap` draws name their card; `S25_FIXTURES = ['cardPick', 'cardPickLeft']` with a builder,
    the `fixtureFile` type and the two JSON files:
    - `cardPick`: 12 players, paper cards, all six cards on, p4 voted out on day 1, nothing recorded;
    - `cardPickLeft`: the same cast with Final Shot switched off, Green Path recorded on day 1, another player voted out on
      day 2, so four cards are offered.
- **Shots** (`tests/shots/`): `ctx.ts` takes the new fixture names. God states are `day-card-pick` in themes B, A and C and
  `day-card-pick-left` in B. `layout-s25.json` records for each: the card ids in order, each button's box, the smallest text
  size, whether every card is inside the viewport, any horizontal scroll, and the name's contrast (measured as `run.ts`
  already does).

## Tests first (each seen failing before the code, except 5, 6 and 8, which guard behaviour that must not move)
Engine, `tests/engine/cards/record.test.ts`:
1. `[R16] manual dealing: the drawer takes Red Carpet at the table, God records it, and that player's draw is Red Carpet`
   (Red Carpet is not the next card of the shuffled deck.)
2. `[R16] manual dealing: Insomnia recorded on day 2 is not offered on day 3 and recording it is refused`
3. `[R16] automatic dealing: a drawCard that names a card is refused and nothing is drawn`
4. `[R16] manual dealing: only cards switched on and not yet recorded are offered, in fixed order; a card switched off, an unknown card and no card at all are refused`
5. `[R16] automatic dealing: over a game the app draws the deck in its shuffled order, each card once, then the deck is empty`
6. `[R16] manual dealing: who may draw, one card a day, the empty deck and the waiting night are refused as with automatic dealing`
7. `[R16] manual dealing: undoing a recorded card offers it again and another card can be recorded`
8. `[A1] logs written before this step fold to the same state: endRecap, and a manual game whose card the app drew`

Protocol, `tests/protocol/record-card.test.ts` (real server, temporary `DATA_DIR`, every frame recorded):

9. `[A4] drawCard takes a known card id or none; an unknown card or an extra key is refused badCommand`
10. `[SECRECY:player] manual dealing: a recorded card reaches only the drawer's phone before publishing; no other phone frame holds the card or its id`
11. `[SECRECY:public] manual dealing: no public frame holds a recorded card before God publishes it, and undoing the record sends the laptop nothing about it`
12. `[SECRECY:player] a refused record (switched off, already recorded, named in an automatic game, or sent by a phone) sends no phone a new frame with a card`
13. `[R16] manual dealing: after a server restart the recorded card is still on the drawer's phone and is not offered again`

E2e, `@S25`, Chromium and WebKit, `tests/e2e/record-card.spec.ts` (helpers in `s25-helpers.ts`: `toDayManual`, which deals
manually and registers every role):

14. `[R16] manual dealing: God sees only the cards switched on, with art and name, and no draw button; one tap records the card and it shows on the drawer's phone while the laptop and another phone show nothing @S25`
15. `[UX15] a wrong tap is undone by holding undo: the cards are offered again, the drawer's phone drops the card, and another card can be recorded, chosen and published @S25`
16. `[R16] manual dealing on day 2: the card recorded on day 1 is not offered; when no card is left God sees «کارتی توی دسته نمونده» and can call the night @S25`
17. `[R16] automatic dealing: God sees the draw button and no card list, and the app draws @S25`

Edited existing tests: the two bodies in decision 5, and nothing else.

## New Persian strings
| Key | Persian text | Where shown |
|---|---|---|
| `god.card.record` | کارتی که {name} کشید رو بزن. | God, end of the day, paper cards: above the list of cards |
| `refusal.cardNotOffered` | این کارت توی دسته نیست یا قبلاً کشیده شده. | God, refusal line; only if a switched-off or used card is sent |

The first follows the paper-lottery line «هر کی کارت قرمز کشید رو بزن.». No existing string changes.

## `scripts/checks/S25.sh` (reads titles and strings from this plan, so it holds no Persian; each node block ends `|| fail "check crashed"`)
1. `npm run build`, then e2e `--grep "@S25|@S13|\[SECRECY:.*@S1[456]"`. Titles 14–17 pass in both browsers, and every
   earlier case that runs passes.
2. `reports/vitest.xml` holds titles 1–13, all passed, and every vitest title present at the base commit, all passed.
3. `fa.json`: exactly the two new keys with the table's text; every other key and value equals the base.
4. Fixtures: every fixture JSON file present at the base is byte for byte unchanged, and running the builders in memory
   gives the committed files, `cardPick` and `cardPickLeft` included.
5. Unchanged since the base: `src/engine/{events,evolve,types,recap}.ts`, `src/engine/{night,day}/`,
   `src/engine/cards/{data,effects}.ts`, `src/views/`, `src/server/`, `src/client/` except `god/` and `fa.json`, `content/`,
   `assets/`, `docs/design/`, `tests/views/`, `tests/review/`.
6. Existing files under `tests/engine/`, `tests/protocol/` and `tests/e2e/` are unchanged except
   `tests/engine/cards/deck.test.ts` and `tests/protocol/game-secrecy.test.ts`; in those two, no `expect(` line present at
   the base is missing.
7. `layout-s25.json`: all four states are present; the six cards (four in `-left`) are in `CARD_IDS` order, all inside
   390×844; every button is at least 56 px high, text at least 15 px, contrast at least 4.5:1, and there is no horizontal
   scroll.

## Order of work
Fixture helper and the two test edits → tests 1–13, seen failing where marked → engine, keys, strings, protocol →
`build.ts` and the two fixtures → e2e 14–17 → `LastMove.tsx`, `god.css` → shots → `scripts/checks/S25.sh` → verify.
The two strings go into `fa.json` together with the engine key, because an earlier test needs text for every key.

## Reported (no contradiction blocks the step)
- The rules, UX15, the architecture and the step agree. The architecture lists events, not command payloads, and
  `CardDrawn` keeps its shape, so `architecture.md` needs no edit.
- A paper-card game already in progress on the old version continues: cards the app drew stay drawn, and the next one is
  recorded by God.
