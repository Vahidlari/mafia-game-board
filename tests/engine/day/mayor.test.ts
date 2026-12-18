// R27 Mayor: the secret midday call, fake calls and the vote that waits for the call.
import { expect, test } from 'vitest';
import { mayorCall, type RoleId } from '../../../src/engine/index.ts';
import { cmd, more } from '../../fixtures/engine.ts';
import { leave, toDefense, typesSince, vote } from '../../fixtures/day.ts';
import { ALL, BASE, alive, cast, fullNight, player, tryCmd } from '../../fixtures/night.ts';

// MAY: BASE with the Mayor on p10. ALL: p1 Godfather, p2 Dr. Lecter, p3 Joker, p4 Bodyguard, p5 Simple mafia,
// p6 Doctor, p7 Detective, p8 Professional, p9 Die-hard, p10 Psychiatrist, p11 Seller, p12 Sleepwalker,
// p13 Mayor, p14-16 Simple citizens.
const MAY: RoleId[] = [...BASE.slice(0, 9), 'mayor'];
const refused = (key: string) => ({ ok: false, refused: { key } });
const call = { key: 'mayorCall', tone: 'neutral' };
const noEffect = { key: 'mayorNoEffect', tone: 'amber' };

test('[R27] P and Q in defense, Mayor unused, signals Q: Q is eliminated and no vote is held', () => {
  const d = toDefense(cast(MAY), ['p8', 'p9']);
  expect(mayorCall(d.state)).toEqual({ due: true, effective: true, chips: [call] });
  const m = more(d, [cmd('callMayor', { choice: { eliminate: 'p9' } })]);
  expect(typesSince(m, d.events.length)).toEqual(['MayorCalled', 'Eliminated']);
  expect(m.events.at(-2)?.payload).toEqual({ choice: { eliminate: 'p9' }, effective: true });
  expect(m.events.at(-1)?.payload).toEqual({ playerId: 'p9', cause: 'mayor' });
  expect(alive(m, 'p9')).toBe(false);
  expect(m.state.day?.eliminated).toEqual({ playerId: 'p9', cause: 'mayor' });
  expect(m.state.published.outcome).toEqual({ kind: 'mayorEliminated', playerId: 'p9' });
  expect(player(m, 'p10').uses.mayor).toBe(1);
  expect(tryCmd(m, cmd('openVote', { kind: 'elimination' }))).toEqual(refused('wrongStage'));
  // Only a defendant can be signalled.
  expect(tryCmd(d, cmd('callMayor', { choice: { eliminate: 'p1' } }))).toEqual(refused('notATarget'));
});

test('[R27] P and Q in defense, Mayor signals cancel: nobody is eliminated that day', () => {
  const d = toDefense(cast(MAY), ['p8', 'p9']);
  const m = more(d, [cmd('callMayor', { choice: 'cancel' })]);
  expect(typesSince(m, d.events.length)).toEqual(['MayorCalled']);
  expect(m.state.day?.stage).toBe('over');
  expect(m.state.published.outcome).toEqual({ kind: 'mayorCancel' });
  expect(m.state.players.every((p) => p.alive)).toBe(true);
  expect(tryCmd(m, cmd('openVote', { kind: 'elimination' }))).toEqual(refused('wrongStage'));
  // A pass spends nothing and the eyes-closed vote runs.
  const pass = more(d, [cmd('callMayor', { choice: 'pass' })]);
  expect(player(pass, 'p10').uses.mayor ?? 0).toBe(0);
  expect(vote(pass, { p8: 5, p9: 1 }).state.day?.eliminated).toEqual({ playerId: 'p8', cause: 'vote' });
  expect(tryCmd(pass, cmd('callMayor', { choice: 'cancel' }))).toEqual(refused('wrongStage'));
});

test('[R27] only P in defense: no Mayor call, the one-accused vote runs', () => {
  const d = toDefense(cast(MAY), ['p9']);
  expect(mayorCall(d.state)).toEqual({ due: false, effective: false, chips: [] });
  expect(tryCmd(d, cmd('callMayor', { choice: 'cancel' }))).toEqual(refused('wrongStage'));
  const o = more(d, [cmd('openVote', { kind: 'elimination' })]);
  expect(o.state.day?.vote).toMatchObject({ kind: 'elimination', visibility: 'open', accused: ['p9'] });
});

