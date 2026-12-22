// R3 win check before the card, R16 the last-move deck, A1 properties of the card events.
import { expect, test } from 'vitest';
import {
  CARD_IDS,
  NOT_YET_COMMANDS,
  cardPending,
  decide,
  evolve,
  fold,
  nextCard,
  type Command,
  type Game,
  type RoleId,
} from '../../../src/engine/index.ts';
import { cmd, dealtGame, env, more } from '../../fixtures/engine.ts';
import { leave, toDefense, typesSince } from '../../fixtures/day.ts';
import { choose, draw, drawer, finishCard, outByVote, passNight, publish } from '../../fixtures/cards.ts';
import { ALL, BASE, alive, cast, castAuto, fullNight, player, tryCmd, type G } from '../../fixtures/night.ts';

// BASE: p1 Godfather, p2 Dr. Lecter, p3 Simple mafia, p4 Doctor, p5 Detective, p6 Professional, p7 Die-hard,
// p8 Psychiatrist, p9 and p10 Simple citizens. ALL: p1 Godfather, p2 Dr. Lecter, p3 Joker, p4 Bodyguard,
// p5 Simple mafia, p6 Doctor, p7 Detective, p8 Professional, p9 Die-hard, p10 Psychiatrist, p11 Seller,
// p12 Sleepwalker, p13 Mayor, p14-16 Simple citizens.
const C = 'simpleCitizen' as const;
const refused = (key: string) => ({ ok: false, refused: { key } });
const MAY: RoleId[] = [...BASE.slice(0, 9), 'mayor'];
/** 3 mafia, 4 citizens: p1 Godfather, p2 Dr. Lecter, p3 Simple mafia, p4 Doctor, p5 Detective, p6 and p7 citizens. */
const SEVEN: RoleId[] = ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective', C, C];
const counts = (s: Game) => {
  const living = s.players.filter((p) => p.alive && p.role);
  const mafia = living.filter((p) => ['godfather', 'drLecter', 'simpleMafia'].includes(p.role ?? '')).length;
  return [mafia, s.players.filter((p) => p.alive).length - mafia];
};

/** Day 1 of SEVEN with only Beautiful Mind in the deck; citizen p6 voted out: 3 against 3. */
const threeAgainstThree = () => outByVote(cast(SEVEN, { cards: ['beautifulMind'] }), 'p6');

test('[R3] 3 mafia, 4 citizens: a citizen voted out (3 against 3): the hint says mafia and no card is drawn yet', () => {
  const before = cast(SEVEN, { cards: ['beautifulMind'] });
  expect(counts(before.state)).toEqual([3, 4]);
  const g = threeAgainstThree();
  expect(counts(g.state)).toEqual([3, 3]);
  expect(g.state.winHint).toBe('mafia');
  expect(g.state.drawn).toEqual([]);
  expect(g.state.lastMoves).toEqual([]);
  expect(g.events.map((e) => e.type)).not.toContain('CardDrawn');
  // The card is still to come: the night waits for it.
  expect(cardPending(g.state)).toEqual({ key: 'cardPending' });
});

test('[R3] with the hint, God ends the game: no card is drawn', () => {
  const g = threeAgainstThree();
  // Ending the game is never blocked by the card (R3).
  const end = more(g, [cmd('endGame', {})]);
  expect(end.state.ended).toEqual({ winner: 'mafia' });
  expect(tryCmd(end, cmd('drawCard', { playerId: 'p6' }))).toEqual(refused('gameOver'));
  expect(end.state.drawn).toEqual([]);
  expect(end.events.map((e) => e.type)).not.toContain('CardDrawn');
});

test('[R3] with the hint, God continues: the drawer draws; a right Beautiful Mind guess brings him back, 3 against 4, the hint is gone', () => {
  const g = draw(threeAgainstThree());
  expect(g.events.at(-1)).toMatchObject({ type: 'CardDrawn', payload: { playerId: 'p6', card: 'beautifulMind' } });
  expect(g.state.winHint).toBe('mafia');
  const right = publish(choose(g, { target: 'p4', role: 'doctor' }));
  expect(alive(right, 'p6')).toBe(true);
  expect(counts(right.state)).toEqual([3, 4]);
  expect(right.state.winHint).toBeUndefined();
  expect(right.state.publicRoles).toEqual({ p4: 'doctor' });
});

