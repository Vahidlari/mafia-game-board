// S22 (R26): a challenge outside any turn in the views. The challenged phone gets the challenge timer, the others
// none; the public view names the challenged player and, only while a long turn waits in the challenge, that
// player as `waiting`. The views are read through `viewFor` only.
import { expect, test } from 'vitest';
import { type Command, type Game } from '../../src/engine/index.ts';
import { viewFor, type ViewCtx } from '../../src/views/index.ts';
import { cmd } from '../fixtures/engine.ts';
import { at, speak } from '../fixtures/day.ts';
import { BASE, cast, type G } from '../fixtures/night.ts';
import { leaks } from '../helpers/leaks.ts';

const ctx: ViewCtx = {
  address: 'http://192.168.1.20:8080/',
  joinQrSvg: '<svg></svg>',
  profiles: [],
  claimed: new Set(),
  lastTheme: 'b',
  pairRequests: [],
  connected: { god: 1, player: 0, public: 1 },
  log: [],
  undoable: null,
};

const json = (x: unknown) => JSON.parse(JSON.stringify(x)) as Record<string, unknown>;
const playerView = (s: Game, id: string) => json(viewFor(s, { kind: 'player', playerId: id }, ctx));
const publicView = (s: Game) => json(viewFor(s, { kind: 'public' }, ctx));
const dayOf = (v: Record<string, unknown>) => v.day as Record<string, unknown> | undefined;

const challenge = (g: G, ms: number, id: string) => at(g, ms, [cmd('startChallenge', { playerId: id })]);
const timeout = (g: G, ms: number) => at(g, ms, [{ ...cmd('timerElapsed', {}), actor: 'system' } as Command]);

/** Day 1 of BASE, nobody has spoken; God starts p5's challenge. */
const beforeFirst = () => challenge(cast(BASE), 0, 'p5');

test('[SECRECY:player] a challenge before the first speaker: the challenged phone gets the challenge timer, no speaker, and no role but its own nor a secret key; other phones get no timer', () => {
  const g = beforeFirst();
  const mine = playerView(g.state, 'p5');
  expect(mine.timer).toMatchObject({ kind: 'challenge', playerId: 'p5', durationMs: 30_000 });
  expect('speaker' in mine).toBe(false);
  expect(leaks(mine, g.state, 'p5')).toEqual([]);
  for (const id of ['p1', 'p2', 'p6', 'p9']) {
    const other = playerView(g.state, id);
    expect('timer' in other, id).toBe(false);
    expect('speaker' in other, id).toBe(false);
    expect(leaks(other, g.state, id)).toEqual([]);
  }
});

test('[SECRECY:public] a challenge before the first speaker: the public view has the timer and challenged, no speaker, no waiting, no role nor secret key', () => {
  const g = beforeFirst();
  const view = publicView(g.state);
  expect(view.timer).toMatchObject({ kind: 'challenge', playerId: 'p5', durationMs: 30_000 });
  const day = dayOf(view);
  expect(day?.challenged).toBe('p5');
  expect(day && 'speaker' in day).toBe(false);
  expect(day && 'waiting' in day).toBe(false);
  expect(leaks(view, g.state, null)).toEqual([]);
});

test('[R26] public view: during S\'s turn the challenge names S as waiting; between turns and before the first speaker it has none', () => {
  // During p1's turn.
  const during = challenge(speak(cast(BASE), 'p1', 0), 10_000, 'p5');
  const d = dayOf(publicView(during.state));
  expect(d?.challenged).toBe('p5');
  expect(d?.waiting).toBe('p1');
  // While p1 speaks (no challenge) nobody waits.
  const turn = dayOf(publicView(speak(cast(BASE), 'p1', 0).state));
  expect(turn && 'waiting' in turn).toBe(false);
  // Between turns: p1's turn ended, then p6's challenge.
  const ended = timeout(timeout(during, 40_000), 90_000);
  expect(ended.state.timer).toBeUndefined();
  const between = dayOf(publicView(challenge(ended, 91_000, 'p6').state));
  expect(between?.challenged).toBe('p6');
  expect(between?.speaker).toBe('p1');
  expect(between && 'waiting' in between).toBe(false);
  // Before the first speaker.
  const before = dayOf(publicView(beforeFirst().state));
  expect(before?.challenged).toBe('p5');
  expect(before && 'waiting' in before).toBe(false);
});
