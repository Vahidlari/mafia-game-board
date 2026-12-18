// R25 (day), R26 and R33: speaking order, challenges and server timers.
import { expect, test } from 'vitest';
import { dayTiles, defenseOrder, nextSpeaker, speakingOrder, type Command, type RoleId } from '../../../src/engine/index.ts';
import { cmd } from '../../fixtures/engine.ts';
import { at, atMs, leave, speak, toDefense, tryAt } from '../../fixtures/day.ts';
import { BASE, cast, fullNight, tryCmd, type G } from '../../fixtures/night.ts';

// BASE: p1 Godfather, p2 Dr. Lecter, p3 Simple mafia, p4 Doctor, p5 Detective, p6 Professional, p7 Die-hard,
// p8 Psychiatrist, p9 and p10 Simple citizens.
const tile = (g: G, id: string) => {
  const t = dayTiles(g.state).find((x) => x.playerId === id);
  if (!t) throw new Error(`no tile ${id}`);
  return t;
};
const refused = (key: string) => ({ ok: false, refused: { key } });
const more1 = (g: G, commands: Command[]) => at(g, 0, commands);

test('[R26] seats 1–9, 4 eliminated, start seat 8: order 8, 9, 1, 2, 3, 5, 6, 7', () => {
  const nine: RoleId[] = BASE.slice(0, 9);
  const g = leave(cast(nine, {}, 8), 'p4');
  expect(speakingOrder(g.state)).toEqual(['p8', 'p9', 'p1', 'p2', 'p3', 'p5', 'p6', 'p7']);
  expect(nextSpeaker(g.state)).toBe('p8');
  const s = speak(speak(g, 'p8'), 'p9');
  expect(nextSpeaker(s.state)).toBe('p1');
  // An eliminated start seat: the round starts at the next living seat.
  const empty = leave(cast(nine, {}, 4), 'p4');
  expect(speakingOrder(empty.state)).toEqual(['p5', 'p6', 'p7', 'p8', 'p9', 'p1', 'p2', 'p3']);
});

test('[R26] S granted a challenge to P: Q\'s icon is disabled "this speaker already granted a challenge"', () => {
  const g = more1(speak(cast(BASE), 'p1'), [cmd('startChallenge', { playerId: 'p5' })]);
  expect(tile(g, 'p6').challenge.disabled).toEqual({ key: 'speakerGranted' });
  expect(tryCmd(g, cmd('startChallenge', { playerId: 'p6' }))).toEqual(refused('tileDisabled'));
  // The speaker's own tile.
  expect(tile(speak(cast(BASE), 'p1'), 'p1').challenge.disabled).toEqual({ key: 'isSpeaker' });
});

test('[R26] P took a challenge this round: his icon is disabled "challenge already taken this round"', () => {
  let g = more1(speak(cast(BASE), 'p1'), [cmd('startChallenge', { playerId: 'p5' })]);
  g = speak(g, 'p2');
  expect(tile(g, 'p5').challengeUsed).toBe(true);
  expect(tile(g, 'p5').challenge.disabled).toEqual({ key: 'challengeTaken' });
  expect(tryCmd(g, cmd('startChallenge', { playerId: 'p5' }))).toEqual(refused('tileDisabled'));
  // Another player may still take p2's challenge; one who already spoke is marked.
  expect(tile(g, 'p6').challenge.disabled).toBeUndefined();
  expect(tile(g, 'p1').challenge.chips).toEqual([{ key: 'challengeAfterSpoke', tone: 'amber' }]);
});

test('[R26] S has 25 s left: the challenge pauses him at 25 s and he resumes from 25 s', () => {
  const g = speak(cast(BASE), 'p1', 0);
  expect(g.state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 60_000, endsAt: atMs(60_000) });
  const c = at(g, 35_000, [cmd('startChallenge', { playerId: 'p5' })]);
  expect(c.state.timer).toEqual({
    kind: 'challenge',
    playerId: 'p5',
    durationMs: 30_000,
    endsAt: atMs(65_000),
    resumes: { kind: 'long', playerId: 'p1', durationMs: 60_000, pausedRemainingMs: 25_000 },
  });
  const r = at(c, 65_000, [{ ...cmd('timerElapsed', {}), actor: 'system' }]);
  expect(r.events.at(-1)).toMatchObject({ type: 'TimerElapsed', payload: { kind: 'challenge' } });
  expect(r.state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 60_000, endsAt: atMs(90_000) });
  // "Before his turn": the turn and the challenge started at once; the long turn then resumes whole.
  const before = at(cast(BASE), 0, [cmd('startSpeaker', { playerId: 'p1' }), cmd('startChallenge', { playerId: 'p5' })]);
  const after = at(before, 30_000, [{ ...cmd('timerElapsed', {}), actor: 'system' }]);
  expect(after.state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 60_000, endsAt: atMs(90_000) });
});

