// S25, R16 with paper cards: the drawer takes a card at the table and God records which one. With automatic dealing
// the app draws, as before.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import {
  CARD_IDS,
  cardPending,
  cardsLeft,
  fold,
  nextCard,
  todaysDraw,
  type CardId,
  type Command,
  type GameEvent,
} from '../../../src/engine/index.ts';
import { choose, draw, drawer, finishCard, outByVote, passNight, publish } from '../../fixtures/cards.ts';
import { toDefense } from '../../fixtures/day.ts';
import { cmd, more } from '../../fixtures/engine.ts';
import { fixtureFile } from '../../fixtures/games/build.ts';
import { BASE, cast, castAuto, inject, tryCmd, type G } from '../../fixtures/night.ts';

// BASE: p1 Godfather, p2 Dr. Lecter, p3 Simple mafia, p4 Doctor, p5 Detective, p6 Professional, p7 Die-hard,
// p8 Psychiatrist, p9 and p10 Simple citizens.
const SPECIALS = BASE.filter((r) => r !== 'simpleCitizen');
const refused = (key: string) => ({ ok: false, refused: { key } });
const sha = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
/** decide on a drawCard with any payload, without applying it. */
const tryDraw = (g: G, payload: Record<string, unknown>) => tryCmd(g, cmd('drawCard', payload as never) as Command);

test('[R16] manual dealing: the drawer takes Red Carpet at the table, God records it, and that player\'s draw is Red Carpet', () => {
  const out = outByVote(cast(BASE), 'p10');
  // The shuffled order would give another card.
  expect(nextCard(out.state)).not.toBe('redCarpet');
  const g = more(out, [cmd('drawCard', { playerId: 'p10', card: 'redCarpet' })]);
  expect(g.events.at(-1)).toMatchObject({ type: 'CardDrawn', payload: { playerId: 'p10', card: 'redCarpet' } });
  expect(todaysDraw(g.state)).toEqual({ day: 1, playerId: 'p10', card: 'redCarpet', published: false });
  expect(g.state.drawn).toEqual(['redCarpet']);
  // From there as today: the choice, then publishing.
  const done = publish(choose(g, { target: 'p9' }));
  expect(todaysDraw(done.state)).toMatchObject({ card: 'redCarpet', choice: { target: 'p9' }, published: true });
  expect(cardPending(done.state)).toBeNull();
});

test('[R16] manual dealing: Insomnia recorded on day 2 is not offered on day 3 and recording it is refused', () => {
  let g = passNight(cast(BASE), { mafia: null });
  expect(g.state.day?.n).toBe(2);
  g = outByVote(g, 'p10');
  expect(cardsLeft(g.state)).toContain('insomnia');
  g = passNight(publish(draw(g, 'insomnia')));
  expect(g.state.day?.n).toBe(3);
  g = outByVote(g, 'p9');
  expect(cardsLeft(g.state)).toEqual(['greenPath', 'redCarpet', 'beautifulMind', 'dizziness', 'finalShot']);
  expect(tryDraw(g, { playerId: 'p9', card: 'insomnia' })).toEqual(refused('cardNotOffered'));
  expect(todaysDraw(draw(g, 'finalShot').state)?.card).toBe('finalShot');
});

test('[R16] automatic dealing: a drawCard that names a card is refused and nothing is drawn', () => {
  const g = outByVote(castAuto(10, { roleList: SPECIALS }), 'p10');
  const next = nextCard(g.state);
  // Any card key: the card the app would draw, another one, an unknown one, or an empty value.
  for (const card of [...CARD_IDS, 'sunset', '', null, undefined]) {
    expect(tryDraw(g, { playerId: 'p10', card }), String(card)).toEqual(refused('badCommand'));
  }
  expect(g.state.drawn).toEqual([]);
  expect(todaysDraw(draw(g).state)?.card).toBe(next);
});

test('[R16] manual dealing: only cards switched on and not yet recorded are offered, in fixed order; a card switched off, an unknown card and no card at all are refused', () => {
  let g = outByVote(cast(BASE, { cards: ['finalShot', 'insomnia', 'redCarpet', 'greenPath'] }), 'p10');
  expect(cardsLeft(g.state)).toEqual(['greenPath', 'redCarpet', 'insomnia', 'finalShot']);
  for (const card of ['beautifulMind', 'dizziness'] as CardId[]) {
    expect(tryDraw(g, { playerId: 'p10', card }), card).toEqual(refused('cardNotOffered'));
  }
  for (const card of ['sunset', 'toString', '', null, undefined, 1, ['greenPath']]) {
    expect(tryDraw(g, { playerId: 'p10', card }), String(card)).toEqual(refused('badCommand'));
  }
  expect(tryDraw(g, { playerId: 'p10' })).toEqual(refused('badCommand'));
  expect(g.state.drawn).toEqual([]);
  g = passNight(finishCard(draw(g, 'redCarpet')), { mafia: null });
  g = outByVote(g, 'p9');
  expect(cardsLeft(g.state)).toEqual(['greenPath', 'insomnia', 'finalShot']);
  expect(tryDraw(g, { playerId: 'p9', card: 'redCarpet' })).toEqual(refused('cardNotOffered'));
  // With the cards off nothing is offered.
  expect(cardsLeft(cast(BASE, { cards: [] }).state)).toEqual([]);
});

