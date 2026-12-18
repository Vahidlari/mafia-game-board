// R4 to R10 and R13: one simultaneous night resolution, a reason on every line.
import { expect, test } from 'vitest';
import { ROLES, advise, resolveNight, type RoleData, type RoleId } from '../../../src/engine/index.ts';
import { ALL, BASE, BG, alive, cast, confirm, fullNight, inject, night, player, stepIndex, walkTo, who, type G } from '../../fixtures/night.ts';
import { finishCard } from '../../fixtures/cards.ts';

const lines = (g: G) => resolveNight(g.state).lines;
const line = (g: G, key: string) => lines(g).find((l) => l.key === key);
const deaths = (g: G) => resolveNight(g.state).effects.deaths;

test('[R4] mafia shoot the Professional, he shoots the Godfather, no Bodyguard: both die', () => {
  const g = cast(BASE);
  const [gf, pro] = [who(g, 'godfather'), who(g, 'professional')];
  const n = night(g, { mafia: pro, professional: gf });
  expect(deaths(n)).toEqual([gf, pro]);
  expect(line(n, `death:${gf}`)).toEqual({
    key: `death:${gf}`,
    subject: gf,
    outcome: { key: 'dies' },
    reason: { key: 'professionalHitMafia' },
  });
  expect(line(n, `death:${pro}`)?.reason).toEqual({ key: 'mafiaShot' });
  const c = confirm(n);
  expect([alive(c, gf), alive(c, pro)]).toEqual([false, false]);
  expect(c.state.phase).toBe('morning');
});

test('[R4] mafia shoot the Doctor who saved himself: the Doctor lives', () => {
  const g = cast(BASE);
  const doc = who(g, 'doctor');
  const n = night(g, { mafia: doc, doctor: doc });
  expect(line(n, `death:${doc}`)).toMatchObject({ outcome: { key: 'lives' }, reason: { key: 'doctorSaved' } });
  const c = confirm(n);
  expect(alive(c, doc)).toBe(true);
  expect(player(c, doc).uses.self).toBe(1);
});

test('[R4] mafia shoot the Professional, he shoots an unsaved Dr. Lecter: both die', () => {
  const g = cast(BASE);
  const [lec, pro] = [who(g, 'drLecter'), who(g, 'professional')];
  const n = night(g, { mafia: pro, professional: lec, drLecter: who(g, 'simpleMafia') });
  expect(deaths(n)).toEqual([lec, pro]);
});

test('[R4] mafia shoot the Detective: his answer that night stands and is recorded', () => {
  const g = cast(BASE);
  const [det, m] = [who(g, 'detective'), who(g, 'simpleMafia')];
  const n = night(g, { mafia: det, detective: m });
  expect(line(n, `answer:${m}`)).toEqual({
    key: `answer:${m}`,
    subject: m,
    outcome: { key: 'saysMafia' },
    reason: { key: 'detectiveAnswer' },
  });
  const c = confirm(n);
  expect(alive(c, det)).toBe(false);
  expect(c.state.night?.confirmed?.lines).toContainEqual(line(n, `answer:${m}`));
  expect(c.events.at(-1)?.type).toBe('NightConfirmed');
});

test('[R5] mafia target C, Doctor saved C: C lives', () => {
  const g = cast(BASE);
  const c = who(g, 'simpleCitizen');
  const n = night(g, { mafia: c, doctor: c });
  expect(deaths(n)).toEqual([]);
  expect(line(n, `death:${c}`)).toMatchObject({ outcome: { key: 'lives' }, reason: { key: 'doctorSaved' } });
});

test('[R5] mafia target C, Doctor saved D: C dies', () => {
  const g = cast(BASE);
  const [c, d] = [who(g, 'simpleCitizen'), who(g, 'simpleCitizen', 1)];
  const n = night(g, { mafia: c, doctor: d });
  expect(deaths(n)).toEqual([c]);
  expect(line(n, `death:${c}`)).toMatchObject({ outcome: { key: 'dies' }, reason: { key: 'mafiaShot' } });
});

