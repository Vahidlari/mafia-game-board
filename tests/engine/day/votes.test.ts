// R21 accusation vote, R22 elimination vote, R23 death lottery, R24 vote visibility.
import { expect, test } from 'vitest';
import { thresholds, voteSheet } from '../../../src/engine/index.ts';
import { cmd, env, more } from '../../fixtures/engine.ts';
import { leave, speak, toDefense, typesSince, vote } from '../../fixtures/day.ts';
import { BASE, alive, cast, tryCmd, type G } from '../../fixtures/night.ts';

// BASE: p1 Godfather, p2 Dr. Lecter, p3 Simple mafia, p4 Doctor, p5 Detective, p6 Professional, p7 Die-hard,
// p8 Psychiatrist, p9 and p10 Simple citizens.
const refused = (key: string) => ({ ok: false, refused: { key } });
const sheet = (g: G) => {
  const s = voteSheet(g.state);
  if (!s) throw new Error('no vote');
  return s;
};
const counted = (g: G, counts: Record<string, number>, kind: 'accusation' | 'elimination' = 'accusation') =>
  more(g, [cmd('openVote', { kind }), cmd('setVoteCounts', { counts })]);
/** 9 alive: p10 left the table. */
const nine = () => leave(cast(BASE), 'p10');

test('[R21] 9 alive: 5 hands send P to defense, 4 do not', () => {
  const g = counted(nine(), { p9: 5, p8: 4 });
  const s = sheet(g);
  expect(s.needed).toBe(5);
  expect(s.outcome).toEqual({ kind: 'defense', players: ['p9'] });
  expect(s.rows.find((r) => r.playerId === 'p9')?.chips).toEqual([{ key: 'toDefense', tone: 'neutral' }]);
  expect(s.rows.find((r) => r.playerId === 'p8')?.chips).toEqual([]);
  expect(s.notes).toContainEqual({ key: 'threshold', params: { needed: 5, voters: 9 }, tone: 'neutral' });
  const a = more(g, [cmd('applyVote', {})]);
  expect(a.events.at(-1)).toMatchObject({ type: 'VoteApplied', payload: { outcome: { kind: 'defense', players: ['p9'] } } });
  expect(a.state.day?.defense).toEqual(['p9']);
  expect(a.state.day?.stage).toBe('defense');
});

test('[R21] 10 alive: 5 hands send P to defense', () => {
  const g = counted(cast(BASE), { p9: 5 });
  expect(sheet(g).needed).toBe(5);
  expect(sheet(g).outcome).toEqual({ kind: 'defense', players: ['p9'] });
});

test('[R21] V raises for both P and Q: both counts include him', () => {
  // 9 alive: V's hand is in both 5s; hands may add up to more than the voters.
  const g = counted(nine(), { p8: 5, p9: 5 });
  expect(sheet(g).outcome).toEqual({ kind: 'defense', players: ['p8', 'p9'] });
  expect(sheet(g).sum).toBeNull();
  expect(sheet(g).notes.map((n) => n.key)).not.toContain('sumMismatch');
});

test('[R21] thresholds use living and eligible counts, never the counted hands', () => {
  const g = nine();
  expect(thresholds(g.state)).toEqual({ living: 9, eligible: 9, accusation: 5, elimination: 5 });
  const c = counted(g, { p9: 9, p8: 7, p7: 1 });
  expect(thresholds(c.state)).toEqual(thresholds(g.state));
  const d = toDefense(g, ['p8', 'p9']);
  expect(thresholds(d.state)).toEqual({ living: 9, eligible: 7, accusation: 5, elimination: 4 });
  expect(thresholds(counted(d, { p8: 6, p9: 1 }, 'elimination').state)).toEqual(thresholds(d.state));
});

test('[R21] the accusation sheet lists every living player in seat order from the start seat', () => {
  const g = leave(cast(BASE, {}, 3), 'p5');
  const o = more(g, [cmd('openVote', { kind: 'accusation' })]);
  expect(o.state.day?.vote?.accused).toEqual(['p3', 'p4', 'p6', 'p7', 'p8', 'p9', 'p10', 'p1', 'p2']);
  expect(sheet(o).rows.map((r) => r.playerId)).toEqual(o.state.day?.vote?.accused);
  expect(sheet(o).rows.every((r) => r.count === 0)).toBe(true);
});

