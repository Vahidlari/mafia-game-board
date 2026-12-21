// S17 recap(events): the timeline of a game, night by night and day by day, read from the event log only. Every
// input is frozen; the recap names players by id and never names a role.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { ROLE_IDS, type Command, type GameEvent, type RoleId } from '../../../src/engine/index.ts';
import { recap, type Recap, type RecapItem } from '../../../src/engine/recap.ts';
import { cmd, deepFreeze, more } from '../../fixtures/engine.ts';
import { choose, draw, outByVote, publish } from '../../fixtures/cards.ts';
import { at, toDefense, vote } from '../../fixtures/day.ts';
import { ALL, BASE, BG, cast, confirm, fullNight, night, toNextNight, type G } from '../../fixtures/night.ts';
import { fixtureFile, type FixtureGame } from '../../fixtures/games/build.ts';

// BASE: p1 Godfather, p2 Dr. Lecter, p3 Simple mafia, p4 Doctor, p5 Detective, p6 Professional, p7 Die-hard,
// p8 Psychiatrist, p9 and p10 Simple citizens. BG: the same with p3 the Bodyguard.
// ALL: p1 Godfather, p2 Dr. Lecter, p3 Joker, p4 Bodyguard, p5 Simple mafia, p6 Doctor, p7 Detective,
// p8 Professional, p9 Die-hard, p10 Psychiatrist, p11 Seller, p12 Sleepwalker, p13 Mayor, p14 to p16 Simple citizens.

const load = (name: 'end' | 'endRecap' | 'endLong'): GameEvent[] =>
  deepFreeze((JSON.parse(readFileSync(fixtureFile(name), 'utf8')) as FixtureGame).events);
const of = (g: G): Recap => recap(deepFreeze(structuredClone(g.events)));
const round = (r: Recap, phase: 'night' | 'day', n: number): RecapItem[] => {
  const found = r.rounds.find((x) => x.phase === phase && x.n === n);
  if (!found) throw new Error(`no ${phase} ${n}`);
  return found.items;
};
const acts = (items: RecapItem[]) => items.filter((i) => i.kind === 'act');
const ofKind = <K extends RecapItem['kind']>(items: RecapItem[], kind: K) => items.filter((i): i is Extract<RecapItem, { kind: K }> => i.kind === kind);
const roleIdsIn = (x: unknown): string[] => {
  const out: string[] = [];
  const walk = (y: unknown) => {
    if (typeof y === 'string' && (ROLE_IDS as readonly string[]).includes(y)) out.push(y);
    else if (Array.isArray(y)) y.forEach(walk);
    else if (y && typeof y === 'object') Object.values(y).forEach(walk);
  };
  walk(x);
  return out;
};
const ITEM_KEYS = new Set(['kind', 'act', 'by', 'target', 'who', 'answer', 'how', 'pick', 'cause', 'card', 'right', 'void']);
const keysIn = (r: Recap): string[] => [...new Set(r.rounds.flatMap((x) => x.items.flatMap((i) => Object.keys(i))))];