test('[R16] automatic dealing: over a game the app draws the deck in its shuffled order, each card once, then the deck is empty', () => {
  let g = castAuto(16, { roleList: SPECIALS });
  const deck = [...g.state.deck];
  expect([...deck].sort()).toEqual([...CARD_IDS].sort());
  const citizen = () => {
    const p = g.state.players.find((x) => x.alive && x.role === 'simpleCitizen');
    if (!p) throw new Error('no living simple citizen');
    return p.id;
  };
  for (const [i, card] of deck.entries()) {
    g = draw(outByVote(g, citizen()));
    expect(todaysDraw(g.state)?.card, `draw ${i + 1}`).toBe(card);
    g = passNight(finishCard(g), { mafia: null });
  }
  expect(g.state.drawn).toEqual(deck);
  g = outByVote(g, citizen());
  expect(tryDraw(g, { playerId: drawer(g) })).toEqual(refused('deckEmpty'));
  expect(cardPending(g.state)).toBeNull();
});

test('[R16] manual dealing: who may draw, one card a day, the empty deck and the waiting night are refused as with automatic dealing', () => {
  const card = 'greenPath' as const;
  const day = cast(BASE, { cards: ['greenPath', 'finalShot'] });
  expect(tryDraw(day, { playerId: 'p10', card })).toEqual(refused('noDrawer'));
  expect(tryDraw(toDefense(day, ['p10']), { playerId: 'p10', card })).toEqual(refused('noDrawer'));
  const out = outByVote(day, 'p10');
  expect(tryDraw(out, { playerId: 'p9', card })).toEqual(refused('notATarget'));
  expect(tryDraw(out, { playerId: 'p99', card })).toEqual(refused('unknownPlayer'));
  expect(tryDraw(out, { playerId: '', card })).toEqual(refused('badCommand'));
  // The night waits for the card, then for its choice.
  expect(tryCmd(out, cmd('callNight', {}))).toEqual(refused('cardPending'));
  const drawn = draw(out, card);
  expect(tryDraw(drawn, { playerId: 'p10', card: 'finalShot' })).toEqual(refused('cardDrawn'));
  expect(tryCmd(drawn, cmd('callNight', {}))).toEqual(refused('cardPending'));
  const night = more(publish(choose(drawn, { target: 'p9' })), [cmd('callNight', {})]);
  expect(night.state.phase).toBe('night');
  expect(tryDraw(night, { playerId: 'p10', card: 'finalShot' })).toEqual(refused('wrongPhase'));
  // The empty deck, with or without a card named: nobody draws and the night can be called.
  let empty = passNight(finishCard(draw(outByVote(cast(BASE, { cards: [card] }), 'p10'), card)), { mafia: null });
  empty = outByVote(empty, 'p9');
  expect(tryDraw(empty, { playerId: 'p9', card })).toEqual(refused('deckEmpty'));
  expect(tryDraw(empty, { playerId: 'p9' })).toEqual(refused('deckEmpty'));
  expect(cardPending(empty.state)).toBeNull();
  expect(more(empty, [cmd('callNight', {})]).state.phase).toBe('night');
});

test('[R16] manual dealing: undoing a recorded card offers it again and another card can be recorded', () => {
  const out = outByVote(cast(BASE), 'p10');
  const wrong = draw(out, 'greenPath');
  expect(cardsLeft(wrong.state)).not.toContain('greenPath');
  // Undo: the log without the last event.
  const events = wrong.events.slice(0, -1);
  const undone = fold(events);
  if (!undone) throw new Error('no state');
  expect(undone).toEqual(out.state);
  expect(cardsLeft(undone)).toEqual([...CARD_IDS]);
  const right = draw({ state: undone, events }, 'beautifulMind');
  expect(todaysDraw(right.state)?.card).toBe('beautifulMind');
  expect(right.state.drawn).toEqual(['beautifulMind']);
  expect(cardsLeft(right.state)).toContain('greenPath');
});

test('[A1] logs written before this step fold to the same state: endRecap, and a manual game whose card the app drew', () => {
  // The hashes were taken from the engine before this step (HEAD ce70250).
  const { events } = JSON.parse(readFileSync(fixtureFile('endRecap'), 'utf8')) as { events: GameEvent[] };
  expect(sha(fold(events))).toBe('0a29b9d0f110aeea5b08f7f08f7a1dd51c8a0979cf4c563b726899bba279005b');
  // The app drew the next card of the shuffled deck, also with paper cards.
  const out = outByVote(cast(BASE, { cards: ['greenPath', 'redCarpet', 'insomnia'] }), 'p10');
  expect(out.state.deck).toEqual(['insomnia', 'greenPath', 'redCarpet']);
  const old = inject(out, 'CardDrawn', { playerId: 'p10', card: 'insomnia' });
  const state = fold(old.events);
  expect(sha(state)).toBe('6df3baef434126c1fb74b7c234854ec10cecece0e95a14b77038873d3409866e');
  expect(state).toEqual(old.state);
  expect(state?.lastMoves).toEqual([{ day: 1, playerId: 'p10', card: 'insomnia', published: false }]);
});
