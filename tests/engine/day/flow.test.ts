// A1 and R30 day flow: the introduction day, calling the night from the day, and fold over a whole day.
import { expect, test } from 'vitest';
import { evolve, fold, type Game, type RoleId } from '../../../src/engine/index.ts';
import { cmd, dealtGame, env, more, pid } from '../../fixtures/engine.ts';
import { at, speak, typesSince, vote } from '../../fixtures/day.ts';
import { BASE, confirm, cast, night, toNextNight, tryCmd, type G } from '../../fixtures/night.ts';
import { finishCard } from '../../fixtures/cards.ts';

const refused = (key: string) => ({ ok: false, refused: { key } });
const steps = (g: G) =>
  (g.state.night?.steps ?? []).map((s) => (s.kind === 'role' || s.kind === 'introRole' ? s.roleId : s.kind));
const MAY: RoleId[] = [...BASE.slice(0, 9), 'mayor'];

test('[R30] introduction day: speaking only, votes refused, then night 1 with the action steps', () => {
  const roleList: RoleId[] = ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective'];
  const d = dealtGame(10, { firstNight: 'introDay', dealing: 'manual', roleList });
  expect(tryCmd(d, cmd('startNight', {}))).toEqual(refused('wrongPhase'));
  // Day 1 opens from dealing, before any registration.
  const day = more(d, [cmd('startDay', { startSeat: 2 })]);
  expect(day.state.phase).toBe('day');
  expect(day.state.day).toEqual({
    n: 1,
    startSeat: 2,
    intro: true,
    stage: 'speaking',
    spoke: [],
    granted: [],
    taken: [],
    defense: [],
    defended: [],
  });
  const talk = more(speak(day, 'p2'), [cmd('startChallenge', { playerId: 'p5' })]);
  expect(talk.state.timer?.kind).toBe('challenge');
  expect(tryCmd(talk, cmd('openVote', { kind: 'accusation' }))).toEqual(refused('wrongStage'));
  expect(tryCmd(talk, cmd('startDay', { startSeat: 1 }))).toEqual(refused('wrongPhase'));
  // Night 1 runs like a full first night: manual adds the registration steps first.
  const n1 = more(talk, [cmd('callNight', {})]);
  expect(n1.state.night?.n).toBe(1);
  expect(n1.state.timer).toBeUndefined();
  expect(steps(n1)).toEqual(['introMafia', 'godfather', 'drLecter', 'doctor', 'detective', 'mafia', 'drLecter', 'doctor', 'detective']);
  const reg = more(n1, roleList.map((r, i) => cmd('registerRole', { playerId: pid(i), roleId: r })));
  const walked = more(reg, Array.from({ length: 9 }, () => cmd('advanceStep', {})));
  const day2 = toNextNight(confirm(walked));
  expect(day2.state.day).toMatchObject({ n: 2, intro: false, stage: 'speaking' });
  // Automatic dealing: night 1 has the action steps only.
  const auto = dealtGame(10, { firstNight: 'introDay', roleList });
  const autoNight = more(auto, [cmd('startDay', { startSeat: 1 }), cmd('callNight', {})]);
  expect(steps(autoNight)).toEqual(['mafia', 'drLecter', 'doctor', 'detective']);
});

test('[A1] callNight closes the day with NightCalled and starts the next night', () => {
  const g = speak(cast(BASE), 'p1');
  expect(g.state.timer).toBeDefined();
  expect(tryCmd(g, cmd('startNight', {}))).toEqual(refused('wrongPhase'));
  const n = more(g, [cmd('callNight', {})]);
  expect(typesSince(n, g.events.length)).toEqual(['NightCalled', 'NightStarted']);
  const [called, started] = n.events.slice(g.events.length);
  expect(called.commandId).toBe(started.commandId);
  expect(started.payload).toMatchObject({ n: 1 });
  expect(n.state.phase).toBe('night');
  expect(n.state.timer).toBeUndefined();
  expect(n.state.day?.stage).toBe('over');
  expect(tryCmd(n, cmd('callNight', {}))).toEqual(refused('wrongPhase'));
  // The next day resets the day record and the published day results.
  const d2 = toNextNight(confirm(more(n, Array.from({ length: n.state.night?.steps.length ?? 0 }, () => cmd('advanceStep', {})))));
  expect(d2.state.day).toMatchObject({ n: 2, stage: 'speaking', spoke: [], defense: [] });
  expect(d2.state.published.outcome).toBeUndefined();
  expect(d2.state.published.tally).toBeUndefined();
  expect(d2.state.published.lottery).toBeUndefined();
});

test('[A1] fold equals step-by-step evolve over a full day: speaking, challenge, both votes, Mayor, lottery', () => {
  let g = cast(MAY);
  g = at(g, 0, [cmd('startSpeaker', { playerId: 'p1' })]);
  g = at(g, 20_000, [cmd('startChallenge', { playerId: 'p4' })]);
  g = at(g, 50_000, [{ ...cmd('timerElapsed', {}), actor: 'system' }]);
  g = at(g, 60_000, [cmd('pauseTimer', {}), cmd('extendTimer', { ms: 5_000 }), cmd('resumeTimer', {})]);
  g = speak(g, 'p2', 90_000);
  g = more(g, [cmd('openVote', { kind: 'accusation' }), cmd('setVoteCounts', { counts: { p7: 6, p8: 5, p9: 5 } })]);
  g = more(g, [cmd('postTally', {}), cmd('applyVote', {})]);
  g = speak(speak(speak(g, 'p7', 100_000), 'p8', 160_000), 'p9', 220_000);
  g = more(g, [cmd('callMayor', { choice: 'pass' })]);
  g = vote(g, { p7: 3, p8: 3, p9: 1 });
  g = more(g, [cmd('shuffleLottery', {})], env(4));
  const red = g.state.day?.lottery?.redIndex ?? 1;
  const white = red === 1 ? 2 : 1;
  g = more(g, [cmd('pickLottery', { playerId: 'p7', card: white }), cmd('pickLottery', { playerId: 'p8', card: red })]);
  expect(g.state.day?.eliminated).toEqual({ playerId: 'p8', cause: 'lottery' });
  g = toNextNight(confirm(night(finishCard(g), { mafia: 'p9' })));
  let s: Game | null = null;
  for (const e of g.events) s = evolve(s, e);
  expect(fold(g.events)).toEqual(s);
  expect(fold(g.events)).toEqual(g.state);
  expect(g.events.map((e) => e.seq)).toEqual(g.events.map((_, i) => i));
  expect(g.state.day?.n).toBe(2);
  expect(g.state.players.filter((p) => !p.alive).map((p) => p.id)).toEqual(['p8', 'p9']);
});