test('[S17] the recap of the S8 end fixture and of endRecap lists every item kind in the right night or day', () => {
  const end = recap(load('end'));
  expect(end.winner).toBe('citizen');
  expect(end.rounds.map((x) => `${x.phase}${x.n}`)).toEqual(['night0', 'day1', 'night1', 'day2']);
  expect(round(end, 'night', 0)).toEqual([]);
  expect(round(end, 'day', 1)).toEqual([]);
  const n1 = round(end, 'night', 1);
  expect(acts(n1).map((a) => a.act)).toEqual(['mafiaShot', 'silence', 'inquiry']);
  expect(ofKind(n1, 'died')).toHaveLength(1);
  expect(ofKind(round(end, 'day', 2), 'out').map((o) => o.cause)).toEqual(['other', 'other', 'other']);

  const r = recap(load('endRecap'));
  expect(r.winner).toBe('citizen');
  expect(r.rounds.map((x) => `${x.phase}${x.n}`)).toEqual([
    'night0', 'day1', 'night1', 'day2', 'night2', 'day3', 'night3', 'day4', 'night4', 'day5', 'night5', 'day6', 'night6', 'day7', 'night7', 'day8', 'night8', 'day9', 'night9',
  ]);
  const all = r.rounds.flatMap((x) => x.items);
  expect(new Set(all.map((i) => i.kind))).toEqual(new Set(['act', 'died', 'saved', 'challenge', 'defense', 'stays', 'tie', 'noElimination', 'out', 'mayorCall', 'card']));
  expect(new Set(acts(all).map((a) => a.act))).toEqual(new Set(['mafiaShot', 'finalShot', 'dizziness', 'save', 'mark', 'ask', 'shoot', 'silence', 'buy', 'sacrifice', 'inquiry']));
  expect(new Set(ofKind(all, 'saved').map((s) => s.how))).toEqual(new Set(['save', 'lecter', 'shield', 'sacrifice']));
  expect(new Set(ofKind(all, 'out').map((s) => s.cause))).toEqual(new Set(['vote', 'lottery', 'other']));
  expect(ofKind(all, 'card').map((c) => c.card)).toEqual(['greenPath', 'insomnia', 'redCarpet', 'beautifulMind', 'dizziness', 'finalShot']);
  // Day 1: both challenges, the defense, the vote and the draw, in order.
  expect(round(r, 'day', 1)).toEqual([
    { kind: 'challenge', who: 'p3' },
    { kind: 'challenge', who: 'p5' },
    { kind: 'defense', who: ['p4'] },
    { kind: 'out', who: 'p4', cause: 'vote' },
    { kind: 'card', who: 'p4', card: 'greenPath', target: 'p6' },
  ]);
  // Night 2 is the Insomnia night; night 9 opens with the Final Shot; night 7 with the Dizziness pick.
  expect(r.rounds.find((x) => x.phase === 'night' && x.n === 2)).toEqual({ phase: 'night', n: 2, insomnia: true, items: [] });
  expect(round(r, 'night', 9)[0]).toEqual({ kind: 'act', act: 'finalShot', by: 'p11', target: 'p1' });
  expect(round(r, 'night', 9)).toContainEqual({ kind: 'died', who: 'p1' });
  expect(round(r, 'night', 7)[0]).toEqual({ kind: 'act', act: 'dizziness', by: 'p8', target: 'p6' });
  // Day 3: the Mayor's cancel; day 4: the Detective stays; day 8: nobody is eliminated.
  expect(round(r, 'day', 3)).toEqual([{ kind: 'defense', who: ['p6', 'p11'] }, { kind: 'mayorCall', pick: 'cancel' }]);
  expect(round(r, 'day', 4)).toEqual([{ kind: 'defense', who: ['p6'] }, { kind: 'stays', who: 'p6' }]);
  expect(round(r, 'day', 8)).toEqual([{ kind: 'defense', who: ['p2'] }, { kind: 'out', who: 'p2', cause: 'other' }, { kind: 'noElimination' }]);
  for (const k of keysIn(r)) expect(ITEM_KEYS.has(k), k).toBe(true);
  expect(roleIdsIn(r)).toEqual([]);
});

test('[R5] [R6] [R7] [R10] shots give an act and «died», or «saved: doctor | shield»; the Bodyguard taking the shot dies', () => {
  let g = cast(BG);
  // Night 1: the Doctor saves the mafia's target.
  g = fullNight(g, { mafia: 'p9', doctor: 'p9' });
  // Night 2: the Die-hard's whole shield holds; night 3: the mafia shot kills; the Professional's shot at the Godfather
  // goes to the Bodyguard.
  g = fullNight(g, { mafia: 'p7', doctor: 'p4' });
  g = fullNight(g, { mafia: 'p10', doctor: 'p8', professional: 'p1' });
  const r = of(g);
  expect(round(r, 'night', 1)).toEqual([
    { kind: 'act', act: 'mafiaShot', target: 'p9' },
    { kind: 'act', act: 'save', by: 'p4', target: 'p9' },
    { kind: 'saved', who: 'p9', how: 'save' },
  ]);
  expect(round(r, 'night', 2)).toEqual([
    { kind: 'act', act: 'mafiaShot', target: 'p7' },
    { kind: 'act', act: 'save', by: 'p4', target: 'p4' },
    { kind: 'saved', who: 'p7', how: 'shield' },
  ]);
  expect(round(r, 'night', 3)).toEqual([
    { kind: 'act', act: 'mafiaShot', target: 'p10' },
    { kind: 'act', act: 'save', by: 'p4', target: 'p8' },
    { kind: 'act', act: 'shoot', by: 'p6', target: 'p1' },
    { kind: 'died', who: 'p3' },
    { kind: 'died', who: 'p10' },
  ]);
});