test('[R5] no shot: nobody dies from the mafia', () => {
  const g = cast(BASE);
  const n = night(g, { mafia: null, doctor: who(g, 'simpleCitizen') });
  expect(deaths(n)).toEqual([]);
  expect(lines(n).filter((l) => l.key.startsWith('death:'))).toEqual([]);
});

test('[R5] the mafia step offers no mafia-side player', () => {
  const g = cast(BASE);
  const n = walkTo(g, 'mafia');
  const a = advise(n.state, stepIndex(n.state, 'mafia'));
  expect(a.fake).toBeNull();
  expect(a.tiles.map((t) => t.playerId)).toEqual(['p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10']);
});

test('[R6] whole shield, no save: the Die-hard lives, the shield breaks, the morning shows nothing', () => {
  const g = cast(BASE);
  const dh = who(g, 'dieHard');
  const n = night(g, { mafia: dh });
  expect(line(n, `death:${dh}`)).toMatchObject({ outcome: { key: 'lives' }, reason: { key: 'dieHardShield' } });
  expect(line(n, `shield:${dh}`)).toMatchObject({ outcome: { key: 'shieldBreaks' }, reason: { key: 'dieHardShield' } });
  const c = confirm(n);
  expect(alive(c, dh)).toBe(true);
  expect(player(c, dh).shieldBroken).toBe(true);
  expect(c.state.night?.confirmed?.effects.shieldBreaks).toEqual([dh]);
  // The morning lists nobody dead and nothing else.
  const m = fullNight(g, { mafia: dh });
  const published = m.events.filter((e) => e.type === 'MorningItemPublished').map((e) => e.payload);
  expect(published).toEqual([{ item: 'end' }, { item: 'dead' }]);
});

test('[R6] broken shield, no save: the Die-hard dies', () => {
  const g = fullNight(cast(BASE), { mafia: 'p7' });
  expect(player(g, 'p7').shieldBroken).toBe(true);
  const n = night(g, { mafia: 'p7' });
  expect(deaths(n)).toEqual(['p7']);
  expect(lines(n).some((l) => l.key === 'shield:p7')).toBe(false);
});

test('[R6] whole shield, Doctor saved him: lives, shield still whole', () => {
  const n = night(cast(BASE), { mafia: 'p7', doctor: 'p7' });
  expect(deaths(n)).toEqual([]);
  expect(line(n, 'death:p7')?.reason).toEqual({ key: 'doctorSaved' });
  expect(lines(n).some((l) => l.key === 'shield:p7')).toBe(false);
  expect(player(confirm(n), 'p7').shieldBroken).toBe(false);
});

test('[R6] broken shield, Doctor saved him: lives', () => {
  const g = fullNight(cast(BASE), { mafia: 'p7' });
  const n = night(g, { mafia: 'p7', doctor: 'p7' });
  expect(deaths(n)).toEqual([]);
  expect(alive(confirm(n), 'p7')).toBe(true);
});

test('[R7] self-save used: the Doctor\'s own tile is disabled "self-save already used"', () => {
  const g = fullNight(cast(BASE), { doctor: 'p4' });
  const n = walkTo(g, 'doctor');
  const tiles = advise(n.state, stepIndex(n.state, 'doctor')).tiles;
  expect(tiles.find((t) => t.playerId === 'p4')?.disabled).toEqual({ key: 'selfSaveUsed' });
  expect(tiles.filter((t) => t.disabled).map((t) => t.playerId)).toEqual(['p4']);
});

test('[R7] P saved on night 1 is offered on night 2', () => {
  const g = fullNight(cast(BASE), { doctor: 'p9' });
  const n = walkTo(g, 'doctor');
  const tile = advise(n.state, stepIndex(n.state, 'doctor')).tiles.find((t) => t.playerId === 'p9');
  expect(tile).toBeDefined();
  expect(tile?.disabled).toBeUndefined();
});

test('[R7] Doctor saved mafia M, the Professional shoots M: M dies', () => {
  const n = night(cast(BASE), { doctor: 'p3', professional: 'p3' });
  expect(deaths(n)).toEqual(['p3']);
});