test('[R22] 9 alive, P alone in defense: 4 of 8 eligible eliminate P, 3 do not', () => {
  const d = toDefense(nine(), ['p9']);
  const four = counted(d, { p9: 4 }, 'elimination');
  expect(sheet(four).needed).toBe(4);
  expect(sheet(four).notes).toContainEqual({ key: 'threshold', params: { needed: 4, voters: 8 }, tone: 'neutral' });
  expect(sheet(four).outcome).toEqual({ kind: 'eliminated', playerId: 'p9' });
  expect(sheet(four).rows[0].chips).toContainEqual({ key: 'eliminated', tone: 'amber' });
  const out = more(four, [cmd('applyVote', {})]);
  expect(typesSince(out, four.events.length)).toEqual(['VoteApplied', 'Eliminated']);
  expect(out.events.at(-1)?.payload).toEqual({ playerId: 'p9', cause: 'vote' });
  expect(alive(out, 'p9')).toBe(false);
  expect(out.state.day?.eliminated).toEqual({ playerId: 'p9', cause: 'vote' });
  expect(out.state.day?.stage).toBe('over');
  const three = vote(d, { p9: 3 });
  expect(three.events.at(-1)).toMatchObject({ type: 'VoteApplied', payload: { outcome: { kind: 'stays', playerId: 'p9' } } });
  expect(alive(three, 'p9')).toBe(true);
  expect(three.state.day?.eliminated).toBeUndefined();
});

test('[R22] P 4, Q 3 with 7 eligible: P is eliminated', () => {
  const d = toDefense(nine(), ['p8', 'p9']);
  expect(thresholds(d.state).eligible).toBe(7);
  const out = vote(d, { p8: 4, p9: 3 });
  expect(out.events.at(-2)).toMatchObject({ type: 'VoteApplied', payload: { outcome: { kind: 'eliminated', playerId: 'p8' } } });
  expect(out.events.at(-1)).toMatchObject({ type: 'Eliminated', payload: { playerId: 'p8', cause: 'vote' } });
  expect(alive(out, 'p9')).toBe(true);
});

test('[R22] P 3, Q 3, R 0 with 6 eligible: P and Q go to the death lottery', () => {
  const d = toDefense(nine(), ['p7', 'p8', 'p9']);
  expect(thresholds(d.state).eligible).toBe(6);
  const c = counted(d, { p7: 3, p8: 3, p9: 0 }, 'elimination');
  expect(sheet(c).outcome).toEqual({ kind: 'tie', players: ['p7', 'p8'] });
  expect(sheet(c).notes).toContainEqual({ key: 'tie', tone: 'amber' });
  const out = more(c, [cmd('applyVote', {})]);
  expect(typesSince(out, c.events.length)).toEqual(['VoteApplied']);
  expect(out.state.day?.stage).toBe('lottery');
  expect(out.state.day?.lottery).toEqual({ tied: ['p7', 'p8'], picks: [] });
  expect(out.state.published.lottery).toEqual({ tied: ['p7', 'p8'], picks: [] });
  // A tie must be settled before the night.
  expect(tryCmd(out, cmd('callNight', {}))).toEqual(refused('wrongStage'));
});

test('[R22] P 4, Q 2 with 7 eligible: the console warns 6 of 7 entered', () => {
  const d = toDefense(nine(), ['p8', 'p9']);
  const c = counted(d, { p8: 4, p9: 2 }, 'elimination');
  expect(sheet(c).sum).toEqual({ entered: 6, expected: 7 });
  expect(sheet(c).notes).toContainEqual({ key: 'sumMismatch', params: { entered: 6, expected: 7 }, tone: 'amber' });
  // A warning, never a block.
  expect(more(c, [cmd('applyVote', {})]).state.day?.eliminated).toEqual({ playerId: 'p8', cause: 'vote' });
  // Counts that add up: no warning.
  expect(sheet(counted(d, { p8: 4, p9: 3 }, 'elimination')).notes.map((n) => n.key)).not.toContain('sumMismatch');
});

test('[R22] nobody in defense: no elimination vote and the day ends without an elimination', () => {
  const c = counted(nine(), { p9: 4, p8: 1 });
  expect(sheet(c).outcome).toEqual({ kind: 'nobody' });
  expect(sheet(c).notes).toContainEqual({ key: 'noDefense', tone: 'neutral' });
  const a = more(c, [cmd('applyVote', {})]);
  expect(a.state.day?.stage).toBe('over');
  expect(a.state.published.outcome).toEqual({ kind: 'nobody' });
  expect(tryCmd(a, cmd('openVote', { kind: 'elimination' }))).toEqual(refused('wrongStage'));
  const n = more(a, [cmd('callNight', {})]);
  expect(typesSince(n, c.events.length)).not.toContain('Eliminated');
  expect(n.state.phase).toBe('night');
});