test('[R8] [R9] the Professional\'s act, his own death on a citizen, and a Lecter save as «saved: lecter»', () => {
  let g = cast(BASE);
  g = fullNight(g, { drLecter: 'p3', professional: 'p3' });
  g = fullNight(g, { professional: 'p9' });
  const r = of(g);
  expect(round(r, 'night', 1)).toEqual([
    { kind: 'act', act: 'save', by: 'p2', target: 'p3' },
    { kind: 'act', act: 'shoot', by: 'p6', target: 'p3' },
    { kind: 'saved', who: 'p3', how: 'lecter' },
  ]);
  expect(round(r, 'night', 2)).toEqual([
    { kind: 'act', act: 'shoot', by: 'p6', target: 'p9' },
    { kind: 'died', who: 'p6' },
  ]);
});

test('[R11] [R12] [R25] the Detective\'s act carries the answer given (Godfather, Joker mark); mark, buy and silence acts', () => {
  let g = cast(ALL);
  // Night 1: the Detective asks about the Godfather (citizen); the Joker marks citizen p14 and nobody asks about him.
  g = fullNight(g, { joker: 'p14', detective: 'p1', psychiatrist: 'p15', seller: 'p16' });
  // Night 2: the Joker marks himself, the Detective asks about the Joker: «citizen».
  g = fullNight(g, { joker: 'p3', detective: 'p3' });
  const r = of(g);
  expect(acts(round(r, 'night', 1))).toEqual([
    { kind: 'act', act: 'mark', by: 'p3', target: 'p14' },
    { kind: 'act', act: 'silence', by: 'p10', target: 'p15' },
    { kind: 'act', act: 'buy', by: 'p11', target: 'p16' },
    { kind: 'act', act: 'ask', by: 'p7', target: 'p1', answer: 'citizen' },
  ]);
  expect(acts(round(r, 'night', 2))).toEqual([
    { kind: 'act', act: 'mark', by: 'p3', target: 'p3' },
    { kind: 'act', act: 'ask', by: 'p7', target: 'p3', answer: 'citizen' },
  ]);
  // A mark on a citizen the Detective asks about flips the answer to «mafia».
  const m = of(fullNight(cast(ALL), { joker: 'p15', detective: 'p15' }));
  expect(acts(round(m, 'night', 1)).find((a) => a.act === 'ask')).toEqual({ kind: 'act', act: 'ask', by: 'p7', target: 'p15', answer: 'mafia' });
});

test('[R13] the sacrifice act, the Sleepwalker\'s death and the voided shot as «saved: sleepwalker»', () => {
  const r = of(fullNight(cast(ALL), { sleepwalker: 'use', mafia: 'p14' }));
  expect(round(r, 'night', 1)).toEqual([
    { kind: 'act', act: 'sacrifice', by: 'p12' },
    { kind: 'act', act: 'mafiaShot', target: 'p14' },
    { kind: 'died', who: 'p12' },
    { kind: 'saved', who: 'p14', how: 'sacrifice' },
  ]);
});

test('[R14] [R15] [R30] the Final Shot act opens night n+1; Insomnia is flagged with no items; night 0 has no items', () => {
  // Day 1: p10 voted out, draws the Final Shot; night 1 opens with his shot at p9.
  const shot = night(publish(draw(outByVote(cast(BASE, { cards: ['finalShot'] }), 'p10'))), { card: 'p9' });
  const r = of(toNextNight(confirm(shot)));
  expect(round(r, 'night', 0)).toEqual([]);
  expect(round(r, 'night', 1)).toEqual([
    { kind: 'act', act: 'finalShot', by: 'p10', target: 'p9' },
    { kind: 'died', who: 'p9' },
  ]);
  // Insomnia: the night is in the recap, flagged, with no items.
  const ins = more(publish(draw(outByVote(cast(BASE, { cards: ['insomnia'] }), 'p10'))), [cmd('callNight', {})]);
  const i = of(ins);
  expect(i.rounds.at(-1)).toEqual({ phase: 'night', n: 1, insomnia: true, items: [] });
});

