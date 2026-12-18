// R2, R25, R28 to R31 and the S4 flow: script, fake wakes, advice chips, confirmation, overrides, morning.
import { expect, test } from 'vitest';
import {
  advise,
  decide,
  evolve,
  fold,
  morningItems,
  nightScript,
  resolveNight,
  winCheck,
  type Game,
  type RoleId,
} from '../../../src/engine/index.ts';
import { cmd, dealtGame, env, more, pid } from '../../fixtures/engine.ts';
import {
  ALL,
  BASE,
  BG,
  cast,
  confirm,
  fullNight,
  inject,
  keyOf,
  night,
  player,
  stepIndex,
  toNextNight,
  tryCmd,
  walkTo,
  type G,
} from '../../fixtures/night.ts';
import { finishCard } from '../../fixtures/cards.ts';

const steps = (g: G) =>
  (g.state.night?.steps ?? []).map((s) => (s.kind === 'role' || s.kind === 'introRole' ? s.roleId : s.kind));
const fakeOf = (g: G, slot: RoleId | 'mafia') => advise(g.state, stepIndex(g.state, slot)).fake;
const published = (g: G) => g.events.filter((e) => e.type === 'MorningItemPublished').map((e) => e.payload);

// ALL: p1 Godfather, p2 Dr. Lecter, p3 Joker, p4 Bodyguard, p5 Simple mafia, p6 Doctor, p7 Detective,
// p8 Professional, p9 Die-hard, p10 Psychiatrist, p11 Seller, p12 Sleepwalker, p13 Mayor, p14-16 citizens.

test('[R2] the Sleepwalker who sacrificed is in the next morning\'s dead list by id only, no role or cause', () => {
  const c = confirm(night(cast(ALL), { sleepwalker: 'use' }));
  expect(morningItems(c.state)).toEqual([{ item: 'end' }, { item: 'dead', players: ['p12'] }]);
  const m = toNextNight(c);
  expect(published(m)).toEqual([{ item: 'end' }, { item: 'dead' }]);
  expect(m.state.published.morning).toEqual(['end', 'dead']);
  expect(player(m, 'p12').alive).toBe(false);
});

test('[R2] 3 mafia and 4 citizens, the Sleepwalker sacrifices: 3 against 3 and winCheck says mafia', () => {
  const g = cast(['godfather', 'simpleMafia', 'simpleMafia', 'sleepwalker', 'simpleCitizen', 'simpleCitizen', 'simpleCitizen']);
  expect(winCheck(g.state)).toBeNull();
  const c = confirm(night(g, { sleepwalker: 'use', mafia: null }));
  expect(c.state.night?.confirmed?.effects.deaths).toEqual(['p4']);
  expect(winCheck(c.state)).toBe('mafia');
});

test('[R25] the Psychiatrist step does not offer his own tile', () => {
  const n = walkTo(cast(BASE), 'psychiatrist');
  const ids = advise(n.state, stepIndex(n.state, 'psychiatrist')).tiles.map((t) => t.playerId);
  expect(ids).not.toContain('p8');
  expect(ids).toHaveLength(9);
  expect(decide(n.state, cmd('setNightInput', { step: keyOf(n.state, 'psychiatrist'), choice: { target: 'p8' } }), env())).toEqual({
    ok: false,
    refused: { key: 'notATarget' },
  });
});

test('[R25] both silences used: the Psychiatrist step is a fake wake', () => {
  const g = fullNight(fullNight(cast(BASE), { psychiatrist: 'p9' }), { psychiatrist: 'p9' });
  expect(player(g, 'p8').uses).toEqual({ silence: 2 });
  expect(fakeOf(night(g), 'psychiatrist')).toEqual({ key: 'noUses' });
});

test('[R28] inquiry on night 2 lists Godfather, Doctor, Professional, Simple citizen in fixed order, no names', () => {
  // BASE: p1 Godfather, p4 Doctor, p6 Professional, p7 Die-hard, p9 Simple citizen.
  let g = inject(cast(BASE), 'Eliminated', { playerId: 'p9', cause: 'vote' }); // day 1
  g = fullNight(finishCard(g), { mafia: 'p4' }); // night 1
  g = inject(g, 'Eliminated', { playerId: 'p1', cause: 'vote' }); // day 2
  const c = confirm(night(finishCard(g), { dieHard: 'use', mafia: 'p6' })); // night 2
  const list = ['godfather', 'doctor', 'professional', 'simpleCitizen'];
  expect(c.state.night?.confirmed?.effects.inquiry).toEqual(list);
  expect(c.state.inquiryLists).toEqual([list]);
  expect(morningItems(c.state)).toEqual([
    { item: 'end' },
    { item: 'dead', players: ['p6'] },
    { item: 'inquiry', roles: list },
  ]);
  expect(player(c, 'p7').uses).toEqual({ inquiry: 1 });
});