test('[R26] pause, resume and extend change the running timer; a system timerElapsed before the end is refused', () => {
  const sys = cmd('timerElapsed', {});
  expect(tryCmd(cast(BASE), cmd('pauseTimer', {}))).toEqual(refused('noRunningTimer'));
  const g = speak(cast(BASE), 'p1', 0);
  const p = at(g, 10_000, [cmd('pauseTimer', {})]);
  expect(p.state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 60_000, pausedRemainingMs: 50_000 });
  expect(tryAt(p, 70_000, sys, 'system')).toEqual(refused('noRunningTimer'));
  expect(tryAt(p, 11_000, cmd('pauseTimer', {}))).toEqual(refused('noRunningTimer'));
  const r = at(p, 20_000, [cmd('resumeTimer', {})]);
  expect(r.state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 60_000, endsAt: atMs(70_000) });
  expect(tryAt(r, 21_000, cmd('resumeTimer', {}))).toEqual(refused('noRunningTimer'));
  const e = at(r, 30_000, [cmd('extendTimer', { ms: 15_000 })]);
  expect(e.state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 75_000, endsAt: atMs(85_000) });
  expect(tryAt(e, 30_000, cmd('extendTimer', { ms: 0 }))).toEqual(refused('badCommand'));
  // Stale timeout: the system's old timeout at 70 s is refused; at 85 s it ends the turn.
  expect(tryAt(e, 70_000, sys, 'system')).toEqual(refused('timerNotDue'));
  const done = at(e, 85_000, [{ ...sys, actor: 'system' }]);
  expect(done.state.timer).toBeUndefined();
  expect(tryAt(done, 90_000, sys, 'system')).toEqual(refused('noRunningTimer'));
  // God may end a turn early ("skip").
  const skip = at(g, 5_000, [cmd('timerElapsed', {})]);
  expect(skip.state.timer).toBeUndefined();
  // A paused timer extends its remaining time.
  const pe = at(p, 12_000, [cmd('extendTimer', { ms: 10_000 })]);
  expect(pe.state.timer).toEqual({ kind: 'long', playerId: 'p1', durationMs: 70_000, pausedRemainingMs: 60_000 });
  // Starting the next speaker replaces the running timer.
  expect(speak(g, 'p2', 3_000).state.timer).toEqual({ kind: 'long', playerId: 'p2', durationMs: 60_000, endsAt: atMs(63_000) });
});

test('[R26] no challenge during defense; one long turn each', () => {
  const g = speak(cast(BASE), 'p1');
  expect(tryCmd(g, cmd('startSpeaker', { playerId: 'p1' }))).toEqual(refused('notASpeaker'));
  expect(tryCmd(cast(BASE), cmd('startChallenge', { playerId: 'p5' }))).toEqual(refused('wrongStage'));
  const d = speak(toDefense(g, ['p9', 'p3']), 'p3');
  expect(d.state.timer).toMatchObject({ kind: 'defense', playerId: 'p3', durationMs: 60_000 });
  expect(tryCmd(d, cmd('startChallenge', { playerId: 'p5' }))).toEqual(refused('wrongStage'));
  expect(tryCmd(d, cmd('startSpeaker', { playerId: 'p3' }))).toEqual(refused('notASpeaker'));
  expect(tryCmd(d, cmd('startSpeaker', { playerId: 'p5' }))).toEqual(refused('notASpeaker'));
  expect(defenseOrder(d.state)).toEqual(['p3', 'p9']);
  expect(nextSpeaker(d.state)).toBe('p9');
  // Speaking turns are over once the votes started.
  expect(tryCmd(d, cmd('startSpeaker', { playerId: 'p2' }))).toEqual(refused('notASpeaker'));
});

test('[R25] P silenced on the night before: his long turn is skipped and the console moves to the next speaker', () => {
  const g = fullNight(cast(BASE), { psychiatrist: 'p9' });
  expect(g.state.day?.n).toBe(2);
  expect(speakingOrder(g.state)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p10']);
  let s = g;
  for (const id of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8']) s = speak(s, id);
  expect(nextSpeaker(s.state)).toBe('p10');
  expect(tryCmd(s, cmd('startSpeaker', { playerId: 'p9' }))).toEqual(refused('notASpeaker'));
  expect(tile(s, 'p9').chips).toEqual([{ key: 'silencedSkip', tone: 'neutral' }]);
  expect(tile(s, 'p9').silenced).toBe(true);
  // The silence covers only that day.
  const next = fullNight(s);
  expect(speakingOrder(next.state)).toContain('p9');
});

test('[R25] P silenced: his challenge icon is disabled "silenced today"', () => {
  const g = speak(fullNight(cast(BASE), { psychiatrist: 'p9' }), 'p1');
  expect(tile(g, 'p9').challenge.disabled).toEqual({ key: 'silencedToday' });
  expect(tryCmd(g, cmd('startChallenge', { playerId: 'p9' }))).toEqual(refused('tileDisabled'));
});

test('[R25] P silenced and in defense: he counts as a voter in the accusation vote and his defense timer runs', () => {
  const g = fullNight(cast(BASE), { psychiatrist: 'p9' });
  const open = more1(g, [cmd('openVote', { kind: 'accusation' })]);
  expect(open.state.day?.vote?.accused).toContain('p9');
  const d = toDefense(g, ['p9']);
  expect(d.state.day?.defense).toEqual(['p9']);
  const s = speak(d, 'p9', 0);
  expect(s.state.timer).toEqual({ kind: 'defense', playerId: 'p9', durationMs: 60_000, endsAt: atMs(60_000) });
  expect(tile(s, 'p9').chips).toEqual([{ key: 'silentDefense', tone: 'neutral' }]);
});

test('[R33] speakingOrder follows a moved seat', () => {
  const g = cast(BASE);
  const moved = more1(g, [cmd('moveSeat', { playerId: 'p1', toSeat: 5 })]);
  expect(speakingOrder(moved.state)).toEqual(['p2', 'p3', 'p4', 'p5', 'p1', 'p6', 'p7', 'p8', 'p9', 'p10']);
});

test('[R26] a speaker who left the table grants no challenge; a player who left takes none', () => {
  const g = leave(speak(cast(BASE), 'p1'), 'p1');
  expect(tryCmd(g, cmd('startChallenge', { playerId: 'p5' }))).toEqual(refused('wrongStage'));
  const h = leave(speak(cast(BASE), 'p1'), 'p5');
  expect(tryCmd(h, cmd('startChallenge', { playerId: 'p5' }))).toEqual(refused('notATarget'));
  expect(speakingOrder(h.state)).not.toContain('p5');
});