test('[R19] the Dizziness act, and void on the dizzy player\'s acts and on a spent Mayor call', () => {
  // The Doctor is dizzy on night 1: his save is void and the mafia's target dies.
  const dizzy = fullNight(publish(draw(outByVote(cast(ALL, { cards: ['dizziness'] }), 'p14'))), { card: 'p6', mafia: 'p15', doctor: 'p15' });
  const r = of(dizzy);
  expect(round(r, 'night', 1)).toEqual([
    { kind: 'act', act: 'dizziness', by: 'p14', target: 'p6' },
    { kind: 'act', act: 'mafiaShot', target: 'p15' },
    { kind: 'act', act: 'save', by: 'p6', target: 'p15', void: true },
    { kind: 'died', who: 'p15' },
  ]);
  // The Mayor is dizzy on day 2: his cancel has no effect and spends the power.
  let m = fullNight(publish(draw(outByVote(cast(ALL, { cards: ['dizziness'] }), 'p14'))), { card: 'p13' });
  m = toDefense(m, ['p15', 'p16']);
  m = more(m, [cmd('callMayor', { choice: 'cancel' })]);
  expect(round(of(m), 'day', 2)).toEqual([{ kind: 'defense', who: ['p15', 'p16'] }, { kind: 'mayorCall', pick: 'cancel', void: true }]);
});

test('[R26] each challenge is a day item naming only the challenger, before the first speaker and between turns', () => {
  const skip = (g: G, ms: number) => at(g, ms, [cmd('timerElapsed', {}) as Command]);
  let g = at(cast(BASE), 0, [cmd('startChallenge', { playerId: 'p5' })]);
  g = skip(g, 1000);
  g = at(g, 2000, [cmd('startSpeaker', { playerId: 'p1' })]);
  g = skip(g, 3000);
  g = at(g, 4000, [cmd('startChallenge', { playerId: 'p8' })]);
  g = skip(g, 4500);
  g = at(g, 5000, [cmd('startSpeaker', { playerId: 'p2' })]);
  // During p2's turn: still only the challenger.
  g = at(g, 6000, [cmd('startChallenge', { playerId: 'p9' })]);
  expect(round(of(g), 'day', 1)).toEqual([
    { kind: 'challenge', who: 'p5' },
    { kind: 'challenge', who: 'p8' },
    { kind: 'challenge', who: 'p9' },
  ]);
});

test('[R21] [R22] [R23] [R27] defense, stays, tie, noElimination, out (vote, lottery, mayor) and every Mayor call, by day', () => {
  // Day 1: nobody to defense. Night 1 quiet. Day 2: p14 alone stays. Night 2. Day 3: p14 and p15, the Mayor passes, a
  // tie, the lottery puts p15 out.
  let g = cast(ALL);
  g = more(g, [cmd('openVote', { kind: 'accusation' }), cmd('applyVote', {})]);
  g = fullNight(g);
  g = toDefense(g, ['p14']);
  g = vote(g, { p14: 0 });
  g = fullNight(g);
  g = toDefense(g, ['p14', 'p15']);
  g = more(g, [cmd('callMayor', { choice: 'pass' })]);
  g = vote(g, { p14: 3, p15: 3 });
  g = more(g, [cmd('pickLottery', { playerId: 'p15' })]);
  const r = of(g);
  expect(round(r, 'day', 1)).toEqual([{ kind: 'defense', who: [] }]);
  expect(round(r, 'day', 2)).toEqual([{ kind: 'defense', who: ['p14'] }, { kind: 'stays', who: 'p14' }]);
  expect(round(r, 'day', 3)).toEqual([
    { kind: 'defense', who: ['p14', 'p15'] },
    { kind: 'mayorCall', pick: 'pass' },
    { kind: 'tie', who: ['p14', 'p15'] },
    { kind: 'out', who: 'p15', cause: 'lottery' },
  ]);
  // The Mayor eliminates a defendant; a vote out; a defendant who left the table: nobody is eliminated.
  const e = more(toDefense(cast(ALL), ['p14', 'p15']), [cmd('callMayor', { choice: { eliminate: 'p15' } })]);
  expect(round(of(e), 'day', 1)).toEqual([
    { kind: 'defense', who: ['p14', 'p15'] },
    { kind: 'mayorCall', pick: 'eliminate', target: 'p15' },
    { kind: 'out', who: 'p15', cause: 'power' },
  ]);
  expect(roleIdsIn(of(e))).toEqual([]);
  const v = outByVote(cast(BASE), 'p9');
  expect(round(of(v), 'day', 1)).toEqual([{ kind: 'defense', who: ['p9'] }, { kind: 'out', who: 'p9', cause: 'vote' }]);
  const left = more(toDefense(cast(BASE), ['p9']), [cmd('openVote', { kind: 'elimination' }), cmd('eliminate', { playerId: 'p9', cause: 'other' }), cmd('applyVote', {})]);
  expect(round(of(left), 'day', 1)).toEqual([{ kind: 'defense', who: ['p9'] }, { kind: 'out', who: 'p9', cause: 'other' }, { kind: 'noElimination' }]);
  // A Mayor call without effect (the Mayor in defense) is marked void.
  const inDefense = more(toDefense(cast(ALL), ['p13', 'p14']), [cmd('callMayor', { choice: 'cancel' })]);
  expect(round(of(inDefense), 'day', 1)).toContainEqual({ kind: 'mayorCall', pick: 'cancel', void: true });
});

