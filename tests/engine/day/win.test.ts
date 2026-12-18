// R1 win hint (after night confirmation and every elimination) and UX1: only God's tap ends the game.
import { expect, test } from 'vitest';
import { evolve, type Command, type Game, type RoleId } from '../../../src/engine/index.ts';
import { cmd, more } from '../../fixtures/engine.ts';
import { leave, speak, toDefense, vote } from '../../fixtures/day.ts';
import { cast, confirm, fullNight, night, toNextNight, tryCmd, type G } from '../../fixtures/night.ts';
import { finishCard } from '../../fixtures/cards.ts';

const C = 'simpleCitizen' as const;
const refused = (key: string) => ({ ok: false, refused: { key } });

/** 2 mafia and 3 citizens alive on day 2: p1 Godfather, p2 Simple mafia; p5, p6, p7 citizens. */
function twoAgainstThree(): G {
  const roles: RoleId[] = ['godfather', 'simpleMafia', 'professional', C, C, C, C];
  const g = fullNight(cast(roles), { mafia: 'p4', professional: 'p5' });
  expect(g.state.players.filter((p) => p.alive).map((p) => p.id)).toEqual(['p1', 'p2', 'p5', 'p6', 'p7']);
  return g;
}

test('[R1] 3 mafia, 4 citizens: mafia kill A, the Professional shoots citizen B: 3 against 2, the hint says mafia', () => {
  const roles: RoleId[] = ['godfather', 'drLecter', 'simpleMafia', 'professional', C, C, C];
  const n = night(cast(roles), { mafia: 'p5', professional: 'p6' });
  expect(n.state.winHint).toBeUndefined();
  const c = confirm(n);
  expect([...(c.state.night?.confirmed?.effects.deaths ?? [])].sort()).toEqual(['p4', 'p5']);
  expect(c.state.players.filter((p) => p.alive).map((p) => p.id)).toEqual(['p1', 'p2', 'p3', 'p6', 'p7']);
  expect(c.state.winHint).toBe('mafia');
});

test('[R1] 2 mafia, 3 citizens: a citizen voted out: 2 against 2, the hint says mafia', () => {
  const g = toDefense(twoAgainstThree(), ['p5']);
  expect(g.state.winHint).toBeUndefined();
  const v = vote(g, { p5: 2 });
  expect(v.state.day?.eliminated).toEqual({ playerId: 'p5', cause: 'vote' });
  expect(v.state.winHint).toBe('mafia');
});

test('[R1] 1 mafia, 2 citizens: the last mafia voted out: the hint says citizens', () => {
  const roles: RoleId[] = ['godfather', 'professional', C, C, C, C];
  let g = fullNight(cast(roles), { mafia: 'p3', professional: 'p4' });
  g = vote(toDefense(g, ['p4']), { p4: 2 }); // 1 against 2: no hint
  expect(g.state.winHint).toBeUndefined();
  g = fullNight(finishCard(g), { mafia: null });
  expect(g.state.players.filter((p) => p.alive).map((p) => p.id)).toEqual(['p1', 'p5', 'p6']);
  expect(g.state.winHint).toBeUndefined();
  g = vote(toDefense(g, ['p1']), { p1: 1 });
  expect(g.state.day?.eliminated).toEqual({ playerId: 'p1', cause: 'vote' });
  expect(g.state.winHint).toBe('citizen');
});

test('[R1] 1 mafia, 2 citizens: mafia kill a citizen, the Professional kills the last mafia: citizens, checked first', () => {
  const roles: RoleId[] = ['simpleMafia', 'professional', C, C, C, C];
  let g = fullNight(cast(roles), { mafia: 'p3' });
  g = vote(toDefense(g, ['p4']), { p4: 2 });
  g = fullNight(finishCard(g), { mafia: 'p5' });
  expect(g.state.players.filter((p) => p.alive).map((p) => p.id)).toEqual(['p1', 'p2', 'p6']);
  expect(g.state.winHint).toBeUndefined();
  const c = confirm(night(g, { mafia: 'p6', professional: 'p1' }));
  expect(c.state.players.filter((p) => p.alive).map((p) => p.id)).toEqual(['p2']);
  expect(c.state.winHint).toBe('citizen');
});

test('[R1] the hint is set after night confirmation and after each Eliminated; no command but endGame writes GameEnded', () => {
  let g = twoAgainstThree();
  g = speak(speak(g, 'p1'), 'p2');
  g = more(g, [cmd('startChallenge', { playerId: 'p5' }), cmd('pauseTimer', {}), cmd('resumeTimer', {})]);
  g = vote(toDefense(g, ['p5', 'p6']), { p5: 2, p6: 1 });
  g = toNextNight(confirm(night(finishCard(g), { mafia: null })));
  // Walk the whole log: the hint changes only on NightConfirmed and Eliminated.
  let s: Game | null = null;
  const changes: string[] = [];
  for (const e of g.events) {
    const before = s?.winHint;
    s = evolve(s, e);
    if (s.winHint !== before) changes.push(`${e.type}:${s.winHint}`);
  }
  expect(changes).toEqual(['Eliminated:mafia']);
  expect(g.events.map((e) => e.type)).not.toContain('GameEnded');
  // A player leaving the table also runs the check.
  const left = leave(twoAgainstThree(), 'p7');
  expect(left.state.winHint).toBe('mafia');
  expect(left.events.at(-1)).toMatchObject({ type: 'Eliminated', payload: { playerId: 'p7', cause: 'other' } });
  // Only the cause `other` is accepted from God directly; the other causes come with their own commands.
  expect(tryCmd(twoAgainstThree(), cmd('eliminate', { playerId: 'p7', cause: 'vote' }))).toEqual(refused('badCommand'));
  const end = more(left, [cmd('endGame', {})]);
  expect(end.events.filter((e) => e.type === 'GameEnded')).toHaveLength(1);
});

test('[UX1] with a hint, play goes on; endGame writes GameEnded with the hinted side; without a hint it is refused; nothing is accepted after the end', () => {
  const g = vote(toDefense(twoAgainstThree(), ['p5']), { p5: 2 });
  expect(g.state.winHint).toBe('mafia');
  expect(g.state.ended).toBeUndefined();
  // Play goes on: the night can be called (after the day's last-move card, S7).
  expect(more(finishCard(g), [cmd('callNight', {})]).state.phase).toBe('night');
  const end = more(g, [cmd('endGame', {})]);
  expect(end.events.at(-1)).toMatchObject({ type: 'GameEnded', payload: { winner: 'mafia' } });
  expect(end.state.ended).toEqual({ winner: 'mafia' });
  expect(tryCmd(twoAgainstThree(), cmd('endGame', {}))).toEqual(refused('noWin'));
  const after: Command[] = [
    cmd('callNight', {}),
    cmd('startSpeaker', { playerId: 'p1' }),
    cmd('moveSeat', { playerId: 'p1', toSeat: 2 }),
    cmd('endGame', {}),
    cmd('changeAvatar', { playerId: 'p1', avatar: 'a2' }),
  ];
  for (const c of after) expect(tryCmd(end, c), c.type).toEqual(refused('gameOver'));
});
