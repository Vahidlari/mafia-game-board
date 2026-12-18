// R13, R14 Final Shot, R15 Insomnia and R19 Dizziness at night: the card step, its effects and the dizzy steps.
import { expect, test } from 'vitest';
import { advise, evolve, morningItems, offeredTiles, resolveNight, stepStatus, type Game, type RoleId } from '../../../src/engine/index.ts';
import { cmd, more } from '../../fixtures/engine.ts';
import { typesSince } from '../../fixtures/day.ts';
import { draw, outByVote, publish } from '../../fixtures/cards.ts';
import {
  ALL,
  BASE,
  BG,
  alive,
  cast,
  confirm,
  keyOf,
  night,
  player,
  stepIndex,
  toNextNight,
  tryCmd,
  type G,
  type NightInputs,
} from '../../fixtures/night.ts';

// BASE: p1 Godfather, p2 Dr. Lecter, p3 Simple mafia, p4 Doctor, p5 Detective, p6 Professional, p7 Die-hard,
// p8 Psychiatrist, p9 and p10 Simple citizens. BG: BASE with the Bodyguard on p3. ALL: p1 Godfather,
// p2 Dr. Lecter, p3 Joker, p4 Bodyguard, p5 Simple mafia, p6 Doctor, p7 Detective, p8 Professional, p9 Die-hard,
// p10 Psychiatrist, p11 Seller, p12 Sleepwalker, p13 Mayor, p14-16 Simple citizens.
const refused = (key: string) => ({ ok: false, refused: { key } });
/** BASE with the Sleepwalker on p8. */
const SW: RoleId[] = BASE.map((r) => (r === 'psychiatrist' ? 'sleepwalker' : r));

/** Day 1 with one card in the deck: `out` voted out and the card drawn. */
const drawnBy = (roles: RoleId[], card: 'finalShot' | 'dizziness' | 'insomnia', out = 'p10'): G =>
  draw(outByVote(cast(roles, { cards: [card] }), out));
const line = (g: G, key: string) => resolveNight(g.state).lines.find((l) => l.key === key);
/** The night after a Dizziness draw on day 1, with `dizzy` chosen on the card step and these inputs. */
const dizzyNight = (roles: RoleId[], dizzy: string, inputs: NightInputs, out = 'p10') =>
  night(drawnBy(roles, 'dizziness', out), { card: dizzy, ...inputs });
const status = (g: G, slot: RoleId) => stepStatus(g.state, stepIndex(g.state, slot));

test('[R13] Final Shot active and the Sleepwalker sacrifices himself: the drawer shoots citizen C and C lives', () => {
  const n = night(drawnBy(SW, 'finalShot'), { card: 'p9', sleepwalker: 'use' });
  expect(line(n, 'death:p9')).toMatchObject({ outcome: { key: 'lives' }, reason: { key: 'finalShotVoid' } });
  const c = confirm(n);
  expect(alive(c, 'p9')).toBe(true);
  expect(alive(c, 'p8')).toBe(false);
});