test('[R17] [R18] [R20] card items: Green Path and Red Carpet targets, Beautiful Mind right and wrong, no role named', () => {
  const green = publish(choose(draw(outByVote(cast(BASE, { cards: ['greenPath'] }), 'p10')), { target: 'p9' }));
  expect(ofKind(round(of(green), 'day', 1), 'card')).toEqual([{ kind: 'card', who: 'p10', card: 'greenPath', target: 'p9' }]);
  const red = publish(choose(draw(outByVote(cast(BASE, { cards: ['redCarpet'] }), 'p10')), { target: 'p1' }));
  expect(ofKind(round(of(red), 'day', 1), 'card')).toEqual([{ kind: 'card', who: 'p10', card: 'redCarpet', target: 'p1' }]);
  const mind = (role: RoleId) => publish(choose(draw(outByVote(cast(BASE, { cards: ['beautifulMind'] }), 'p10')), { target: 'p5', role }));
  const right = of(mind('detective'));
  const wrong = of(mind('doctor'));
  expect(ofKind(round(right, 'day', 1), 'card')).toEqual([{ kind: 'card', who: 'p10', card: 'beautifulMind', target: 'p5', right: true }]);
  expect(ofKind(round(wrong, 'day', 1), 'card')).toEqual([{ kind: 'card', who: 'p10', card: 'beautifulMind', target: 'p5', right: false }]);
  expect(roleIdsIn([right, wrong, of(green), of(red)])).toEqual([]);
});

test('[A1] an overridden death line shows as confirmed; recap is pure (same output twice, input unchanged)', () => {
  // The Doctor's save overridden to «dies»; a killing line overridden to «lives» shows as God's decision.
  const saved = night(cast(BASE), { mafia: 'p9', doctor: 'p9' });
  const dies = confirm(more(saved, [cmd('overrideOutcome', { line: 'death:p9', outcome: { key: 'dies' } })]));
  expect(round(of(dies), 'night', 1)).toContainEqual({ kind: 'died', who: 'p9' });
  expect(round(of(dies), 'night', 1)).not.toContainEqual(expect.objectContaining({ kind: 'saved' }));
  const shot = night(cast(BASE), { mafia: 'p10' });
  const lives = confirm(more(shot, [cmd('overrideOutcome', { line: 'death:p10', outcome: { key: 'lives' } })]));
  expect(round(of(lives), 'night', 1)).toEqual([
    { kind: 'act', act: 'mafiaShot', target: 'p10' },
    { kind: 'saved', who: 'p10', how: 'god' },
  ]);
  const events = load('endRecap');
  const before = JSON.stringify(events);
  const a = recap(events);
  const b = recap(events);
  expect(a).toEqual(b);
  expect(a).not.toBe(b);
  expect(JSON.stringify(events)).toBe(before);
  expect(recap(load('endLong')).rounds.filter((x) => x.phase === 'night').length).toBeGreaterThanOrEqual(7);
});
