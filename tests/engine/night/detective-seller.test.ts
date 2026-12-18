// R11 Detective, Godfather and Joker; R12 Seller.
import { expect, test } from 'vitest';
import { advise, resolveNight, type RoleId } from '../../../src/engine/index.ts';
import { ALL, alive, cast, confirm, fullNight, night, player, stepIndex, toNextNight, walkTo, type G, type NightInputs } from '../../fixtures/night.ts';

// p1 Godfather, p2 Joker, p3 Simple mafia, p4 Doctor, p5 Detective, p6 Professional, p7 to p10 citizens.
const JK: RoleId[] = [
  'godfather',
  'joker',
  'simpleMafia',
  'doctor',
  'detective',
  'professional',
  'simpleCitizen',
  'simpleCitizen',
  'simpleCitizen',
  'simpleCitizen',
];

/** The answer God gives when the Detective points at `target` after these inputs. */
const answer = (g: G, target: string, inputs: NightInputs = {}) => {
  const n = walkTo(g, 'detective', { ...inputs, detective: target });
  return advise(n.state, stepIndex(n.state, 'detective')).answer;
};

test('[R11] unmarked Simple mafia: answer "mafia"', () => {
  const g = cast(JK);
  expect(answer(g, 'p3')).toBe('mafia');
  const n = walkTo(g, 'detective', { detective: 'p3' });
  const a = advise(n.state, stepIndex(n.state, 'detective'));
  expect(a.notes).toContainEqual({ key: 'answerMafia', tone: 'neutral' });
  expect(a.tiles.find((t) => t.playerId === 'p3')?.chips).toEqual([{ key: 'answerMafia', tone: 'neutral' }]);
});

test('[R11] the Godfather: answer "citizen"', () => {
  expect(answer(cast(JK), 'p1')).toBe('citizen');
});

test('[R11] Joker marked citizen C tonight: answer "mafia"', () => {
  const g = cast(JK);
  expect(answer(g, 'p7', { joker: 'p7' })).toBe('mafia');
  const n = walkTo(g, 'detective', { joker: 'p7', detective: 'p7' });
  expect(advise(n.state, stepIndex(n.state, 'detective')).tiles.find((t) => t.playerId === 'p7')?.chips).toEqual([
    { key: 'answerMafia', tone: 'neutral' },
    { key: 'jokerFlipped', tone: 'neutral' },
  ]);
});

test('[R11] Joker marked M on night 2: answer about M on night 3 is "mafia"', () => {
  const g1 = fullNight(cast(JK));
  expect(answer(g1, 'p3', { joker: 'p3' })).toBe('citizen');
  const g2 = fullNight(g1, { joker: 'p3' });
  expect(player(g2, 'p2').uses).toEqual({ markMafia: 1 });
  expect(answer(g2, 'p3')).toBe('mafia');
});

test('[R11] Joker marks the Godfather: answer "citizen", mafia-side mark spent', () => {
  const g = cast(JK);
  expect(answer(g, 'p1', { joker: 'p1' })).toBe('citizen');
  const c = confirm(night(g, { joker: 'p1', detective: 'p1' }));
  expect(player(c, 'p2').uses).toEqual({ markMafia: 1 });
  // God saw the amber chip on the Joker step.
  const j = walkTo(g, 'joker');
  expect(advise(j.state, stepIndex(j.state, 'joker')).tiles.find((t) => t.playerId === 'p1')?.chips).toEqual([
    { key: 'markNoEffectGodfather', tone: 'amber' },
  ]);
});

test('[R11] citizen mark spent: citizen-side tiles disabled "citizen mark already used"', () => {
  const g = fullNight(cast(JK), { joker: 'p7' });
  expect(player(g, 'p2').uses).toEqual({ markCitizen: 1 });
  const n = walkTo(g, 'joker');
  const tiles = advise(n.state, stepIndex(n.state, 'joker')).tiles;
  expect(tiles.filter((t) => t.disabled).map((t) => t.playerId)).toEqual(['p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10']);
  expect(tiles.find((t) => t.playerId === 'p8')?.disabled).toEqual({ key: 'citizenMarkUsed' });
  expect(tiles.find((t) => t.playerId === 'p3')?.disabled).toBeUndefined();
});

test('[R11] Joker marks himself: answer "citizen", mafia-side mark spent', () => {
  const g = cast(JK);
  expect(answer(g, 'p2', { joker: 'p2' })).toBe('citizen');
  const c = confirm(night(g, { joker: 'p2', detective: 'p2' }));
  expect(player(c, 'p2').uses).toEqual({ markMafia: 1 });
  expect(c.state.night?.confirmed?.lines).toContainEqual({
    key: 'answer:p2',
    subject: 'p2',
    outcome: { key: 'saysCitizen' },
    reason: { key: 'detectiveAnswer' },
  });
  // With the mafia-side mark spent, mafia-side tiles (himself included) are disabled.
  const n = walkTo(fullNight(cast(JK), { joker: 'p2' }), 'joker');
  const tiles = advise(n.state, stepIndex(n.state, 'joker')).tiles;
  expect(tiles.filter((t) => t.disabled).map((t) => [t.playerId, t.disabled?.key])).toEqual([
    ['p1', 'mafiaMarkUsed'],
    ['p2', 'mafiaMarkUsed'],
    ['p3', 'mafiaMarkUsed'],
  ]);
});

