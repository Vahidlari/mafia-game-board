// R17 Green Path, R18 Red Carpet and R19, R21 Dizziness by day: the hooks the next day's votes and Mayor read.
import { expect, test } from 'vitest';
import {
  accusationList,
  addedToDefense,
  defenseOrder,
  excludedFromAccusation,
  mayorCall,
  thresholds,
  uncountedVoters,
  voteSheet,
  type RoleId,
} from '../../../src/engine/index.ts';
import { cmd, more } from '../../fixtures/engine.ts';
import { accuse, leave, toDefense, typesSince, vote } from '../../fixtures/day.ts';
import { choose, draw, outByVote } from '../../fixtures/cards.ts';
import { BASE, alive, cast, fullNight, player, tryCmd, type G, type NightInputs } from '../../fixtures/night.ts';

// BASE: p1 Godfather, p2 Dr. Lecter, p3 Simple mafia, p4 Doctor, p5 Detective, p6 Professional, p7 Die-hard,
// p8 Psychiatrist, p9 and p10 Simple citizens. MAY: BASE with the Mayor on p10.
const MAY: RoleId[] = [...BASE.slice(0, 9), 'mayor'];
const sheet = (g: G) => {
  const s = voteSheet(g.state);
  if (!s) throw new Error('no vote');
  return s;
};
const open = (g: G) => more(g, [cmd('openVote', { kind: 'accusation' })]);

/** Day 2 after a quiet night 1: `out` voted out, the card drawn and `target` chosen; then night 2 with `inputs`. */
function dayThree(card: 'greenPath' | 'redCarpet', target: string, inputs: NightInputs = { mafia: null }, out = 'p10'): G {
  let g = fullNight(cast(BASE, { cards: [card] }), { mafia: null });
  expect(g.state.day?.n).toBe(2);
  g = choose(draw(outByVote(g, out)), { target });
  // The card acts on the next day only.
  expect(excludedFromAccusation(g.state).size + addedToDefense(g.state).size).toBe(0);
  g = fullNight(g, inputs);
  expect(g.state.day?.n).toBe(3);
  return g;
}

/** Day 3 with `dizzy` made dizzy on night 2 by a Dizziness drawn on day 2 by `out`. */
function dizzyDayThree(roles: RoleId[], dizzy: string, out: string): G {
  let g = fullNight(cast(roles, { cards: ['dizziness'] }), { mafia: null });
  g = draw(outByVote(g, out));
  g = fullNight(g, { card: dizzy, mafia: null });
  expect(g.state.day?.n).toBe(3);
  return g;
}

test('[R17] the drawer on day 2 chose P: the accusation vote of day 3 does not offer P', () => {
  const g = dayThree('greenPath', 'p9');
  expect([...excludedFromAccusation(g.state)]).toEqual(['p9']);
  expect(accusationList(g.state)).not.toContain('p9');
  const o = open(g);
  expect(o.state.day?.vote?.accused).toEqual(['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8']);
  expect(tryCmd(o, cmd('setVoteCounts', { counts: { p9: 5 } }))).toEqual({ ok: false, refused: { key: 'badCommand' } });
  // Day 4: the card is over.
  const d4 = fullNight(g, { mafia: null });
  expect(accusationList(d4.state)).toContain('p9');
});

test('[R17] the drawer on day 2 chose P and P died that night: on day 3 the card has no effect', () => {
  const g = dayThree('greenPath', 'p9', { mafia: 'p9' });
  expect(alive(g, 'p9')).toBe(false);
  expect(excludedFromAccusation(g.state).size).toBe(0);
  expect(open(g).state.day?.vote?.accused).toEqual(['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8']);
  // A Green Path player who leaves the table by day is not offered either way.
  const left = leave(dayThree('greenPath', 'p8'), 'p8');
  expect(excludedFromAccusation(left.state).size).toBe(0);
});

test('[R18] the drawer on day 2 chose P: day 3\'s accusation sends nobody, P alone is in defense and the one-accused vote follows', () => {
  const g = dayThree('redCarpet', 'p9');
  expect([...addedToDefense(g.state)]).toEqual(['p9']);
  const a = accuse(g, {});
  expect(a.events.at(-1)).toMatchObject({ type: 'VoteApplied', payload: { outcome: { kind: 'defense', players: ['p9'] } } });
  expect(a.state.day?.stage).toBe('defense');
  expect(defenseOrder(a.state)).toEqual(['p9']);
  const o = more(a, [cmd('openVote', { kind: 'elimination' })]);
  expect(o.state.day?.vote).toMatchObject({ kind: 'elimination', visibility: 'open', accused: ['p9'] });
  expect(sheet(o).needed).toBe(thresholds(o.state).elimination);
  expect(thresholds(o.state)).toMatchObject({ living: 9, eligible: 8, elimination: 4 });
  // A Red Carpet player who died that night: no effect.
  const dead = dayThree('redCarpet', 'p9', { mafia: 'p9' });
  expect(addedToDefense(dead.state).size).toBe(0);
  expect(accuse(dead, {}).state.day?.stage).toBe('over');
});