test('[R8] Professional shoots citizen C whom the Doctor saved: C lives, the Professional dies', () => {
  const n = night(cast(BASE), { doctor: 'p9', professional: 'p9' });
  expect(deaths(n)).toEqual(['p6']);
  expect(line(n, 'death:p6')?.reason).toEqual({ key: 'professionalHitCitizen' });
});

test('[R8] Professional shoots the Die-hard with a whole shield: unharmed, shield whole, the Professional dies', () => {
  const n = night(cast(BASE), { professional: 'p7' });
  expect(deaths(n)).toEqual(['p6']);
  const c = confirm(n);
  expect(alive(c, 'p7')).toBe(true);
  expect(player(c, 'p7').shieldBroken).toBe(false);
});

test('[R8] Professional shoots Simple mafia M, Dr. Lecter saved someone else: M dies', () => {
  const n = night(cast(BASE), { drLecter: 'p1', professional: 'p3' });
  expect(deaths(n)).toEqual(['p3']);
});

test('[R9] Dr. Lecter saved M, the Professional shoots M: M lives', () => {
  const n = night(cast(BASE), { drLecter: 'p3', professional: 'p3' });
  expect(deaths(n)).toEqual([]);
  expect(line(n, 'death:p3')).toMatchObject({ outcome: { key: 'lives' }, reason: { key: 'lecterSaved' } });
});

test('[R9] Lecter\'s self-save used: his own tile is disabled "self-save already used"', () => {
  const g = fullNight(cast(BASE), { drLecter: 'p2' });
  expect(player(g, 'p2').uses.self).toBe(1);
  const n = walkTo(g, 'drLecter');
  const tiles = advise(n.state, stepIndex(n.state, 'drLecter')).tiles;
  expect(tiles.find((t) => t.playerId === 'p2')?.disabled).toEqual({ key: 'selfSaveUsed' });
});

test('[R9] the Dr. Lecter step offers only living mafia-side players', () => {
  const g = finishCard(inject(cast(BASE), 'Eliminated', { playerId: 'p3', cause: 'vote' }));
  const n = walkTo(g, 'drLecter');
  expect(advise(n.state, stepIndex(n.state, 'drLecter')).tiles.map((t) => t.playerId)).toEqual(['p1', 'p2']);
});

// BG: p1 Godfather, p2 Dr. Lecter, p3 Bodyguard, p6 Professional.
test('[R10] shot at the Godfather, Bodyguard alive and unsaved: Bodyguard dies, Godfather lives', () => {
  const n = night(cast(BG), { professional: 'p1' });
  expect(deaths(n)).toEqual(['p3']);
  expect(line(n, 'death:p3')?.reason).toEqual({ key: 'bodyguardTookShot' });
});

test('[R10] shot at the Godfather, Lecter saved the Bodyguard: nobody dies', () => {
  const n = night(cast(BG), { drLecter: 'p3', professional: 'p1' });
  expect(deaths(n)).toEqual([]);
  expect(line(n, 'death:p3')).toMatchObject({ outcome: { key: 'lives' }, reason: { key: 'lecterSaved' } });
});

test('[R10] shot at the Godfather, Lecter saved the Godfather: Bodyguard dies, Godfather lives', () => {
  const n = night(cast(BG), { drLecter: 'p1', professional: 'p1' });
  expect(deaths(n)).toEqual(['p3']);
});

test('[R10] direct shot, whole shield: the Bodyguard lives, the shield breaks', () => {
  const n = night(cast(BG), { professional: 'p3' });
  expect(deaths(n)).toEqual([]);
  expect(line(n, 'shield:p3')).toMatchObject({ outcome: { key: 'shieldBreaks' }, reason: { key: 'bodyguardShield' } });
  expect(player(confirm(n), 'p3').shieldBroken).toBe(true);
});

test('[R10] direct shot, broken shield, no save: the Bodyguard dies', () => {
  const g = fullNight(cast(BG), { professional: 'p3' });
  const n = night(g, { professional: 'p3' });
  expect(deaths(n)).toEqual(['p3']);
});