test('[R14] Final Shot active: the night opens with the drawer\'s step and the mafia step offers no shot', () => {
  const g = drawnBy(BASE, 'finalShot');
  const n = more(g, [cmd('callNight', {})]);
  expect(n.state.night?.steps[0]).toEqual({ kind: 'card', card: 'finalShot', playerId: 'p10' });
  const a = advise(n.state, 0);
  expect(a.key).toBe('0:card');
  expect(a.fake).toBeNull();
  // Every living player may be shot, mafia included.
  expect(a.tiles.map((t) => t.playerId)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9']);
  expect(a.tiles.find((t) => t.playerId === 'p7')?.chips).toEqual([{ key: 'dieHardShieldWhole', tone: 'amber' }]);
  const m = stepIndex(n.state, 'mafia');
  expect(offeredTiles(n.state, m)).toEqual([]);
  expect(advise(n.state, m).notes).toContainEqual({ key: 'noMafiaShot', tone: 'neutral' });
  const walked = night(g, { card: null }, 'mafia');
  expect(tryCmd(walked, cmd('setNightInput', { step: keyOf(walked.state, 'mafia'), choice: { target: 'p9' } }))).toEqual(
    refused('notATarget'),
  );
  expect(more(walked, [cmd('setNightInput', { step: keyOf(walked.state, 'mafia'), choice: { target: null } })]).state.night?.inputs).toMatchObject({
    [keyOf(walked.state, 'mafia')]: { target: null },
  });
  // Without the card the night has no card step.
  const plain = more(outByVote(cast(BASE, { cards: [] }), 'p10'), [cmd('callNight', {})]);
  expect(plain.state.night?.steps.some((s) => s.kind === 'card')).toBe(false);
});

test('[R14] Final Shot at Simple mafia M with Dr. Lecter saving M: M dies', () => {
  const n = night(drawnBy(BASE, 'finalShot'), { card: 'p3', drLecter: 'p3' });
  expect(line(n, 'death:p3')).toMatchObject({ outcome: { key: 'dies' }, reason: { key: 'finalShot' } });
  expect(alive(confirm(n), 'p3')).toBe(false);
});

test('[R14] Final Shot at citizen C with the Doctor saving C: C lives', () => {
  const n = night(drawnBy(BASE, 'finalShot'), { card: 'p9', doctor: 'p9' });
  expect(line(n, 'death:p9')).toMatchObject({ outcome: { key: 'lives' }, reason: { key: 'finalShotSaved' } });
  expect(alive(confirm(n), 'p9')).toBe(true);
  // Without the save he dies.
  expect(alive(confirm(night(drawnBy(BASE, 'finalShot'), { card: 'p9' })), 'p9')).toBe(false);
});

test('[R14] Final Shot at the Die-hard, shield whole, no Doctor save: he lives and his shield breaks', () => {
  const n = night(drawnBy(BASE, 'finalShot'), { card: 'p7' });
  expect(line(n, 'death:p7')).toMatchObject({ outcome: { key: 'lives' }, reason: { key: 'finalShotShield' } });
  expect(line(n, 'shield:p7')).toMatchObject({ outcome: { key: 'shieldBreaks' }, reason: { key: 'finalShotShield' } });
  const c = confirm(n);
  expect(alive(c, 'p7')).toBe(true);
  expect(player(c, 'p7').shieldBroken).toBe(true);
});

test('[R14] Final Shot at the Godfather with the Bodyguard alive: the Godfather dies, no redirect', () => {
  const n = night(drawnBy(BG, 'finalShot'), { card: 'p1', drLecter: 'p1' });
  const c = confirm(n);
  expect(alive(c, 'p1')).toBe(false);
  expect(alive(c, 'p3')).toBe(true);
  expect(c.state.night?.confirmed?.effects.deaths).toEqual(['p1']);
});

test('[R15] Insomnia active: ending the day goes to the next day without a night script and every use is unchanged', () => {
  const g = drawnBy(ALL, 'insomnia', 'p16');
  const uses = g.state.players.map((p) => ({ ...p.uses }));
  const n = more(g, [cmd('callNight', {})]);
  expect(typesSince(n, g.events.length)).toEqual(['NightCalled', 'NightStarted', 'NightConfirmed']);
  expect(n.events.at(-2)?.payload).toEqual({ n: 1, script: [], fakeWakePausesMs: [], insomnia: true });
  expect(n.state.night).toMatchObject({ n: 1, steps: [], insomnia: true });
  expect(n.state.night?.confirmed?.effects).toEqual({
    deaths: [],
    shieldBreaks: [],
    spentUses: [],
    silenced: [],
    purchase: null,
    dizziness: null,
    inquiry: null,
  });
  expect(n.state.phase).toBe('morning');
  expect(morningItems(n.state)).toEqual([]);
  const d = toNextNight(n);
  expect(d.state.day?.n).toBe(2);
  expect(d.state.players.map((p) => p.uses)).toEqual(uses);
  expect(d.state.players.filter((p) => !p.alive).map((p) => p.id)).toEqual(['p16']);
  expect(d.state.players.some((p) => p.silencedDay === 2)).toBe(false);
});

test('[R15] Insomnia active: the Sleepwalker still has his use the next day', () => {
  const d = toNextNight(more(drawnBy(SW, 'insomnia'), [cmd('callNight', {})]));
  expect(player(d, 'p8').uses.sacrifice ?? 0).toBe(0);
  const n = more(d, [cmd('callNight', {})]);
  expect(stepStatus(n.state, stepIndex(n.state, 'sleepwalker'))).toBeNull();
});

test('[R19] the Doctor is dizzy: he saves citizen C, the mafia shoot C, C dies', () => {
  const n = dizzyNight(BASE, 'p4', { doctor: 'p9', mafia: 'p9' });
  expect(status(n, 'doctor')).toEqual({ key: 'dizzy' });
  expect(line(n, 'dizzy:p4')).toMatchObject({ outcome: { key: 'dizzied' }, reason: { key: 'dizziness' } });
  const c = confirm(n);
  expect(alive(c, 'p9')).toBe(false);
  expect(c.state.night?.confirmed?.effects.dizziness).toBe('p4');
});

test('[R19] the Doctor is dizzy and saves himself: no effect, his self-save is spent', () => {
  const n = dizzyNight(BASE, 'p4', { doctor: 'p4', mafia: 'p4' });
  const c = confirm(n);
  expect(alive(c, 'p4')).toBe(false);
  expect(c.state.night?.confirmed?.effects.spentUses).toContainEqual({ playerId: 'p4', kind: 'self', count: 1 });
  expect(player(c, 'p4').uses.self).toBe(1);
});

test('[R19] the Detective is dizzy: asked about Simple mafia M, the answer is a fixed "citizen" with a note that it is not real', () => {
  const n = dizzyNight(BASE, 'p5', { detective: 'p3' });
  const i = stepIndex(n.state, 'detective');
  expect(n.state.night?.inputs[keyOf(n.state, 'detective')]).toEqual({ target: 'p3', answer: 'citizen' });
  const a = advise(n.state, i);
  expect(a.fake).toEqual({ key: 'dizzy' });
  expect(a.answer).toBe('citizen');
  expect(a.notes).toContainEqual({ key: 'answerNotReal', tone: 'amber' });
  expect(line(n, 'answer:p3')).toMatchObject({ outcome: { key: 'saysCitizen' }, reason: { key: 'dizzyAnswer' } });
});

test('[R19] the Professional is dizzy: he shoots citizen C and nobody dies, the Professional included', () => {
  const c = confirm(dizzyNight(BASE, 'p6', { professional: 'p9', mafia: null }));
  expect(c.state.night?.confirmed?.effects.deaths).toEqual([]);
  expect(alive(c, 'p6')).toBe(true);
  expect(alive(c, 'p9')).toBe(true);
  // A dizzy Professional's shot at the mafia does nothing either.
  expect(confirm(dizzyNight(BASE, 'p6', { professional: 'p3' })).state.night?.confirmed?.effects.deaths).toEqual([]);
});

test('[R19] the Sleepwalker is dizzy: he sacrifices himself, the mafia act normally, he lives and his use is spent', () => {
  const n = dizzyNight(SW, 'p8', { sleepwalker: 'use', mafia: 'p9', drLecter: 'p3' });
  expect(status(n, 'sleepwalker')).toEqual({ key: 'dizzy' });
  expect(status(n, 'drLecter')).toBeNull();
  expect(stepStatus(n.state, stepIndex(n.state, 'mafia'))).toBeNull();
  const c = confirm(n);
  expect(alive(c, 'p9')).toBe(false);
  expect(alive(c, 'p8')).toBe(true);
  expect(player(c, 'p8').uses.sacrifice).toBe(1);
});

test('[R19] the Die-hard with a whole shield is dizzy: the mafia shoot him, he lives and his shield breaks', () => {
  const c = confirm(dizzyNight(BASE, 'p7', { mafia: 'p7' }));
  expect(alive(c, 'p7')).toBe(true);
  expect(player(c, 'p7').shieldBroken).toBe(true);
});

test('[R19] a dizzy player\'s step is marked dizzy; the Joker\'s, Psychiatrist\'s, Seller\'s and Die-hard\'s choices are spent with no effect', () => {
  // Joker p3 marks citizen p14; the Detective asks about p14 and the answer stays "citizen".
  const joker = dizzyNight(ALL, 'p3', { joker: 'p14', detective: 'p14' }, 'p16');
  expect(status(joker, 'joker')).toEqual({ key: 'dizzy' });
  expect(joker.state.night?.inputs[keyOf(joker.state, 'detective')]).toEqual({ target: 'p14', answer: 'citizen' });
  const cj = confirm(joker);
  expect(player(cj, 'p3').uses.markCitizen).toBe(1);
  expect(cj.state.night?.confirmed?.lines.find((l) => l.key === 'answer:p14')?.outcome).toEqual({ key: 'saysCitizen' });
  // Psychiatrist p10 silences p14: nobody is silenced, one silence spent.
  const cp = confirm(dizzyNight(ALL, 'p10', { psychiatrist: 'p14' }, 'p16'));
  expect(cp.state.night?.confirmed?.effects.silenced).toEqual([]);
  expect(player(cp, 'p10').uses.silence).toBe(1);
  // Seller p11 buys the Doctor p6: nothing bought, the purchase spent.
  const cs = confirm(dizzyNight(ALL, 'p11', { seller: 'p6' }, 'p16'));
  expect(cs.state.night?.confirmed?.effects.purchase).toBeNull();
  expect(player(cs, 'p6').bought).toBe(false);
  expect(player(cs, 'p11').uses.buy).toBe(1);
  // Die-hard p9 asks for an inquiry: none given, one spent.
  const cd = confirm(dizzyNight(ALL, 'p9', { dieHard: 'use' }, 'p16'));
  expect(cd.state.night?.confirmed?.effects.inquiry).toBeNull();
  expect(player(cd, 'p9').uses.inquiry).toBe(1);
  expect(morningItems(cd.state).map((m) => m.item)).toEqual(['end', 'dead']);
  // The dizzy step offers its real targets, greyed tiles included: the Joker's spent citizen mark.
  const night2 = dizzyNight(ALL, 'p3', {}, 'p16');
  expect(offeredTiles(night2.state, stepIndex(night2.state, 'joker')).length).toBe(15);
});

test('[R19] dizziness covers that night and the next day only, and nothing published names it', () => {
  // Day 2: p10 voted out draws Dizziness; night 2 the Psychiatrist p8 is made dizzy.
  let g = toNextNight(confirm(night(cast(BASE, { cards: ['dizziness'] }), { mafia: null })));
  g = publish(draw(outByVote(g, 'p10')));
  expect(g.state.published.card).toBe('dizziness');
  const from = g.events.length;
  const n = night(g, { card: 'p8', psychiatrist: 'p9' });
  expect(status(n, 'psychiatrist')).toEqual({ key: 'dizzy' });
  const c = confirm(n);
  expect(player(c, 'p8').dizzyUntil).toEqual({ night: 2, day: 3 });
  expect(morningItems(c.state).flatMap((m) => m.players ?? [])).not.toContain('p8');
  const d3 = toNextNight(c);
  expect(d3.state.day?.n).toBe(3);
  // Night 3: the Psychiatrist acts again.
  const n3 = more(d3, [cmd('callNight', {})]);
  expect(n3.state.night?.steps[0].kind).not.toBe('card');
  expect(stepStatus(n3.state, stepIndex(n3.state, 'psychiatrist'))).toBeNull();
  // Nothing public ever named p8, even with the card published.
  let s: Game = g.state;
  for (const e of n3.events.slice(from)) {
    s = evolve(s, e);
    expect(JSON.stringify(s.published)).not.toContain('p8');
  }
});

test('[R19] the card step\'s choice changed after later steps: the dizzy step and its effects follow', () => {
  // Doctor p4 made dizzy, saves himself; God then moves the dizziness to the Professional p6.
  const n = dizzyNight(BASE, 'p4', { doctor: 'p4', professional: 'p9', mafia: 'p4' });
  expect(status(n, 'doctor')).toEqual({ key: 'dizzy' });
  const moved = more(n, [cmd('setNightInput', { step: '0:card', choice: { target: 'p6' } })]);
  expect(status(moved, 'doctor')).toBeNull();
  expect(status(moved, 'professional')).toEqual({ key: 'dizzy' });
  const c = confirm(moved);
  // The Doctor's save now counts; the Professional's shot at a citizen does nothing.
  expect(alive(c, 'p4')).toBe(true);
  expect(alive(c, 'p6')).toBe(true);
  expect(c.state.night?.confirmed?.effects.dizziness).toBe('p6');
  // "No action" on the card step: nobody is dizzy.
  const none = confirm(more(n, [cmd('setNightInput', { step: '0:card', choice: { target: null } })]));
  expect(none.state.night?.confirmed?.effects.dizziness).toBeNull();
  expect(none.state.players.some((p) => p.dizzyUntil)).toBe(false);
  // The dizzy line cannot be overridden.
  expect(tryCmd(n, cmd('overrideOutcome', { line: 'dizzy:p4', outcome: { key: 'none' } }))).toEqual(refused('badOverride'));
  // The card step takes a target or "no action" only.
  expect(tryCmd(n, cmd('setNightInput', { step: '0:card', choice: { target: null, option: 'use' } }))).toEqual(refused('badCommand'));
  expect(tryCmd(n, cmd('setNightInput', { step: '0:card', choice: { target: 'p10' } }))).toEqual(refused('notATarget'));
});