test('[R28] a bought eliminated Doctor is listed as Doctor', () => {
  const g = fullNight(cast(ALL), { seller: 'p6' });
  expect(player(g, 'p6').bought).toBe(true);
  const c = confirm(night(g, { mafia: 'p6', dieHard: 'use' }));
  expect(c.state.night?.confirmed?.effects.inquiry).toEqual(['doctor']);
});

test('[R28] the Die-hard asks and is killed that night: the list is still announced', () => {
  // A broken shield first, so the second shot kills him.
  const g = fullNight(cast(BASE), { mafia: 'p7' });
  const c = confirm(night(g, { mafia: 'p7', dieHard: 'use' }));
  expect(c.state.night?.confirmed?.effects.deaths).toEqual(['p7']);
  expect(morningItems(c.state).map((m) => m.item)).toEqual(['end', 'dead', 'inquiry']);
  expect(morningItems(c.state).at(-1)).toEqual({ item: 'inquiry', roles: ['dieHard'] });
});

test('[R28] both inquiries used: the Die-hard step is a fake wake', () => {
  const g = fullNight(fullNight(cast(BASE), { dieHard: 'use' }), { dieHard: 'use' });
  expect(player(g, 'p7').uses).toEqual({ inquiry: 2 });
  expect(fakeOf(night(g), 'dieHard')).toEqual({ key: 'noUses' });
});

test('[R28] Die-hard step chip: inquiries left', () => {
  const g = fullNight(cast(BASE), { dieHard: 'use' });
  const n = walkTo(g, 'dieHard');
  const a = advise(n.state, stepIndex(n.state, 'dieHard'));
  expect(a.tiles).toEqual([]);
  expect(a.notes).toEqual([{ key: 'inquiriesLeft', params: { left: 1, total: 2 }, tone: 'neutral' }]);
});

test('[R29] Joker alive with both marks used: called as a fake wake', () => {
  const g = fullNight(fullNight(cast(ALL), { joker: 'p14' }), { joker: 'p5' });
  expect(player(g, 'p3').uses).toEqual({ markCitizen: 1, markMafia: 1 });
  expect(fakeOf(night(g), 'joker')).toEqual({ key: 'noUses' });
});

test('[R29] dead Doctor, no inquiry: called as a fake wake', () => {
  const g = fullNight(cast(BASE), { mafia: 'p4' });
  const n = night(g);
  expect(steps(n)).toContain('doctor');
  expect(fakeOf(n, 'doctor')).toEqual({ key: 'dead' });
});

test('[R29] dead Doctor listed by an inquiry: no Doctor step next night', () => {
  const g = fullNight(cast(BASE), { mafia: 'p4', dieHard: 'use' });
  expect(g.state.inquiryLists).toEqual([['doctor']]);
  expect(steps(night(g))).not.toContain('doctor');
  expect(nightScript(g.state).some((s) => s.kind === 'role' && s.roleId === 'doctor')).toBe(false);
});

test('[R29] no Seller in the setup: no Seller step on any night', () => {
  const g = cast(BASE);
  expect(steps(night(g))).toEqual(['mafia', 'drLecter', 'psychiatrist', 'doctor', 'detective', 'professional', 'dieHard']);
  expect(steps(night(fullNight(g)))).not.toContain('seller');
});