test('[R10] Bodyguard dead, no Lecter save: the Godfather dies', () => {
  const g = finishCard(inject(cast(BG), 'Eliminated', { playerId: 'p3', cause: 'vote' }));
  const n = night(g, { professional: 'p1' });
  expect(deaths(n)).toEqual(['p1']);
});

test('[R10] Lecter saved the Bodyguard against a direct shot: lives, shield whole', () => {
  const n = night(cast(BG), { drLecter: 'p3', professional: 'p3' });
  expect(deaths(n)).toEqual([]);
  expect(lines(n).some((l) => l.key === 'shield:p3')).toBe(false);
  expect(player(confirm(n), 'p3').shieldBroken).toBe(false);
});

// ALL: p1 Godfather, p2 Dr. Lecter, p3 Joker, p4 Bodyguard, p5 Simple mafia, p6 Doctor, p7 Detective,
// p8 Professional, p9 Die-hard, p10 Psychiatrist, p11 Seller, p12 Sleepwalker, p13 Mayor, p14-16 citizens.
test('[R13] sacrifice: the mafia point at unsaved C, C lives', () => {
  const n = night(cast(ALL), { sleepwalker: 'use', mafia: 'p14' });
  expect(deaths(n)).toEqual(['p12']);
  expect(line(n, 'death:p14')).toMatchObject({ outcome: { key: 'lives' }, reason: { key: 'mafiaVoid' } });
  expect(line(n, 'death:p12')).toMatchObject({ outcome: { key: 'dies' }, reason: { key: 'sacrifice' } });
  // The mafia step is a fake wake from the sacrifice on.
  expect(advise(n.state, stepIndex(n.state, 'mafia')).fake).toEqual({ key: 'sleepwalkerNight' });
});

test('[R13] sacrifice: Lecter saved M, the Professional shoots M, M dies', () => {
  const n = night(cast(ALL), { sleepwalker: 'use', drLecter: 'p5', professional: 'p5' });
  expect(deaths(n)).toEqual(['p5', 'p12']);
});

test('[R13] sacrifice: Joker marked C, answer about C is "citizen"', () => {
  const n = night(cast(ALL), { sleepwalker: 'use', joker: 'p14', detective: 'p14' }, 'detective');
  expect(advise(n.state, stepIndex(n.state, 'detective')).answer).toBe('citizen');
});

test('[R13] sacrifice: the Bodyguard still takes the shot at the Godfather', () => {
  const n = night(cast(ALL), { sleepwalker: 'use', professional: 'p1' });
  expect(deaths(n)).toEqual(['p4', 'p12']);
});

test('[R13] sacrifice night: voided mafia-side inputs spend no use', () => {
  const c = confirm(night(cast(ALL), { sleepwalker: 'use', drLecter: 'p2', joker: 'p14' }));
  expect(player(c, 'p2').uses).toEqual({});
  expect(player(c, 'p3').uses).toEqual({});
  expect(player(c, 'p12').uses).toEqual({ sacrifice: 1 });
  expect(c.state.night?.confirmed?.effects.spentUses).toEqual([{ playerId: 'p12', kind: 'sacrifice', count: 1 }]);
});

test('[A2] a role that reuses "save" under another id saves', () => {
  // The Psychiatrist's data swapped for a save: the resolver follows the action kind, not the role id.
  const roles: Record<RoleId, RoleData> = {
    ...ROLES,
    psychiatrist: { ...ROLES.psychiatrist, action: { kind: 'save', uses: null, selfUses: 1, targets: 'living' } },
  };
  const n = night(cast(BASE), { mafia: 'p9', psychiatrist: 'p9' });
  expect(resolveNight(n.state).effects.deaths).toEqual(['p9']);
  const r = resolveNight(n.state, roles);
  expect(r.effects.deaths).toEqual([]);
  expect(r.lines.find((l) => l.key === 'death:p9')?.reason).toEqual({ key: 'doctorSaved' });
  expect(r.effects.silenced).toEqual([]);
});