test('[R22] defense turns run in seat order from the start seat; defendants are not eligible', () => {
  const g = toDefense(cast(BASE, {}, 5), ['p3', 'p9', 'p6']);
  expect(g.state.day?.defense).toEqual(['p6', 'p9', 'p3']);
  const o = more(g, [cmd('openVote', { kind: 'elimination' })]);
  expect(o.state.day?.vote?.accused).toEqual(['p6', 'p9', 'p3']);
  expect(sheet(o).notEligible).toEqual(['p6', 'p9', 'p3']);
  expect(sheet(o).rows[0].chips).toContainEqual({ key: 'notEligible', tone: 'neutral' });
  expect(thresholds(o.state)).toMatchObject({ living: 10, eligible: 7 });
  expect(sheet(o).sum).toEqual({ entered: 0, expected: 7 });
  // Defense turns are not forced before the vote, and each defendant speaks once.
  expect(speak(g, 'p9').state.day?.defended).toEqual(['p9']);
});

test('[R23] P and Q tied, P calls card 2 and it is red: P is eliminated, Q stays', () => {
  const tie = vote(toDefense(nine(), ['p8', 'p9']), { p8: 3, p9: 3 });
  // random 0.5 → card 2 of 2 is red.
  const s = more(tie, [cmd('shuffleLottery', {})], { now: 0, random: () => 0.5 });
  expect(s.events.at(-1)).toMatchObject({ type: 'LotteryShuffled', payload: { redIndex: 2 } });
  expect(s.state.published.lottery).toEqual({ tied: ['p8', 'p9'], picks: [] });
  const p = more(s, [cmd('pickLottery', { playerId: 'p8', card: 2 })]);
  expect(typesSince(p, s.events.length)).toEqual(['LotteryPicked', 'Eliminated']);
  expect(p.events.at(-2)?.payload).toEqual({ playerId: 'p8', card: 2, red: true });
  expect(p.events.at(-1)?.payload).toEqual({ playerId: 'p8', cause: 'lottery' });
  expect(alive(p, 'p8')).toBe(false);
  expect(alive(p, 'p9')).toBe(true);
  expect(p.state.published.lottery).toEqual({ tied: ['p8', 'p9'], picks: [{ playerId: 'p8', card: 2, red: true }] });
  expect(JSON.stringify(p.state.published)).not.toContain('redIndex');
  expect(p.state.day?.stage).toBe('over');
  expect(tryCmd(p, cmd('pickLottery', { playerId: 'p9', card: 1 }))).toEqual(refused('wrongStage'));
});

test('[R23] P, Q and R tied: exactly one is eliminated, for any shuffle', () => {
  const tie = vote(toDefense(nine(), ['p7', 'p8', 'p9']), { p7: 2, p8: 2, p9: 2 });
  expect(tie.state.day?.lottery?.tied).toEqual(['p7', 'p8', 'p9']);
  for (let seed = 1; seed <= 30; seed++) {
    let g = more(tie, [cmd('shuffleLottery', {})], env(seed));
    const red = g.state.day?.lottery?.redIndex ?? 0;
    expect(red).toBeGreaterThanOrEqual(1);
    expect(red).toBeLessThanOrEqual(3);
    // Each tied player calls a card in turn until the red one flips.
    for (const [i, id] of ['p7', 'p8', 'p9'].entries()) {
      if (g.state.day?.stage !== 'lottery') break;
      g = more(g, [cmd('pickLottery', { playerId: id, card: i + 1 })]);
      if (i === 0 && red !== 1) {
        expect(tryCmd(g, cmd('pickLottery', { playerId: 'p8', card: 1 }))).toEqual(refused('cardTaken'));
        expect(tryCmd(g, cmd('shuffleLottery', {}))).toEqual(refused('wrongStage'));
      }
    }
    const out = g.events.slice(tie.events.length).filter((e) => e.type === 'Eliminated');
    expect(out).toHaveLength(1);
    expect(out[0].payload).toEqual({ playerId: ['p7', 'p8', 'p9'][red - 1], cause: 'lottery' });
  }
});