test('[R29] a fake wake\'s pause is between 5 and 9 seconds', () => {
  const n = night(fullNight(cast(BASE), { mafia: 'p4' }));
  const a = advise(n.state, stepIndex(n.state, 'doctor'));
  expect(a.fake).toEqual({ key: 'dead' });
  expect(a.pauseMs).toBeGreaterThanOrEqual(5000);
  expect(a.pauseMs).toBeLessThanOrEqual(9000);
  expect(a.tiles.map((t) => t.playerId)).toEqual(['p1', 'p2', 'p3', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10']);
});

test('[R29] one pause per step, all 5000–9000 ms, same seed same pauses', () => {
  const g = cast(ALL);
  const start = (seed: number) => more(g, [cmd('callNight', {})], env(seed)).state.night;
  const a = start(7);
  expect(a?.fakeWakePausesMs).toHaveLength(a?.steps.length ?? -1);
  expect(a?.fakeWakePausesMs.every((ms) => Number.isInteger(ms) && ms >= 5000 && ms <= 9000)).toBe(true);
  expect(start(7)?.fakeWakePausesMs).toEqual(a?.fakeWakePausesMs);
  expect(start(8)?.fakeWakePausesMs).not.toEqual(a?.fakeWakePausesMs);
  // Edge draws: random 0 gives 5000, random just under 1 gives 9000.
  const edge = (r: number) => decide(g.state, cmd('callNight', {}), { now: 0, random: () => r });
  const lo = edge(0);
  const hi = edge(0.9999999);
  if (!lo.ok || !hi.ok || lo.events[1].type !== 'NightStarted' || hi.events[1].type !== 'NightStarted') throw new Error('refused');
  expect(new Set(lo.events[1].payload.fakeWakePausesMs)).toEqual(new Set([5000]));
  expect(new Set(hi.events[1].payload.fakeWakePausesMs)).toEqual(new Set([9000]));
});

test('[R29] morning items in order: end, dead in seat order, silenced, bought, inquiry; out of order is refused', () => {
  const c = confirm(night(cast(ALL), { mafia: 'p14', professional: 'p5', psychiatrist: 'p15', seller: 'p16', dieHard: 'use' }));
  expect(morningItems(c.state)).toEqual([
    { item: 'end' },
    { item: 'dead', players: ['p5', 'p14'] },
    { item: 'silenced', players: ['p15'] },
    { item: 'bought', players: ['p16'] },
    { item: 'inquiry', roles: ['simpleMafia', 'simpleCitizen'] },
  ]);
  // Decision 1: the silence covers the day after this night (day 2 after night 1).
  expect(player(c, 'p15').silencedDay).toBe(2);
  expect(tryCmd(c, cmd('publishMorningItem', { item: 'dead' }))).toEqual({ ok: false, refused: { key: 'notNextItem' } });
  const e = more(c, [cmd('publishMorningItem', { item: 'end' })]);
  expect(tryCmd(e, cmd('publishMorningItem', { item: 'silenced' }))).toEqual({ ok: false, refused: { key: 'notNextItem' } });
  expect(tryCmd(e, cmd('publishMorningItem', { item: 'nope' as 'end' }))).toEqual({ ok: false, refused: { key: 'badCommand' } });
  // Items carry ids and roles only, never a cause; published events carry the item name only.
  const all = toNextNight(c);
  expect(published(all).map((p) => p.item)).toEqual(['end', 'dead', 'silenced', 'bought', 'inquiry']);
  expect(published(all).every((p) => Object.keys(p).length === 1)).toBe(true);
  expect(tryCmd(all, cmd('publishMorningItem', { item: 'end' }))).toEqual({ ok: false, refused: { key: 'wrongPhase' } });
  // Decision 9: the day may start before every item is published.
  expect(tryCmd(e, cmd('startDay', { startSeat: 2 })).ok).toBe(true);
});

test('[R4] an override changes the confirmed effect and is logged with the original line', () => {
  const n = night(cast(BASE), { mafia: 'p9' });
  const original = resolveNight(n.state).lines.find((l) => l.key === 'death:p9');
  expect(original).toEqual({ key: 'death:p9', subject: 'p9', outcome: { key: 'dies' }, reason: { key: 'mafiaShot' } });
  const o = more(n, [cmd('overrideOutcome', { line: 'death:p9', outcome: { key: 'lives' } })]);
  expect(o.events.at(-1)).toMatchObject({
    type: 'OutcomeOverridden',
    payload: { line: 'death:p9', outcome: { key: 'lives' }, original },
  });
  const r = resolveNight(o.state);
  expect(r.raw.find((l) => l.key === 'death:p9')?.outcome).toEqual({ key: 'dies' });
  expect(r.lines.find((l) => l.key === 'death:p9')?.outcome).toEqual({ key: 'lives' });
  expect(r.effects.deaths).toEqual([]);
  // God can change it again before confirming.
  const back = more(o, [cmd('overrideOutcome', { line: 'death:p9', outcome: { key: 'dies' } })]);
  expect(resolveNight(back.state).effects.deaths).toEqual(['p9']);
  const c = confirm(o);
  expect(player(c, 'p9').alive).toBe(true);
  expect(c.state.night?.confirmed?.effects.deaths).toEqual([]);
});

test('[R4] confirm is refused until every step is walked; inputs only on reached steps', () => {
  const g = cast(BASE);
  const s = more(g, [cmd('callNight', {})]);
  expect(s.state.night?.n).toBe(1);
  expect(tryCmd(s, cmd('confirmNight', {}))).toEqual({ ok: false, refused: { key: 'stepsNotDone', params: { done: 0, total: 7 } } });
  // Step 3 (Doctor) is not reached; step 0 (mafia) is.
  expect(tryCmd(s, cmd('setNightInput', { step: '3:doctor', choice: { target: 'p9' } }))).toEqual({
    ok: false,
    refused: { key: 'stepNotReached' },
  });
  expect(tryCmd(s, cmd('setNightInput', { step: '0:mafia', choice: { target: 'p9' } })).ok).toBe(true);
  expect(tryCmd(s, cmd('setNightInput', { step: '0:mafia', choice: { target: 'p2' } }))).toEqual({
    ok: false,
    refused: { key: 'notATarget' },
  });
  expect(tryCmd(s, cmd('setNightInput', { step: '0:doctor', choice: { target: 'p9' } }))).toEqual({
    ok: false,
    refused: { key: 'badCommand' },
  });
  expect(tryCmd(s, cmd('setNightInput', { step: '0:mafia', choice: { target: null, option: 'use' } }))).toEqual({
    ok: false,
    refused: { key: 'badCommand' },
  });
  const w = night(g, { mafia: 'p9' }, 'dieHard');
  expect(tryCmd(w, cmd('confirmNight', {}))).toEqual({ ok: false, refused: { key: 'stepsNotDone', params: { done: 6, total: 7 } } });
  // Earlier steps can still be changed; a disabled tile is refused.
  expect(tryCmd(w, cmd('setNightInput', { step: '3:doctor', choice: { target: 'p4' } })).ok).toBe(true);
  const used = night(fullNight(g, { doctor: 'p4' }), {}, 'doctor');
  expect(tryCmd(used, cmd('setNightInput', { step: keyOf(used.state, 'doctor'), choice: { target: 'p4' } }))).toEqual({
    ok: false,
    refused: { key: 'tileDisabled' },
  });
  // The Die-hard takes "use" or nothing; walking past the end is refused; then confirm works.
  expect(tryCmd(w, cmd('setNightInput', { step: '6:dieHard', choice: { target: 'p9' } }))).toEqual({
    ok: false,
    refused: { key: 'notATarget' },
  });
  const done = more(w, [cmd('advanceStep', {})]);
  expect(tryCmd(done, cmd('advanceStep', {}))).toEqual({ ok: false, refused: { key: 'wrongPhase' } });
  expect(tryCmd(done, cmd('startDay', { startSeat: 1 }))).toEqual({ ok: false, refused: { key: 'wrongPhase' } });
  expect(confirm(done).state.phase).toBe('morning');
  expect(tryCmd(confirm(done), cmd('setNightInput', { step: '0:mafia', choice: { target: 'p9' } }))).toEqual({
    ok: false,
    refused: { key: 'wrongPhase' },
  });
});

test('[R4] overrides: allowed outcomes per line; the answer line is refused', () => {
  const n = night(cast(ALL), { mafia: 'p9', psychiatrist: 'p15', seller: 'p16', dieHard: 'use', detective: 'p5' });
  const ov = (line: string, key: string) => tryCmd(n, cmd('overrideOutcome', { line, outcome: { key } }));
  const bad = { ok: false, refused: { key: 'badOverride' } };
  expect(ov('death:p9', 'dies').ok).toBe(true);
  expect(ov('death:p9', 'shieldBreaks')).toEqual(bad);
  expect(ov('shield:p9', 'shieldHolds').ok).toBe(true);
  expect(ov('shield:p9', 'lives')).toEqual(bad);
  expect(ov('silence:p15', 'none').ok).toBe(true);
  expect(ov('silence:p15', 'silenced').ok).toBe(true);
  expect(ov('purchase:p16', 'none').ok).toBe(true);
  expect(ov('purchase:p16', 'dies')).toEqual(bad);
  expect(ov('inquiry:p9', 'none').ok).toBe(true);
  expect(ov('answer:p5', 'saysCitizen')).toEqual(bad);
  // Only computed lines.
  expect(ov('death:p14', 'dies')).toEqual(bad);
  expect(ov('silence:p14', 'silenced')).toEqual(bad);
  // The overrides reach the effects.
  const o = more(n, [
    cmd('overrideOutcome', { line: 'shield:p9', outcome: { key: 'shieldHolds' } }),
    cmd('overrideOutcome', { line: 'silence:p15', outcome: { key: 'none' } }),
    cmd('overrideOutcome', { line: 'purchase:p16', outcome: { key: 'none' } }),
    cmd('overrideOutcome', { line: 'inquiry:p9', outcome: { key: 'none' } }),
  ]);
  const c = confirm(o);
  expect(c.state.night?.confirmed?.effects).toMatchObject({ shieldBreaks: [], silenced: [], purchase: null, inquiry: null });
  expect(player(c, 'p9').shieldBroken).toBe(false);
  expect(player(c, 'p15').silencedDay).toBeUndefined();
  expect(player(c, 'p16').bought).toBe(false);
  expect(morningItems(c.state)).toEqual([{ item: 'end' }, { item: 'dead', players: [] }]);
});

test('[R5] mafia step note: Godfather decides; dead or bought Godfather: mafia agree', () => {
  const g = cast(BASE);
  const note = (h: G) => {
    const n = walkTo(h, 'mafia');
    return advise(n.state, stepIndex(n.state, 'mafia')).notes;
  };
  expect(note(g)).toEqual([{ key: 'godfatherDecides', tone: 'neutral' }]);
  expect(note(finishCard(inject(g, 'Eliminated', { playerId: 'p1', cause: 'vote' })))).toEqual([{ key: 'mafiaAgree', tone: 'neutral' }]);
  expect(note(fullNight(cast(ALL), { seller: 'p1' }))).toEqual([{ key: 'mafiaAgree', tone: 'neutral' }]);
  // No Godfather in the game: the mafia agree.
  expect(note(cast(BG.map((r) => (r === 'godfather' ? 'simpleMafia' : r))))).toEqual([{ key: 'mafiaAgree', tone: 'neutral' }]);
});

test('[R6] mafia step chips for the Die-hard: whole, broken', () => {
  const chips = (h: G) => {
    const n = walkTo(h, 'mafia');
    return advise(n.state, stepIndex(n.state, 'mafia')).tiles.find((t) => t.playerId === 'p7')?.chips;
  };
  const g = cast(BASE);
  expect(chips(g)).toEqual([{ key: 'dieHardShieldWhole', tone: 'amber' }]);
  expect(chips(fullNight(g, { mafia: 'p7' }))).toEqual([{ key: 'dieHardShieldBroken', tone: 'amber' }]);
  const n = walkTo(g, 'mafia');
  expect(advise(n.state, stepIndex(n.state, 'mafia')).tiles.find((t) => t.playerId === 'p9')?.chips).toEqual([]);
});

test('[R10] Professional step chips: citizen, Lecter-saved, Godfather with Bodyguard, first direct shot', () => {
  // BG: p1 Godfather, p2 Dr. Lecter, p3 Bodyguard, p4-p10 citizens.
  const chipsOf = (h: G) => {
    const a = advise(h.state, stepIndex(h.state, 'professional'));
    return Object.fromEntries(a.tiles.map((t) => [t.playerId, t.chips.map((c) => `${c.key}/${c.tone}`)]));
  };
  const plain = chipsOf(walkTo(cast(BG), 'professional'));
  expect(plain.p9).toEqual(['professionalDiesOnCitizen/amber']);
  expect(plain.p1).toEqual(['bodyguardTakesShot/amber']);
  expect(plain.p3).toEqual(['bodyguardShieldWhole/amber']);
  expect(plain.p2).toEqual([]);
  expect(plain.p6).toBeUndefined(); // himself
  const saved = chipsOf(walkTo(cast(BG), 'professional', { drLecter: 'p2' }));
  expect(saved.p2).toEqual(['lecterSavedTarget/amber']);
  const savedBg = chipsOf(walkTo(cast(BG), 'professional', { drLecter: 'p3' }));
  expect(savedBg.p3).toEqual(['lecterSavedTarget/amber']);
  // After the first direct shot the shield chip is gone.
  const broken = chipsOf(walkTo(fullNight(cast(BG), { professional: 'p3' }), 'professional'));
  expect(broken.p3).toEqual([]);
});

test('[R30] full first night: night 1 has the action steps; manual adds the registration steps first', () => {
  const auto = more(dealtGame(10, { firstNight: 'full', roleList: ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective'] }), [
    cmd('startNight', {}),
  ]);
  expect(auto.state.night?.n).toBe(1);
  expect(steps(auto)).toEqual(['mafia', 'drLecter', 'doctor', 'detective']);
  const roleList: RoleId[] = ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective'];
  const manual = more(dealtGame(10, { firstNight: 'full', dealing: 'manual', roleList }), [cmd('startNight', {})]);
  expect(manual.state.night?.n).toBe(1);
  expect(steps(manual)).toEqual(['introMafia', 'godfather', 'drLecter', 'doctor', 'detective', 'mafia', 'drLecter', 'doctor', 'detective']);
  expect(manual.state.night?.fakeWakePausesMs).toHaveLength(9);
  // Registration during night 1, then the actions on the registered players; day 1 follows the morning.
  const reg = more(manual, roleList.map((r, i) => cmd('registerRole', { playerId: pid(i), roleId: r })));
  const adv = (k: number) => Array.from({ length: k }, () => cmd('advanceStep', {}));
  const walk = more(reg, adv(5));
  const shot = more(walk, [cmd('setNightInput', { step: '5:mafia', choice: { target: 'p9' } })]);
  const w = more(shot, adv(4));
  const c = confirm(w);
  expect(c.state.night?.confirmed?.effects.deaths).toEqual(['p9']);
  const day = toNextNight(c);
  expect(day.state.day).toEqual({
    n: 1,
    startSeat: 1,
    intro: false,
    stage: 'speaking',
    spoke: [],
    granted: [],
    taken: [],
    defense: [],
    defended: [],
  });
  expect(player(day, 'p9').alive).toBe(false);
  // With an introduction day, night 1 is called from day 1 (S6), never started from dealing.
  expect(decide(dealtGame(10, { firstNight: 'introDay' }).state, cmd('startNight', {}), env())).toEqual({
    ok: false,
    refused: { key: 'wrongPhase' },
  });
});

test('[R31] tapping a player as mafia registers Simple mafia even with none in the list', () => {
  const d = more(dealtGame(10, { dealing: 'manual', roleList: ['godfather', 'drLecter', 'doctor'] }), [cmd('startNight', {})]);
  const r = more(d, [cmd('registerRole', { playerId: pid(0), roleId: 'simpleMafia' })]);
  expect(r.state.players[0].role).toBe('simpleMafia');
  expect(r.events.at(-1)).toMatchObject({ type: 'RoleRegistered', payload: { playerId: 'p1', roleId: 'simpleMafia' } });
  // The leftover shows as a mismatch (S3), and another special role not in the list is still refused.
  expect(tryCmd(r, cmd('registerRole', { playerId: pid(1), roleId: 'seller' }))).toEqual({
    ok: false,
    refused: { key: 'roleNotInGame', params: { role: 'seller' } },
  });
});

test('[A1] fold equals step-by-step evolve over three nights and days', () => {
  let g = cast(ALL);
  g = fullNight(g, { mafia: 'p14', doctor: 'p14', joker: 'p15', psychiatrist: 'p16', detective: 'p15' });
  g = finishCard(inject(g, 'Eliminated', { playerId: 'p13', cause: 'vote' }));
  g = fullNight(g, { mafia: 'p9', professional: 'p1', seller: 'p6', dieHard: 'use' });
  g = more(night(g, { sleepwalker: 'use', mafia: 'p15', drLecter: 'p2' }), [
    cmd('overrideOutcome', { line: 'death:p15', outcome: { key: 'dies' } }),
  ]);
  g = toNextNight(confirm(g));
  let s: Game | null = null;
  for (const e of g.events) s = evolve(s, e);
  expect(fold(g.events)).toEqual(s);
  expect(fold(g.events)).toEqual(g.state);
  expect(g.events.map((e) => e.seq)).toEqual(g.events.map((_, i) => i));
  expect(g.state.day?.n).toBe(4);
  expect(g.state.players.filter((p) => !p.alive).map((p) => p.id)).toEqual(['p4', 'p12', 'p13', 'p15']);
});