// ALL: p1 Godfather, p2 Dr. Lecter, p3 Joker, p4 Bodyguard, p5 Simple mafia, p6 Doctor, p7 Detective,
// p8 Professional, p9 Die-hard, p10 Psychiatrist, p11 Seller, p12 Sleepwalker, p13 Mayor, p14-16 citizens.
const twoNights = () => fullNight(fullNight(cast(ALL)));

test('[R12] Seller buys the Doctor on night 3, the Doctor saves C that night: C lives', () => {
  const n = night(twoNights(), { seller: 'p6', doctor: 'p14', mafia: 'p14' });
  expect(n.state.night?.n).toBe(3);
  const r = resolveNight(n.state);
  expect(r.effects.deaths).toEqual([]);
  expect(r.effects.purchase).toBe('p6');
  expect(r.lines.find((l) => l.key === 'purchase:p6')).toEqual({
    key: 'purchase:p6',
    subject: 'p6',
    outcome: { key: 'bought' },
    reason: { key: 'purchase' },
  });
  const c = confirm(n);
  expect(player(c, 'p6').bought).toBe(true);
  expect(player(c, 'p11').uses).toEqual({ buy: 1 });
});

test('[R12] Doctor bought on night 3: night 4\'s Doctor step is a fake wake "ability sold" and its input has no effect', () => {
  const g = fullNight(twoNights(), { seller: 'p6' });
  const n = night(g, { doctor: 'p14', mafia: 'p14' });
  expect(n.state.night?.n).toBe(4);
  expect(advise(n.state, stepIndex(n.state, 'doctor')).fake).toEqual({ key: 'abilitySold' });
  expect(resolveNight(n.state).effects.deaths).toEqual(['p14']);
});

test('[R12] Godfather bought on night 2: answer on night 3 is "mafia"', () => {
  const g = fullNight(fullNight(cast(ALL)), { seller: 'p1' });
  expect(player(g, 'p1').bought).toBe(true);
  const n = walkTo(g, 'detective', { detective: 'p1' });
  expect(n.state.night?.n).toBe(3);
  expect(advise(n.state, stepIndex(n.state, 'detective')).answer).toBe('mafia');
});

test('[R12] Godfather bought on night 2: answer on night 2 is "citizen"', () => {
  const n = walkTo(fullNight(cast(ALL)), 'detective', { seller: 'p1', detective: 'p1' });
  expect(n.state.night?.n).toBe(2);
  expect(advise(n.state, stepIndex(n.state, 'detective')).answer).toBe('citizen');
});

test('[R12] Seller buys the Godfather on night 2: "citizen" that night, "mafia" on night 3', () => {
  const g1 = fullNight(cast(ALL));
  const n2 = night(g1, { seller: 'p1', detective: 'p1' });
  expect(resolveNight(n2.state).lines.find((l) => l.key === 'answer:p1')?.outcome).toEqual({ key: 'saysCitizen' });
  const g2 = toNextNight(confirm(n2));
  const n3 = night(g2, { detective: 'p1' });
  expect(resolveNight(n3.state).lines.find((l) => l.key === 'answer:p1')?.outcome).toEqual({ key: 'saysMafia' });
});

test('[R12] Die-hard with a whole shield bought on night 2, shot on night 3 unsaved: he dies', () => {
  const g = fullNight(fullNight(cast(ALL)), { seller: 'p9' });
  expect(player(g, 'p9').shieldBroken).toBe(false);
  const n = night(g, { mafia: 'p9' });
  expect(resolveNight(n.state).effects.deaths).toEqual(['p9']);
  expect(resolveNight(n.state).lines.some((l) => l.key === 'shield:p9')).toBe(false);
});

test('[R12] Bodyguard bought: a shot at the Godfather kills him unless Lecter saved him', () => {
  const g = fullNight(cast(ALL), { seller: 'p4' });
  expect(resolveNight(night(g, { professional: 'p1' }).state).effects.deaths).toEqual(['p1']);
  expect(resolveNight(night(g, { professional: 'p1', drLecter: 'p1' }).state).effects.deaths).toEqual([]);
});

test('[R12] bought Godfather: no Bodyguard redirect', () => {
  const g = fullNight(cast(ALL), { seller: 'p1' });
  const r = resolveNight(night(g, { professional: 'p1' }).state);
  expect(r.effects.deaths).toEqual(['p1']);
  expect(r.lines.find((l) => l.key === 'death:p1')?.reason).toEqual({ key: 'professionalHitMafia' });
  // And the mafia step no longer says the Godfather decides.
  const m = walkTo(g, 'mafia');
  expect(advise(m.state, stepIndex(m.state, 'mafia')).notes).toEqual([{ key: 'mafiaAgree', tone: 'neutral' }]);
});

test('[R12] purchase used: the Seller\'s later step is a fake wake', () => {
  const g = fullNight(cast(ALL), { seller: 'p14' });
  expect(alive(g, 'p11')).toBe(true);
  const n = walkTo(g, 'seller');
  expect(advise(n.state, stepIndex(n.state, 'seller')).fake).toEqual({ key: 'noUses' });
  // A fake step offers every living player, nothing disabled, and a 5–9 s pause.
  const a = advise(n.state, stepIndex(n.state, 'seller'));
  expect(a.tiles).toHaveLength(16);
  expect(a.tiles.every((t) => !t.disabled && t.chips.length === 0)).toBe(true);
  expect(a.pauseMs).toBeGreaterThanOrEqual(5000);
  expect(a.pauseMs).toBeLessThanOrEqual(9000);
});