test('[R23] physical cards: God taps the eliminated player', () => {
  const tie = vote(toDefense(nine(), ['p8', 'p9']), { p8: 3, p9: 3 });
  // Without a shuffle a card number is refused; God taps the player who drew red.
  expect(tryCmd(tie, cmd('pickLottery', { playerId: 'p9', card: 1 }))).toEqual(refused('wrongStage'));
  expect(tryCmd(tie, cmd('pickLottery', { playerId: 'p5' }))).toEqual(refused('notATarget'));
  const p = more(tie, [cmd('pickLottery', { playerId: 'p9' })]);
  expect(typesSince(p, tie.events.length)).toEqual(['LotteryPicked', 'Eliminated']);
  expect(p.events.at(-2)?.payload).toEqual({ playerId: 'p9', card: null, red: true });
  expect(alive(p, 'p9')).toBe(false);
  expect(p.state.day?.eliminated).toEqual({ playerId: 'p9', cause: 'lottery' });
});

test('[R24] open accusation vote: after the tally is posted, published shows each accused\'s counted votes', () => {
  const c = counted(nine(), { p9: 5, p8: 2 });
  expect(c.state.day?.vote?.visibility).toBe('open');
  expect(c.state.published.tally).toBeUndefined();
  const p = more(c, [cmd('postTally', {})]);
  expect(p.state.published.tally).toEqual({ p1: 0, p2: 0, p3: 0, p4: 0, p5: 0, p6: 0, p7: 0, p8: 2, p9: 5 });
  // Applying publishes the outcome as well.
  const a = more(p, [cmd('applyVote', {})]);
  expect(a.state.published.outcome).toEqual({ kind: 'defense', players: ['p9'] });
});

test('[R24] closed elimination vote: applying publishes only who was eliminated; the tally cannot be posted', () => {
  const d = toDefense(nine(), ['p8', 'p9']);
  const c = counted(d, { p8: 5, p9: 2 }, 'elimination');
  expect(c.state.day?.vote?.visibility).toBe('closed');
  expect(tryCmd(c, cmd('postTally', {}))).toEqual(refused('voteClosed'));
  const a = more(c, [cmd('applyVote', {})]);
  expect(a.state.published.outcome).toEqual({ kind: 'eliminated', playerId: 'p8' });
  expect(a.state.published.tally).toBeUndefined();
  expect(tryCmd(a, cmd('postTally', {}))).toEqual(refused('voteClosed'));
});

test('[R24] defaults: accusation from the setting, one accused open, several closed; God can switch before the result', () => {
  const closedSetting = more(cast(BASE, { accusationVisibility: 'closed' }), [cmd('openVote', { kind: 'accusation' })]);
  expect(closedSetting.state.day?.vote?.visibility).toBe('closed');
  const one = more(toDefense(nine(), ['p9']), [cmd('openVote', { kind: 'elimination' })]);
  expect(one.state.day?.vote?.visibility).toBe('open');
  const several = more(toDefense(nine(), ['p8', 'p9']), [cmd('openVote', { kind: 'elimination' })]);
  expect(several.state.day?.vote?.visibility).toBe('closed');
  // Switching re-opens the vote: new visibility, counts cleared.
  const entered = more(several, [cmd('setVoteCounts', { counts: { p8: 4 } })]);
  const sw = more(entered, [cmd('openVote', { kind: 'elimination', visibility: 'open' })]);
  expect(sw.state.day?.vote).toMatchObject({ kind: 'elimination', visibility: 'open', counts: {}, accused: ['p8', 'p9'] });
  expect(sw.state.day?.vote?.id).toBe(sw.events.at(-1)?.seq);
  // After the result, no switch; after a posted tally, no switch.
  const applied = more(sw, [cmd('setVoteCounts', { counts: { p8: 4, p9: 3 } }), cmd('applyVote', {})]);
  expect(tryCmd(applied, cmd('openVote', { kind: 'elimination', visibility: 'closed' }))).toEqual(refused('wrongStage'));
  const posted = more(counted(nine(), { p9: 5 }), [cmd('postTally', {})]);
  expect(tryCmd(posted, cmd('openVote', { kind: 'accusation', visibility: 'closed' }))).toEqual(refused('wrongStage'));
  // Votes come in order: no elimination vote before the accusation vote.
  expect(tryCmd(cast(BASE), cmd('openVote', { kind: 'elimination' }))).toEqual(refused('wrongStage'));
  expect(tryCmd(cast(BASE), cmd('applyVote', {}))).toEqual(refused('wrongStage'));
  // Accusation tally on a closed vote is refused.
  const ca = more(closedSetting, [cmd('setVoteCounts', { counts: { p9: 5 } })]);
  expect(tryCmd(ca, cmd('postTally', {}))).toEqual(refused('voteClosed'));
});