test('[R18] the drawer on day 2 chose P: day 3\'s accusation sends Q, P and Q are both in defense', () => {
  const g = dayThree('redCarpet', 'p9');
  const a = accuse(g, { p8: thresholds(g.state).accusation });
  expect(a.state.day?.defense).toEqual(['p8', 'p9']);
  expect(more(a, [cmd('openVote', { kind: 'elimination' })]).state.day?.vote?.accused).toEqual(['p8', 'p9']);
  // P in the accusation too: listed once.
  expect(accuse(g, { p8: 5, p9: 5 }).state.day?.defense).toEqual(['p8', 'p9']);
});

test('[R19] P dizzy on day 3 with 9 voting: P\'s hand for Q is left out of Q\'s count; the sheet marks P uncounted and the threshold stays', () => {
  const g = dizzyDayThree(BASE, 'p8', 'p10');
  expect(player(g, 'p8').dizzyUntil).toEqual({ night: 2, day: 3 });
  expect([...uncountedVoters(g.state)]).toEqual(['p8']);
  // Q = p9 got 5 hands, one of them P's: God enters the 4 counted.
  const s = sheet(more(open(g), [cmd('setVoteCounts', { counts: { p9: 4 } })]));
  expect(s.uncounted).toEqual(['p8']);
  expect(s.needed).toBe(5);
  expect(thresholds(g.state).accusation).toBe(5);
  expect(s.outcome).toEqual({ kind: 'nobody' });
  // Several accused: the expected sum drops by the dizzy voter, the eligible count does not.
  const d = toDefense(g, ['p1', 'p2']);
  const e = sheet(more(d, [cmd('openVote', { kind: 'elimination' }), cmd('setVoteCounts', { counts: { p1: 4, p2: 2 } })]));
  expect(e.uncounted).toEqual(['p8']);
  expect(e.sum).toEqual({ entered: 6, expected: 6 });
  expect(thresholds(d.state).eligible).toBe(7);
  // Day 4: counted again.
  const d4 = fullNight(g, { mafia: null });
  expect(uncountedVoters(d4.state).size).toBe(0);
  expect(sheet(open(d4)).uncounted).toEqual([]);
});

test('[R19] the Mayor is dizzy on day 3: his power does nothing and is spent', () => {
  const g = dizzyDayThree(MAY, 'p10', 'p9');
  const d = toDefense(g, ['p7', 'p8']);
  const call = mayorCall(d.state);
  expect(call).toEqual({
    due: true,
    effective: false,
    dizzy: true,
    chips: [
      { key: 'mayorCall', tone: 'neutral' },
      { key: 'mayorDizzy', tone: 'amber' },
    ],
  });
  const m = more(d, [cmd('callMayor', { choice: { eliminate: 'p7' } })]);
  expect(typesSince(m, d.events.length)).toEqual(['MayorCalled']);
  expect(m.events.at(-1)?.payload).toEqual({ choice: { eliminate: 'p7' }, effective: false, spent: true });
  expect(alive(m, 'p7')).toBe(true);
  expect(player(m, 'p10').uses.mayor).toBe(1);
  expect(m.state.day?.stage).toBe('defense');
  expect(m.state.published.outcome).toEqual({ kind: 'defense', players: ['p7', 'p8'] });
  // The vote runs; a cancel would have been spent the same way.
  expect(vote(m, { p7: 5, p8: 1 }).state.day?.eliminated).toEqual({ playerId: 'p7', cause: 'vote' });
  const c = more(d, [cmd('callMayor', { choice: 'cancel' })]);
  expect(c.events.at(-1)?.payload).toEqual({ choice: 'cancel', effective: false, spent: true });
  expect(c.state.day?.stage).toBe('defense');
  // A pass spends nothing.
  const p = more(d, [cmd('callMayor', { choice: 'pass' })]);
  expect(p.events.at(-1)?.payload).toEqual({ choice: 'pass', effective: false });
  expect(player(p, 'p10').uses.mayor ?? 0).toBe(0);
});

test('[R21] 9 alive and voter V dizzy: P\'s 5 hands include V\'s, God enters the 4 counted, P does not go to defense', () => {
  const g = dizzyDayThree(BASE, 'p5', 'p10');
  expect(thresholds(g.state)).toMatchObject({ living: 9, accusation: 5 });
  const a = more(open(g), [cmd('setVoteCounts', { counts: { p9: 4 } })]);
  expect(sheet(a).uncounted).toEqual(['p5']);
  expect(sheet(a).outcome).toEqual({ kind: 'nobody' });
  expect(more(a, [cmd('applyVote', {})]).state.day?.stage).toBe('over');
});