test('[R16] deck of Insomnia and Final Shot: after one is drawn, the next draw can only be the other', () => {
  let g = fullNight(cast(BASE, { cards: ['insomnia', 'finalShot'] }), { mafia: null });
  expect(g.state.day?.n).toBe(2);
  const [first, second] = g.state.deck;
  expect(new Set(g.state.deck)).toEqual(new Set(['insomnia', 'finalShot']));
  g = draw(outByVote(g, 'p10'));
  expect(g.state.lastMoves).toEqual([{ day: 2, playerId: 'p10', card: first, published: false }]);
  expect(nextCard(g.state)).toBe(second);
  g = passNight(finishCard(g));
  expect(g.state.day?.n).toBe(3);
  g = draw(outByVote(g, 'p9'));
  expect(g.events.at(-1)).toMatchObject({ type: 'CardDrawn', payload: { playerId: 'p9', card: second } });
  expect(g.state.drawn).toEqual([first, second]);
  expect(nextCard(g.state)).toBeNull();
});

test('[R16] every enabled card drawn: a player voted out draws nothing', () => {
  let g = finishCard(draw(outByVote(cast(BASE, { cards: ['greenPath'] }), 'p10')));
  g = passNight(g);
  g = outByVote(g, 'p9');
  expect(tryCmd(g, cmd('drawCard', { playerId: 'p9' }))).toEqual(refused('deckEmpty'));
  expect(cardPending(g.state)).toBeNull();
  const n = more(g, [cmd('callNight', {})]);
  expect(n.state.phase).toBe('night');
  expect(n.state.night?.steps[0].kind).not.toBe('card');
});

test('[R16] the Mayor eliminates a defendant: that player draws a card', () => {
  const d = toDefense(cast(MAY, { cards: ['redCarpet'] }), ['p8', 'p9']);
  const m = more(d, [cmd('callMayor', { choice: { eliminate: 'p9' } })]);
  expect(m.state.day?.eliminated).toEqual({ playerId: 'p9', cause: 'mayor' });
  const g = draw(m);
  expect(g.events.at(-1)).toMatchObject({ type: 'CardDrawn', payload: { playerId: 'p9', card: 'redCarpet' } });
  // Only the day's eliminated player draws.
  expect(tryCmd(m, cmd('drawCard', { playerId: 'p8' }))).toEqual(refused('notATarget'));
});

test('[R16] a player who dies at night draws no card', () => {
  const g = fullNight(cast(BASE, { cards: ['greenPath'] }), { mafia: 'p9' });
  expect(alive(g, 'p9')).toBe(false);
  expect(g.state.day?.n).toBe(2);
  expect(tryCmd(g, cmd('drawCard', { playerId: 'p9' }))).toEqual(refused('noDrawer'));
  expect(cardPending(g.state)).toBeNull();
  // Nor does a player who leaves the table by day.
  const left = leave(g, 'p10');
  expect(tryCmd(left, cmd('drawCard', { playerId: 'p10' }))).toEqual(refused('noDrawer'));
  expect(more(left, [cmd('callNight', {})]).state.phase).toBe('night');
});

/** ALL with every card on: each day a citizen is voted out and the card is finished; nights pass quietly. */
function everyCardGame(): G {
  let g = cast(ALL);
  for (const id of ['p16', 'p15', 'p14', 'p13', 'p12', 'p11']) {
    g = finishCard(draw(outByVote(g, id)));
    g = passNight(g, { mafia: null });
  }
  return g;
}

