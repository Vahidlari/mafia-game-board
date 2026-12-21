// R26 (S22): one challenge per living player per round, started by God at any time in the speaking stage: before
// the first speaker, between two turns, during a turn or after the last turn. A long turn in progress waits in the
// challenge and resumes from its remaining time; with none in progress nothing resumes.
import { expect, test } from 'vitest';
import { dayTiles, speakingOrder, type Command } from '../../../src/engine/index.ts';
import { cmd } from '../../fixtures/engine.ts';
import { at, atMs, speak, toDefense } from '../../fixtures/day.ts';
import { BASE, cast, fullNight, tryCmd, type G } from '../../fixtures/night.ts';

// BASE: p1 Godfather, p2 Dr. Lecter, p3 Simple mafia, p4 Doctor, p5 Detective, p6 Professional, p7 Die-hard,
// p8 Psychiatrist, p9 and p10 Simple citizens. Long turn 60 s, challenge 30 s.
const tile = (g: G, id: string) => {
  const t = dayTiles(g.state).find((x) => x.playerId === id);
  if (!t) throw new Error(`no tile ${id}`);
  return t;
};
const refused = (key: string) => ({ ok: false, refused: { key } });
const challenge = (g: G, ms: number, id: string) => at(g, ms, [cmd('startChallenge', { playerId: id })]);
/** The server's timeout at `ms`. */
const timeout = (g: G, ms: number) => at(g, ms, [{ ...cmd('timerElapsed', {}), actor: 'system' } as Command]);
/** God ends the running timer early. */
const skip = (g: G, ms: number) => at(g, ms, [cmd('timerElapsed', {})]);
const alone = (playerId: string, startMs: number) => ({ kind: 'challenge', playerId, durationMs: 30_000, endsAt: atMs(startMs + 30_000) });

test('[R26] before the first speaker: God starts P\'s challenge; it runs alone and when it ends no timer runs', () => {
  const g = cast(BASE);
  expect(g.state.day?.speaker).toBeUndefined();
  expect(tile(g, 'p5').challenge.disabled).toBeUndefined();
  const c = challenge(g, 0, 'p5');
  expect(c.state.timer).toEqual(alone('p5', 0));
  expect(c.state.day?.taken).toEqual(['p5']);
  const e = timeout(c, 30_000);
  expect(e.events.at(-1)).toMatchObject({ type: 'TimerElapsed', payload: { kind: 'challenge' } });
  expect(e.state.timer).toBeUndefined();
});

test('[R26] between two turns: after S\'s turn ended (with a challenge in it), Q and S himself may each start one; each runs alone and nothing resumes', () => {
  let g = challenge(speak(cast(BASE), 'p1', 0), 10_000, 'p5');
  g = timeout(g, 40_000);
  expect(g.state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 60_000, endsAt: atMs(90_000) });
  g = timeout(g, 90_000);
  expect(g.state.timer).toBeUndefined();
  // S's turn is over and the next speaker has not started.
  expect(tile(g, 'p6').challenge.disabled).toBeUndefined();
  expect(tile(g, 'p1').challenge.disabled).toBeUndefined();
  g = challenge(g, 91_000, 'p6');
  expect(g.state.timer).toEqual(alone('p6', 91_000));
  g = timeout(g, 121_000);
  expect(g.state.timer).toBeUndefined();
  g = challenge(g, 122_000, 'p1');
  expect(g.state.timer).toEqual(alone('p1', 122_000));
  g = timeout(g, 152_000);
  expect(g.state.timer).toBeUndefined();
  expect(g.state.day?.taken).toEqual(['p5', 'p6', 'p1']);
});

test('[R26] during a turn: S\'s running or God-paused long turn waits in the challenge and resumes from the same remaining time', () => {
  // Running: 40 s left when the challenge starts.
  const r = challenge(speak(cast(BASE), 'p1', 0), 20_000, 'p5');
  expect(r.state.timer).toEqual({
    ...alone('p5', 20_000),
    resumes: { kind: 'long', playerId: 'p1', durationMs: 60_000, pausedRemainingMs: 40_000 },
  });
  expect(timeout(r, 50_000).state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 60_000, endsAt: atMs(90_000) });
  // Paused by God with 50 s left: it waits paused and comes back with 50 s.
  const p = challenge(at(speak(cast(BASE), 'p1', 0), 10_000, [cmd('pauseTimer', {})]), 15_000, 'p5');
  expect(p.state.timer).toEqual({
    ...alone('p5', 15_000),
    resumes: { kind: 'long', playerId: 'p1', durationMs: 60_000, pausedRemainingMs: 50_000 },
  });
  expect(timeout(p, 45_000).state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 60_000, endsAt: atMs(95_000) });
});

test('[R26] after the last turn: two players who have not taken a challenge may each take one before the vote opens', () => {
  let g = cast(BASE);
  const order = speakingOrder(g.state);
  for (const id of order) g = speak(g, id, 0);
  g = skip(g, 1_000);
  expect(g.state.timer).toBeUndefined();
  expect(g.state.day?.speaker).toBe(order.at(-1));
  g = challenge(g, 2_000, 'p3');
  expect(g.state.timer).toEqual(alone('p3', 2_000));
  g = timeout(g, 32_000);
  expect(g.state.timer).toBeUndefined();
  expect(tile(g, 'p4').challenge.disabled).toBeUndefined();
  g = challenge(g, 33_000, 'p4');
  expect(g.state.timer).toEqual(alone('p4', 33_000));
  g = timeout(g, 63_000);
  expect(g.state.timer).toBeUndefined();
  expect(g.state.day?.taken).toEqual(['p3', 'p4']);
  const v = at(g, 64_000, [cmd('openVote', { kind: 'accusation' })]);
  expect(v.state.day?.stage).toBe('accusation');
});