// Fix round 1: players removed (cause `other`) after being listed.
test('[R22] the only defendant leaves the table: no elimination vote, the day ends without an elimination', () => {
  const g = leave(toDefense(nine(), ['p9']), 'p8');
  const gone = leave(toDefense(nine(), ['p9']), 'p9');
  expect(more(g, [cmd('openVote', { kind: 'elimination' })]).state.day?.vote?.accused).toEqual(['p9']);
  expect(tryCmd(gone, cmd('openVote', { kind: 'elimination' }))).toEqual(refused('wrongStage'));
  const n = more(gone, [cmd('callNight', {})]);
  expect(n.state.phase).toBe('night');
  // Removed after the vote opened: applying ends the day without an elimination.
  const open = more(toDefense(nine(), ['p9']), [cmd('openVote', { kind: 'elimination' }), cmd('setVoteCounts', { counts: { p9: 8 } })]);
  const left = leave(open, 'p9');
  expect(sheet(left).outcome).toEqual({ kind: 'nobody' });
  const a = more(left, [cmd('applyVote', {})]);
  expect(typesSince(a, left.events.length)).toEqual(['VoteApplied']);
  expect(a.state.day?.stage).toBe('over');
  expect(a.state.day?.eliminated).toBeUndefined();
  expect(more(a, [cmd('callNight', {})]).state.phase).toBe('night');
});

test('[R22] a defendant leaves during the elimination vote: only living defendants are counted', () => {
  const o = more(toDefense(nine(), ['p7', 'p8', 'p9']), [cmd('openVote', { kind: 'elimination' })]);
  const c = more(o, [cmd('setVoteCounts', { counts: { p7: 3, p8: 3, p9: 0 } })]);
  const left = leave(c, 'p8');
  expect(sheet(left).rows.map((r) => r.playerId)).toEqual(['p7', 'p9']);
  expect(sheet(left).outcome).toEqual({ kind: 'eliminated', playerId: 'p7' });
  expect(tryCmd(left, cmd('setVoteCounts', { counts: { p8: 1 } }))).toEqual(refused('notATarget'));
  // The accusation vote: a listed player who left is no longer offered or sent.
  const acc = leave(more(nine(), [cmd('openVote', { kind: 'accusation' }), cmd('setVoteCounts', { counts: { p9: 5 } })]), 'p9');
  expect(sheet(acc).rows.map((r) => r.playerId)).not.toContain('p9');
  expect(sheet(acc).outcome).toEqual({ kind: 'nobody' });
});

test('[R23] a tied player who left the table cannot be picked, and the night can then be called', () => {
  const tie = vote(toDefense(nine(), ['p8', 'p9']), { p8: 3, p9: 3 });
  const left = leave(tie, 'p9');
  expect(tryCmd(left, cmd('pickLottery', { playerId: 'p9' }))).toEqual(refused('notATarget'));
  const shuffled = more(left, [cmd('shuffleLottery', {})], { now: 0, random: () => 0.5 });
  expect(tryCmd(shuffled, cmd('pickLottery', { playerId: 'p9', card: 1 }))).toEqual(refused('notATarget'));
  // Not stuck: with a tied player gone, God may call the night.
  expect(more(left, [cmd('callNight', {})]).state.phase).toBe('night');
  // While every tied player is in the game, the tie must be settled first.
  expect(tryCmd(tie, cmd('callNight', {}))).toEqual(refused('wrongStage'));
});

test('[R23] app cards: once the app has shuffled, a physical tap is refused', () => {
  const tie = vote(toDefense(nine(), ['p7', 'p8', 'p9']), { p7: 2, p8: 2, p9: 2 });
  const s = more(tie, [cmd('shuffleLottery', {})], { now: 0, random: () => 0 }); // card 1 is red
  expect(tryCmd(s, cmd('pickLottery', { playerId: 'p8' }))).toEqual(refused('wrongStage'));
  const white = more(s, [cmd('pickLottery', { playerId: 'p7', card: 2 })]);
  expect(white.events.at(-1)?.payload).toEqual({ playerId: 'p7', card: 2, red: false });
  expect(tryCmd(white, cmd('pickLottery', { playerId: 'p8' }))).toEqual(refused('wrongStage'));
  expect(alive(white, 'p8')).toBe(true);
});