test('[R16] a full game draws each enabled card at most once; with the deck off no card is ever drawn', () => {
  let g = everyCardGame();
  const cards = g.state.lastMoves.map((m) => m.card);
  expect(cards).toHaveLength(6);
  expect(new Set(cards)).toEqual(new Set(CARD_IDS));
  expect(g.state.drawn).toEqual(cards);
  expect(g.events.filter((e) => e.type === 'CardDrawn')).toHaveLength(6);
  g = outByVote(g, 'p10');
  expect(tryCmd(g, cmd('drawCard', { playerId: 'p10' }))).toEqual(refused('deckEmpty'));
  // Deck off.
  let off = cast(BASE, { cards: [] });
  expect(off.state.deck).toEqual([]);
  off = outByVote(off, 'p10');
  expect(tryCmd(off, cmd('drawCard', { playerId: 'p10' }))).toEqual(refused('deckEmpty'));
  off = passNight(off, { mafia: null });
  off = passNight(outByVote(off, 'p9'), { mafia: null });
  expect(off.events.map((e) => e.type)).not.toContain('CardDrawn');
  expect(off.state.lastMoves).toEqual([]);
});

test('[R16] the night waits for the day\'s card: drawn, its choice entered, Beautiful Mind published', () => {
  const out = outByVote(cast(BASE, { cards: ['beautifulMind'] }), 'p10');
  expect(tryCmd(out, cmd('callNight', {}))).toEqual(refused('cardPending'));
  const drawn = draw(out);
  expect(tryCmd(drawn, cmd('callNight', {}))).toEqual(refused('cardPending'));
  const chosen = choose(drawn, { target: 'p9', role: 'doctor' });
  expect(tryCmd(chosen, cmd('callNight', {}))).toEqual(refused('cardPending'));
  const done = publish(chosen);
  expect(cardPending(done.state)).toBeNull();
  expect(more(done, [cmd('callNight', {})]).state.phase).toBe('night');
  // A target card: drawn but no choice yet.
  const gp = draw(outByVote(cast(BASE, { cards: ['greenPath'] }), 'p10'));
  expect(tryCmd(gp, cmd('callNight', {}))).toEqual(refused('cardPending'));
  expect(more(choose(gp, { target: 'p9' }), [cmd('callNight', {})]).state.phase).toBe('night');
  // A night card needs only the draw.
  const fs = draw(outByVote(cast(BASE, { cards: ['finalShot'] }), 'p10'));
  expect(cardPending(fs.state)).toBeNull();
});

test('[R16] repeated card commands are refused; a choice may change until publishing', () => {
  const g = draw(outByVote(cast(BASE, { cards: ['beautifulMind', 'greenPath'] }), 'p10'));
  const card = g.state.lastMoves[0].card;
  expect(tryCmd(g, cmd('drawCard', { playerId: 'p10' }))).toEqual(refused('cardDrawn'));
  if (card === 'beautifulMind') {
    expect(tryCmd(g, cmd('publishCard', {}))).toEqual(refused('choiceFirst'));
    // Wrong guess first, then the right one: the last guess counts.
    const changed = choose(choose(g, { target: 'p9', role: 'doctor' }), { target: 'p4', role: 'doctor' });
    const done = publish(changed);
    expect(alive(done, 'p10')).toBe(true);
    expect(tryCmd(done, cmd('setCardChoice', { choice: { target: 'p9', role: 'doctor' } }))).toEqual(refused('cardPublished'));
    expect(tryCmd(done, cmd('publishCard', {}))).toEqual(refused('cardPublished'));
    // The drawer is back: still nobody draws again today.
    expect(tryCmd(done, cmd('drawCard', { playerId: 'p10' }))).toEqual(refused('cardDrawn'));
  } else {
    expect(tryCmd(g, cmd('setCardChoice', { choice: { target: 'p9', role: 'doctor' } }))).toEqual(refused('badCommand'));
    const changed = choose(choose(g, { target: 'p9' }), { target: 'p8' });
    expect(changed.state.lastMoves[0].choice).toEqual({ target: 'p8' });
    const done = publish(changed);
    expect(tryCmd(done, cmd('setCardChoice', { choice: { target: 'p7' } }))).toEqual(refused('cardPublished'));
  }
  // Choices name living players only; a night card needs no choice.
  expect(tryCmd(g, cmd('setCardChoice', { choice: { target: 'p10' } }))).toMatchObject({ ok: false });
  const fs = draw(outByVote(cast(BASE, { cards: ['finalShot'] }), 'p10'));
  expect(tryCmd(fs, cmd('setCardChoice', { choice: { target: 'p9' } }))).toEqual(refused('noChoiceNeeded'));
  expect(tryCmd(outByVote(cast(BASE), 'p10'), cmd('publishCard', {}))).toEqual(refused('noCard'));
  expect(tryCmd(outByVote(cast(BASE), 'p10'), cmd('setCardChoice', { choice: { target: 'p9' } }))).toEqual(refused('noCard'));
});

