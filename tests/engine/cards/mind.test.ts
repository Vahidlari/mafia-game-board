// R20 Beautiful Mind: the guess, its effect on publishing, the public role and the dropped night step.
import { expect, test } from 'vitest';
import { cardOffer, cardPending, isPublicDead, type RoleId } from '../../../src/engine/index.ts';
import { cmd, more } from '../../fixtures/engine.ts';
import { choose, draw, outByVote, publish } from '../../fixtures/cards.ts';
import { BASE, alive, cast, fullNight, player, stepIndex, tryCmd, type G } from '../../fixtures/night.ts';

// BASE: p1 Godfather, p2 Dr. Lecter, p3 Simple mafia, p4 Doctor, p5 Detective, p6 Professional, p7 Die-hard,
// p8 Psychiatrist, p9 and p10 Simple citizens.
const refused = (key: string) => ({ ok: false, refused: { key } });
/** Day 1 with only Beautiful Mind: `out` voted out and the card drawn. */
const mind = (out = 'p10', roles: RoleId[] = BASE): G => draw(outByVote(cast(roles, { cards: ['beautifulMind'] }), out));

test('[R20] citizen drawer D names P as the Detective and P is: on publishing, D is alive again and P\'s role is public', () => {
  const g = choose(mind(), { target: 'p5', role: 'detective' });
  // Nothing happens before God publishes.
  expect(alive(g, 'p10')).toBe(false);
  expect(g.state.publicRoles).toEqual({});
  expect(g.state.published.card).toBeUndefined();
  const p = publish(g);
  expect(p.events.at(-1)).toMatchObject({
    type: 'CardPublished',
    payload: { returns: 'p10', reveals: { playerId: 'p5', role: 'detective' } },
  });
  expect(alive(p, 'p10')).toBe(true);
  expect(p.state.publicRoles).toEqual({ p5: 'detective' });
  expect(p.state.published.card).toBe('beautifulMind');
  expect(p.state.lastMoves).toEqual([
    { day: 1, playerId: 'p10', card: 'beautifulMind', choice: { target: 'p5', role: 'detective' }, published: true },
  ]);
  // He returns with his role and uses.
  expect(player(p, 'p10').uses).toEqual({});
});

test('[R20] mafia drawer: only citizen-side roles are offered', () => {
  const m = mind('p3');
  expect(cardOffer(m.state)).toEqual({
    card: 'beautifulMind',
    drawer: 'p3',
    choice: 'guess',
    targets: ['p1', 'p2', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10'],
    roles: ['doctor', 'detective', 'professional', 'dieHard', 'psychiatrist', 'simpleCitizen'],
  });
  expect(tryCmd(m, cmd('setCardChoice', { choice: { target: 'p1', role: 'godfather' } }))).toEqual(refused('roleNotOffered'));
  // A citizen drawer may name any role in the game, Simple mafia included; never one not dealt.
  const c = mind();
  expect(cardOffer(c.state)?.roles).toEqual([
    'godfather',
    'drLecter',
    'simpleMafia',
    'doctor',
    'detective',
    'professional',
    'dieHard',
    'psychiatrist',
    'simpleCitizen',
  ]);
  expect(tryCmd(c, cmd('setCardChoice', { choice: { target: 'p1', role: 'mayor' } }))).toEqual(refused('roleNotOffered'));
  expect(tryCmd(c, cmd('setCardChoice', { choice: { target: 'p10', role: 'doctor' } }))).toEqual(refused('notATarget'));
  expect(tryCmd(c, cmd('setCardChoice', { choice: { target: 'p1' } }))).toEqual(refused('badCommand'));
});

test('[R20] D names P as Simple citizen and P is one: D returns and P is shown as Simple citizen', () => {
  const p = publish(choose(mind(), { target: 'p9', role: 'simpleCitizen' }));
  expect(alive(p, 'p10')).toBe(true);
  expect(p.state.publicRoles).toEqual({ p9: 'simpleCitizen' });
});

test('[R20] D names P as the Doctor and P is Simple mafia: D stays out and no role is shown', () => {
  const g = choose(mind(), { target: 'p3', role: 'doctor' });
  expect(tryCmd(g, cmd('callNight', {}))).toEqual(refused('cardPending'));
  const p = publish(g);
  expect(p.events.at(-1)).toMatchObject({ type: 'CardPublished', payload: {} });
  expect(p.events.at(-1)?.payload).toEqual({});
  expect(alive(p, 'p10')).toBe(false);
  expect(p.state.publicRoles).toEqual({});
  expect(cardPending(p.state)).toBeNull();
});

test('[R20] P revealed as the Doctor and later dead: the next night has no Doctor step', () => {
  let g = publish(choose(mind(), { target: 'p4', role: 'doctor' }));
  expect(g.state.publicRoles).toEqual({ p4: 'doctor' });
  g = fullNight(g, { mafia: 'p4' });
  expect(alive(g, 'p4')).toBe(false);
  expect(isPublicDead(g.state, 'doctor')).toBe(true);
  const n = more(g, [cmd('callNight', {})]);
  expect(stepIndex(n.state, 'doctor')).toBe(-1);
  // A revealed living role is still called.
  const alive2 = more(publish(choose(mind(), { target: 'p5', role: 'detective' })), [cmd('callNight', {})]);
  expect(stepIndex(alive2.state, 'detective')).toBeGreaterThan(-1);
});