test('[R26] P took a challenge before the first speaker: a second one in S\'s turn is refused (challengeTaken)', () => {
  let g = timeout(challenge(cast(BASE), 0, 'p5'), 30_000);
  g = speak(g, 'p1', 31_000);
  expect(tile(g, 'p5').challengeUsed).toBe(true);
  expect(tile(g, 'p5').challenge.disabled).toEqual({ key: 'challengeTaken' });
  expect(tryCmd(g, cmd('startChallenge', { playerId: 'p5' }))).toEqual(refused('tileDisabled'));
});

test('[R26] S is speaking his own long turn: his challenge is refused (isSpeaker), also while a challenge holds his turn', () => {
  const g = speak(cast(BASE), 'p1', 0);
  expect(tile(g, 'p1').challenge.disabled).toEqual({ key: 'isSpeaker' });
  expect(tryCmd(g, cmd('startChallenge', { playerId: 'p1' }))).toEqual(refused('tileDisabled'));
  const paused = at(g, 5_000, [cmd('pauseTimer', {})]);
  expect(tile(paused, 'p1').challenge.disabled).toEqual({ key: 'isSpeaker' });
  const c = challenge(g, 10_000, 'p5');
  expect(tile(c, 'p1').challenge.disabled).toEqual({ key: 'isSpeaker' });
  expect(tryCmd(c, cmd('startChallenge', { playerId: 'p1' }))).toEqual(refused('tileDisabled'));
});

test('[R26] a silenced player is refused before the first speaker and between turns (silencedToday)', () => {
  const g = fullNight(cast(BASE), { psychiatrist: 'p9' });
  expect(g.state.day?.n).toBe(2);
  expect(g.state.day?.speaker).toBeUndefined();
  expect(tile(g, 'p9').challenge.disabled).toEqual({ key: 'silencedToday' });
  expect(tryCmd(g, cmd('startChallenge', { playerId: 'p9' }))).toEqual(refused('tileDisabled'));
  const between = skip(speak(g, 'p1', 0), 1_000);
  expect(between.state.timer).toBeUndefined();
  expect(tile(between, 'p9').challenge.disabled).toEqual({ key: 'silencedToday' });
  expect(tryCmd(between, cmd('startChallenge', { playerId: 'p9' }))).toEqual(refused('tileDisabled'));
  // Others may take one at the same moments.
  expect(tile(g, 'p5').challenge.disabled).toBeUndefined();
  expect(tile(between, 'p5').challenge.disabled).toBeUndefined();
});

test('[R26] no challenge in the accusation vote, in defense or in the elimination vote', () => {
  const g = speak(cast(BASE), 'p1');
  const acc = at(g, 0, [cmd('openVote', { kind: 'accusation' })]);
  expect(acc.state.day?.stage).toBe('accusation');
  expect(tryCmd(acc, cmd('startChallenge', { playerId: 'p5' }))).toEqual(refused('wrongStage'));
  expect(tile(acc, 'p5').challenge.disabled).toEqual({ key: 'wrongStage' });
  const d = speak(toDefense(g, ['p9', 'p3']), 'p3');
  expect(d.state.day?.stage).toBe('defense');
  expect(tryCmd(d, cmd('startChallenge', { playerId: 'p5' }))).toEqual(refused('wrongStage'));
  expect(tile(d, 'p5').challenge.disabled).toEqual({ key: 'wrongStage' });
  const el = at(d, 0, [cmd('openVote', { kind: 'elimination' })]);
  expect(el.state.day?.stage).toBe('elimination');
  expect(tryCmd(el, cmd('startChallenge', { playerId: 'p5' }))).toEqual(refused('wrongStage'));
  expect(tile(el, 'p5').challenge.disabled).toEqual({ key: 'wrongStage' });
});

test('[R26] after one challenge was started in S\'s turn, God may start a second for another player in the same turn', () => {
  let g = challenge(speak(cast(BASE), 'p1', 0), 10_000, 'p5');
  g = timeout(g, 40_000);
  expect(g.state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 60_000, endsAt: atMs(90_000) });
  expect(tile(g, 'p6').challenge.disabled).toBeUndefined();
  g = challenge(g, 50_000, 'p6');
  expect(g.state.timer).toEqual({
    ...alone('p6', 50_000),
    resumes: { kind: 'long', playerId: 'p1', durationMs: 60_000, pausedRemainingMs: 40_000 },
  });
  expect(timeout(g, 80_000).state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 60_000, endsAt: atMs(120_000) });
});

test('[R26] a challenge started while another runs ends it; S\'s waiting long turn resumes after the new one from its remaining time', () => {
  const g = challenge(speak(cast(BASE), 'p1', 0), 20_000, 'p5');
  expect(tile(g, 'p6').challenge.disabled).toBeUndefined();
  const h = challenge(g, 25_000, 'p6');
  expect(h.state.timer).toEqual({
    ...alone('p6', 25_000),
    resumes: { kind: 'long', playerId: 'p1', durationMs: 60_000, pausedRemainingMs: 40_000 },
  });
  expect(h.state.day?.taken).toEqual(['p5', 'p6']);
  const e = timeout(h, 55_000);
  expect(e.events.at(-1)).toMatchObject({ type: 'TimerElapsed', payload: { kind: 'challenge' } });
  expect(e.state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 60_000, endsAt: atMs(95_000) });
});