test('[A1] undoing CardDrawn and drawing again gives the same card from the same remaining deck', () => {
  // Automatic dealing: the only mode where the app draws (S25).
  const out = outByVote(castAuto(10, { roleList: BASE.filter((r) => r !== C), cards: ['greenPath', 'redCarpet', 'insomnia'] }), 'p10');
  const g = draw(out);
  const drawnEvent = g.events.at(-1);
  expect(drawnEvent?.type).toBe('CardDrawn');
  // Undo: the log without the last event.
  const undone = fold(g.events.slice(0, -1));
  expect(undone).toEqual(out.state);
  if (!undone) throw new Error('no state');
  for (const seed of [1, 2, 3]) {
    const r = decide(undone, cmd('drawCard', { playerId: 'p10' }), env(seed));
    expect(r.ok && r.events[0].payload).toEqual(drawnEvent?.payload);
  }
  const again = draw({ state: undone, events: g.events.slice(0, -1) });
  expect(again.state.drawn).toEqual(g.state.drawn);
  expect(nextCard(again.state)).toBe(nextCard(g.state));
  expect(again.state.deck).toEqual(out.state.deck);
});

test('[A1] fold equals step-by-step evolve over a game that plays every card', () => {
  const g = everyCardGame();
  let s: Game | null = null;
  for (const e of g.events) s = evolve(s, e);
  expect(fold(g.events)).toEqual(s);
  expect(fold(g.events)).toEqual(g.state);
  expect(g.events.map((e) => e.seq)).toEqual(g.events.map((_, i) => i));
  for (const t of ['CardDrawn', 'CardChoiceSet', 'CardPublished']) expect(g.events.map((e) => e.type)).toContain(t);
});

test('[A1] every declared command is implemented: none is refused with notYet', () => {
  expect([...NOT_YET_COMMANDS]).toEqual([]);
  const night = more(dealtGame(12), [cmd('startNight', {})]).state;
  for (const type of ['drawCard', 'setCardChoice', 'publishCard']) {
    const r = decide(night, { id: `n-${type}`, type, payload: {}, actor: 'god:test' } as unknown as Command, env());
    expect(r, type).toMatchObject({ ok: false });
    expect(r.ok ? null : r.refused.key, type).not.toBe('notYet');
  }
  // From the day the three card commands run end to end.
  const g = draw(outByVote(cast(BASE, { cards: ['greenPath'] }), 'p10'));
  const done = publish(choose(g, { target: 'p9' }));
  expect(typesSince(done, g.events.length - 1)).toEqual(['CardDrawn', 'CardChoiceSet', 'CardPublished']);
  expect(player(done, 'p10').alive).toBe(false);
  expect(drawer(done)).toBe('p10');
});

test('[R16] the lottery\'s eliminated player draws; undoing a right Beautiful Mind publish puts the drawer back out', () => {
  let g = toDefense(cast(BASE, { cards: ['beautifulMind'] }), ['p8', 'p9']);
  g = more(g, [cmd('openVote', { kind: 'elimination' }), cmd('setVoteCounts', { counts: { p8: 4, p9: 4 } }), cmd('applyVote', {})]);
  g = more(g, [cmd('pickLottery', { playerId: 'p9' })]);
  expect(g.state.day?.eliminated).toEqual({ playerId: 'p9', cause: 'lottery' });
  const p = publish(choose(draw(g), { target: 'p4', role: 'doctor' }));
  expect(alive(p, 'p9')).toBe(true);
  const undone = fold(p.events.slice(0, -1));
  expect(undone?.players.find((x) => x.id === 'p9')?.alive).toBe(false);
  expect(undone?.publicRoles).toEqual({});
  expect(undone && cardPending(undone)).toEqual({ key: 'cardPending' });
});
