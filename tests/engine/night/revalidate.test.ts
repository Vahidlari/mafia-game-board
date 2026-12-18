// S4 fix round 1: a stored input counts only while it is still valid (a step can stop being a fake wake when
// God takes back the Sleepwalker's sacrifice), and the Detective's answer is recorded as given.
import { expect, test } from 'vitest';
import { advise, resolveNight, type RoleId } from '../../../src/engine/index.ts';
import { cmd, more } from '../../fixtures/engine.ts';
import { ALL, cast, confirm, fullNight, keyOf, player, stepIndex, walkTo, type G } from '../../fixtures/night.ts';

// ALL: p1 Godfather, p2 Dr. Lecter, p3 Joker, p4 Bodyguard, p5 Simple mafia, p6 Doctor, p7 Detective,
// p8 Professional, p9 Die-hard, p10 Psychiatrist, p11 Seller, p12 Sleepwalker, p13 Mayor, p14 to p16 citizens.

const set = (g: G, slot: RoleId | 'mafia', choice: { target: string | null; option?: string }) =>
  more(g, [cmd('setNightInput', { step: keyOf(g.state, slot), choice })]);
const noSacrifice = (g: G) => set(g, 'sleepwalker', { target: null });
const walkRest = (g: G) => {
  let s = g;
  while ((s.state.night?.cursor ?? 0) < (s.state.night?.steps.length ?? 0)) s = more(s, [cmd('advanceStep', {})]);
  return s;
};

test('[R5] sacrifice taken back after the mafia pointed at a mafia-side player: the stale target is not shot', () => {
  const n = walkTo(cast(ALL), 'mafia', { sleepwalker: 'use', mafia: 'p5' });
  const back = walkRest(noSacrifice(n));
  const r = resolveNight(back.state);
  expect(r.effects.deaths).toEqual([]);
  expect(r.lines.find((l) => l.key === 'death:p5')).toBeUndefined();
  expect(player(confirm(back), 'p5').alive).toBe(true);
});

test('[R11] citizen mark spent, a citizen marked on a sacrifice night that is taken back: no second citizen mark', () => {
  const g = fullNight(cast(ALL), { joker: 'p14' });
  expect(player(g, 'p3').uses).toEqual({ markCitizen: 1 });
  const n = walkTo(g, 'detective', { sleepwalker: 'use', joker: 'p15', detective: 'p15' });
  const back = walkRest(noSacrifice(n));
  const c = confirm(back);
  expect(player(c, 'p3').uses).toEqual({ markCitizen: 1 });
  expect(c.state.night?.confirmed?.effects.spentUses).toEqual([]);
});

test('[R9] self-save spent, a self-save set on a sacrifice night that is taken back: no second self-save', () => {
  const g = fullNight(cast(ALL), { drLecter: 'p2' });
  expect(player(g, 'p2').uses).toEqual({ self: 1 });
  const n = walkTo(g, 'professional', { sleepwalker: 'use', drLecter: 'p2', professional: 'p2' });
  const back = walkRest(noSacrifice(n));
  const r = resolveNight(back.state);
  expect(r.lines.find((l) => l.key === 'death:p2')).toMatchObject({ outcome: { key: 'dies' }, reason: { key: 'professionalHitMafia' } });
  const c = confirm(back);
  expect(player(c, 'p2').uses).toEqual({ self: 1 });
  expect(player(c, 'p2').alive).toBe(false);
});

test('[R11] the Joker\'s mark changed after the Detective\'s answer: the answer is recorded as given', () => {
  const n = walkTo(cast(ALL), 'detective', { joker: 'p14', detective: 'p14' });
  expect(advise(n.state, stepIndex(n.state, 'detective')).answer).toBe('mafia');
  const changed = walkRest(set(n, 'joker', { target: 'p15' }));
  expect(advise(changed.state, stepIndex(changed.state, 'detective')).answer).toBe('mafia');
  const c = confirm(changed);
  expect(c.state.night?.confirmed?.lines).toContainEqual({
    key: 'answer:p14',
    subject: 'p14',
    outcome: { key: 'saysMafia' },
    reason: { key: 'detectiveAnswer' },
  });
});

test('[R13] sacrifice set after the Detective\'s answer: the answer is recorded as given', () => {
  const n = walkTo(cast(ALL), 'detective', { joker: 'p14', detective: 'p14' });
  const changed = walkRest(set(n, 'sleepwalker', { target: null, option: 'use' }));
  const line = resolveNight(changed.state).lines.find((l) => l.key === 'answer:p14');
  expect(line?.outcome).toEqual({ key: 'saysMafia' });
  expect(confirm(changed).state.night?.confirmed?.lines).toContainEqual(line);
});
