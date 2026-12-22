# S25 build notes

## Built
- Engine: `drawCard` takes `card` (`commands.ts`); `cardsLeft` in `cards/deck.ts`; the manual and automatic branches in
  `cards/decide.ts`, after today's checks; refusal key `cardNotOffered`. Events, `evolve`, types and views are unchanged.
- Protocol: `drawCard` accepts an optional known card id; any other key is still refused.
- God console: `day/LastMove.tsx` shows the card list with paper cards; `.card-picks` styles in `god.css`.
- `fa.json`: the two strings of the plan.
- Fixtures: `draw(g, card?)`, `castAuto`, the six named draws of `buildEndRecap`, `cardPick` and `cardPickLeft`. Every
  earlier fixture file came out of the builder byte for byte as committed.
- Tests: `tests/engine/cards/record.test.ts` (1-8), `tests/protocol/record-card.test.ts` (9-13),
  `tests/e2e/record-card.spec.ts` with `s25-helpers.ts` (14-17); the two planned edits in `deck.test.ts` and
  `game-secrecy.test.ts`.
- Shots: `tests/shots/states/cardPick.ts`, `layout-s25.json`. Checks: `scripts/checks/S25.sh`.

## Red first
`tests-red.txt`: the engine and protocol tests before the code, 10 failed and 3 passed. The three that passed are 5, 6 and
8, which the plan marks as guards of behaviour that must not move. The hashes in test 8 were taken from the engine before
any source change. The e2e tests 14-17 were
written after the panel, not before it as the plan's order says. To see them fail, the old `LastMove.tsx` was put back
for one Chromium run (output at the end of `tests-red.txt`), then the new file was restored unchanged and they passed again.

## Verify
`scripts/verify.sh S25`: `PASS: S25` (423 vitest tests, 275 shots, 56 e2e runs in Chromium and WebKit).

## Choices the plan left open
- Card names are 18 px (plan: 15 or more), because the theme B display font is small; the prompt line is 16 px.
- The gap between art and name is 12 px: in theme B a tall letter of the Dizziness card touched the art.
- `layout-s25.json` counts a card as visible only when it is also above the bottom bar, stricter than the plan.

## Fix round 1
After an undo the next card still showed the player picked for the undone card. `Over.tsx` now keys `LastMove` by the
drawn card, so the picks reset; title 15 covers it (failing run at the end of `tests-red.txt`).