test('[R27] the Mayor in defense with P: the call is marked no effect', () => {
  const d = toDefense(cast(MAY), ['p9', 'p10']);
  expect(mayorCall(d.state)).toEqual({ due: true, effective: false, chips: [call, noEffect] });
  const m = more(d, [cmd('callMayor', { choice: { eliminate: 'p9' } })]);
  expect(typesSince(m, d.events.length)).toEqual(['MayorCalled']);
  expect(m.events.at(-1)?.payload).toEqual({ choice: { eliminate: 'p9' }, effective: false });
  expect(alive(m, 'p9')).toBe(true);
  expect(player(m, 'p10').uses.mayor ?? 0).toBe(0);
  expect(more(m, [cmd('openVote', { kind: 'elimination' })]).state.day?.vote?.accused).toEqual(['p9', 'p10']);
});

test('[R27] the Mayor dead, role not public, two in defense: the call is still made', () => {
  const g = fullNight(cast(MAY), { mafia: 'p10' });
  expect(alive(g, 'p10')).toBe(false);
  const d = toDefense(g, ['p8', 'p9']);
  expect(mayorCall(d.state)).toEqual({ due: true, effective: false, chips: [call, noEffect] });
  expect(tryCmd(d, cmd('openVote', { kind: 'elimination' }))).toEqual(refused('mayorFirst'));
  const m = more(d, [cmd('callMayor', { choice: 'cancel' })]);
  expect(m.state.day?.stage).toBe('defense');
  expect(m.state.published.outcome).toEqual({ kind: 'defense', players: ['p8', 'p9'] });
  expect(player(m, 'p10').uses.mayor ?? 0).toBe(0);
});

test('[R27] bought, used or dead Mayor: no effect; dead and public: no call; the vote waits for the call', () => {
  // Bought by the Seller.
  const bought = toDefense(fullNight(cast(ALL), { seller: 'p13' }), ['p14', 'p15']);
  expect(player(bought, 'p13').bought).toBe(true);
  expect(mayorCall(bought.state)).toMatchObject({ due: true, effective: false });
  // Used on day 1; called again on day 2.
  const day1 = more(toDefense(cast(MAY), ['p8', 'p9']), [cmd('callMayor', { choice: 'cancel' })]);
  const used = toDefense(fullNight(day1), ['p8', 'p9']);
  expect(mayorCall(used.state)).toMatchObject({ due: true, effective: false });
  // Dead: shot by the mafia.
  const dead = toDefense(fullNight(cast(MAY), { mafia: 'p10' }), ['p8', 'p9']);
  expect(mayorCall(dead.state)).toMatchObject({ due: true, effective: false });
  // Dead and public through an inquiry: no call, the vote runs at once.
  const pub = fullNight(cast(ALL), { mafia: 'p13', dieHard: 'use' });
  expect(pub.state.inquiryLists.at(-1)).toContain('mayor');
  const pd = toDefense(pub, ['p14', 'p15']);
  expect(mayorCall(pd.state)).toEqual({ due: false, effective: false, chips: [] });
  expect(more(pd, [cmd('openVote', { kind: 'elimination' })]).state.day?.vote?.kind).toBe('elimination');
  // The vote waits for a due call: opening and applying are refused until it is made.
  const wait = toDefense(cast(MAY), ['p8', 'p9']);
  expect(tryCmd(wait, cmd('openVote', { kind: 'elimination' }))).toEqual(refused('mayorFirst'));
  const after = more(wait, [cmd('callMayor', { choice: 'pass' }), cmd('openVote', { kind: 'elimination' })]);
  expect(after.state.day?.vote?.kind).toBe('elimination');
  // No Mayor in the game: no call.
  expect(mayorCall(toDefense(cast(BASE), ['p8', 'p9']).state)).toEqual({ due: false, effective: false, chips: [] });
});

test('[R27] a defendant who left cannot be signalled; with one living defendant left there is no call', () => {
  const g = leave(toDefense(cast(MAY), ['p7', 'p8', 'p9']), 'p9');
  expect(mayorCall(g.state).due).toBe(true);
  expect(tryCmd(g, cmd('callMayor', { choice: { eliminate: 'p9' } }))).toEqual(refused('notATarget'));
  const one = leave(toDefense(cast(MAY), ['p8', 'p9']), 'p9');
  expect(mayorCall(one.state)).toEqual({ due: false, effective: false, chips: [] });
  expect(more(one, [cmd('openVote', { kind: 'elimination' })]).state.day?.vote?.accused).toEqual(['p8']);
});
