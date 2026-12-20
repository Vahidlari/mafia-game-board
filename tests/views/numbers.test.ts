// S19: the day and night numbers in the player and public views. Both are public and the same on every phone and on
// the public screen: night: `nightNumber`; morning: both (the night just ended, the day this morning opens); day:
// `dayNumber`; lobby, dealt and no game: neither (plan decision 2). The views are read through `viewFor` only.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { fold, type Game, type GameEvent } from '../../src/engine/index.ts';
import { viewFor, type ViewCtx } from '../../src/views/index.ts';
import { cmd, dealtGame, lobby, more } from '../fixtures/engine.ts';
import { leave } from '../fixtures/day.ts';
import { BASE, cast, confirm, night, toNextNight, type G } from '../fixtures/night.ts';
import { FIXTURE_NAMES, fixtureFile, type FixtureGame } from '../fixtures/games/build.ts';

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
const playerView = (s: Game | null, id: string | null) => json(viewFor(s, { kind: 'player', playerId: id }, ctx));
const publicView = (s: Game | null) => json(viewFor(s, { kind: 'public' }, ctx));

type Numbers = { dayNumber?: number; nightNumber?: number };
const numbersOf = (v: Record<string, unknown>): Numbers => {
  const out: Numbers = {};
  if ('dayNumber' in v) out.dayNumber = v.dayNumber as number;
  if ('nightNumber' in v) out.nightNumber = v.nightNumber as number;
  return out;
};

/** Two phones (p1 is the Godfather in BASE casts, p9 a citizen) and the public screen carry exactly these numbers. */
function expectNumbers(s: Game, phase: Game['phase'], want: Numbers, phones: string[] = ['p1', 'p9']) {
  expect(s.phase).toBe(phase);
  for (const id of phones) expect(numbersOf(playerView(s, id)), id).toEqual(want);
  expect(numbersOf(publicView(s)), 'public').toEqual(want);
}

/** Walks every step of the started night (no inputs) and confirms it. */
function walkAndConfirm(g: G): G {
  const steps = g.state.night?.steps.length ?? 0;
  const left = steps - (g.state.night?.cursor ?? 0);
  return more(g, [...Array.from({ length: left }, () => cmd('advanceStep', {})), cmd('confirmNight', {})]);
}

test('[S19] default first night: night 0, day 1, night 1, the morning of night 1 and day 2, day 2, on every phone and the public screen', () => {
  const roleList = BASE.filter((r) => r !== 'simpleCitizen');
  const n0 = more(dealtGame(10, { dealing: 'manual', roleList }), [cmd('startNight', {})]);
  expectNumbers(n0.state, 'night', { nightNumber: 0 });
  const d1 = cast(BASE);
  expectNumbers(d1.state, 'day', { dayNumber: 1 });
  const n1 = night(d1, { mafia: 'p9' });
  expectNumbers(n1.state, 'night', { nightNumber: 1 });
  const m1 = confirm(n1);
  expectNumbers(m1.state, 'morning', { nightNumber: 1, dayNumber: 2 });
  const d2 = toNextNight(m1);
  expectNumbers(d2.state, 'day', { dayNumber: 2 }, ['p1', 'p10']);
  const n2 = night(d2, {});
  expectNumbers(n2.state, 'night', { nightNumber: 2 }, ['p1', 'p10']);
});

test('[S19] a full first night: night 1, the morning of night 1 and day 1, day 1, night 2', () => {
  const n1 = more(dealtGame(10, { firstNight: 'full' }), [cmd('startNight', {})]);
  const mafia = n1.state.players.find((p) => p.role === 'godfather')?.id ?? 'p1';
  const citizen = n1.state.players.find((p) => !p.role || p.role === 'simpleCitizen')?.id ?? 'p9';
  const phones = [mafia, citizen];
  expectNumbers(n1.state, 'night', { nightNumber: 1 }, phones);
  const m1 = walkAndConfirm(n1);
  expectNumbers(m1.state, 'morning', { nightNumber: 1, dayNumber: 1 }, phones);
  const d1 = toNextNight(m1);
  expectNumbers(d1.state, 'day', { dayNumber: 1 }, phones);
  const n2 = more(d1, [cmd('callNight', {})]);
  expectNumbers(n2.state, 'night', { nightNumber: 2 }, phones);
});

test('[S19] an introduction day: day 1 has no night number; night 1, then the morning of night 1 and day 2', () => {
  const d1 = more(dealtGame(10, { firstNight: 'introDay' }), [cmd('startDay', { startSeat: 1 })]);
  const mafia = d1.state.players.find((p) => p.role === 'godfather')?.id ?? 'p1';
  const citizen = d1.state.players.find((p) => !p.role || p.role === 'simpleCitizen')?.id ?? 'p9';
  const phones = [mafia, citizen];
  expectNumbers(d1.state, 'day', { dayNumber: 1 }, phones);
  const n1 = more(d1, [cmd('callNight', {})]);
  expectNumbers(n1.state, 'night', { nightNumber: 1 }, phones);
  const m1 = walkAndConfirm(n1);
  expectNumbers(m1.state, 'morning', { nightNumber: 1, dayNumber: 2 }, phones);
  const d2 = toNextNight(m1);
  expectNumbers(d2.state, 'day', { dayNumber: 2 }, phones);
});

test('[S19] the lobby, dealing and no game carry neither number; after End game by day the day number stays', () => {
  const l = lobby(5);
  expectNumbers(l.state, 'lobby', {}, ['p1', 'p2']);
  const d = dealtGame(10);
  expectNumbers(d.state, 'dealt', {});
  const none = publicView(null);
  expect(none.phase).toBe('none');
  expect(numbersOf(none)).toEqual({});
  expect(numbersOf(playerView(null, null))).toEqual({});
  // BASE: the citizens p4..p8 leave by day 1; God taps End game.
  let g = cast(BASE);
  for (const id of ['p4', 'p5', 'p6', 'p7', 'p8']) g = leave(g, id);
  const e = more(g, [cmd('endGame', {})]);
  expect(e.state.ended).toBeDefined();
  expectNumbers(e.state, 'day', { dayNumber: 1 });
  expect(publicView(e.state).ended).toEqual({ winner: 'mafia' });
});

/** Every state of every fixture game with its events: the fold of each prefix. */
function fixtureStates(): { name: string; k: number; state: Game; events: GameEvent[] }[] {
  const out: { name: string; k: number; state: Game; events: GameEvent[] }[] = [];
  for (const name of FIXTURE_NAMES) {
    const f = JSON.parse(readFileSync(fixtureFile(name), 'utf8')) as FixtureGame;
    for (let k = 1; k <= f.events.length; k++) {
      const events = f.events.slice(0, k);
      const state = fold(events);
      if (state) out.push({ name, k, state, events });
    }
  }
  return out;
}

/** The numbers decision 2 asks for, from the events alone (not from the views code). */
function expected(phase: Game['phase'], events: GameEvent[]): Numbers {
  const days = events.filter((e) => e.type === 'DayStarted').length;
  const nights = events.filter((e) => e.type === 'NightStarted');
  const last = nights.at(-1)?.payload as { n: number } | undefined;
  if (phase === 'day') return { dayNumber: days };
  if (phase === 'night') return { nightNumber: last?.n ?? -1 };
  if (phase === 'morning') return { dayNumber: days + 1, nightNumber: last?.n ?? -1 };
  return {};
}

test('[SECRECY:player] in every fixture state every phone and the public screen carry the same two numbers, only in the night, morning and day', () => {
  const states = fixtureStates();
  expect(states.length).toBeGreaterThan(100);
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const { name, k, state, events } of states) {
    const want = expected(state.phase, events);
    for (const x of [want.dayNumber, want.nightNumber]) {
      if (x !== undefined && !(Number.isInteger(x) && x >= 0)) problems.push(`${name}@${k}: expected ${x} is not a non-negative integer`);
    }
    const got = [...state.players.map((p) => [p.id, numbersOf(playerView(state, p.id))] as const), ['public', numbersOf(publicView(state))] as const];
    for (const [who, n] of got) {
      if (JSON.stringify(n) !== JSON.stringify(want)) problems.push(`${name}@${k} ${state.phase} ${who}: ${JSON.stringify(n)} != ${JSON.stringify(want)}`);
    }
    seen.add(state.phase);
  }
  expect(problems).toEqual([]);
  // The check saw every phase that carries a number.
  expect([...seen].sort()).toEqual(expect.arrayContaining(['day', 'morning', 'night']));
});

test("[SECRECY:player] at night every phone's view is the theme, the phase and the night number, and no God step of the night changes it", () => {
  const d = cast(BASE);
  let s = more(d, [cmd('callNight', {})]);
  const shape = { kind: 'game', audience: 'player', theme: 'b', phase: 'night', nightNumber: 1 };
  const snap = () => s.state.players.map((p) => JSON.stringify(playerView(s.state, p.id)));
  const first = snap();
  for (const p of s.state.players) expect(playerView(s.state, p.id)).toEqual(shape);
  const inputs: Record<string, string> = { mafia: 'p9', doctor: 'p4', detective: 'p1', professional: 'p2', psychiatrist: 'p5' };
  const steps = s.state.night?.steps ?? [];
  let checked = 0;
  for (const [i, step] of steps.entries()) {
    const slot = step.kind === 'mafia' ? 'mafia' : step.kind === 'role' ? step.roleId : null;
    const target = slot ? inputs[slot] : undefined;
    if (slot && target) {
      s = more(s, [cmd('setNightInput', { step: `${i}:${slot}`, choice: { target } })]);
      expect(snap()).toEqual(first);
      checked += 1;
    }
    s = more(s, [cmd('advanceStep', {})]);
    expect(s.state.phase).toBe('night');
    expect(snap()).toEqual(first);
    checked += 1;
  }
  expect(checked).toBeGreaterThan(steps.length);
  // The manual introduction night: a registered role changes nothing, and the number is 0.
  const roleList = BASE.filter((r) => r !== 'simpleCitizen');
  let n0 = more(dealtGame(10, { dealing: 'manual', roleList }), [cmd('startNight', {})]);
  const shape0 = { kind: 'game', audience: 'player', theme: 'b', phase: 'night', nightNumber: 0 };
  const snap0 = () => n0.state.players.map((p) => JSON.stringify(playerView(n0.state, p.id)));
  const before = snap0();
  for (const p of n0.state.players) expect(playerView(n0.state, p.id)).toEqual(shape0);
  n0 = more(n0, [cmd('registerRole', { playerId: 'p1', roleId: 'godfather' })]);
  expect(n0.state.players[0].role).toBe('godfather');
  expect(snap0()).toEqual(before);
  n0 = more(n0, [cmd('advanceStep', {})]);
  expect(snap0()).toEqual(before);
});

test('[SECRECY:public] at night the public view is the theme, the phase, n and the night number, and no God step of the night changes it', () => {
  let s = more(cast(BASE), [cmd('callNight', {})]);
  const first = publicView(s.state);
  expect(first).toEqual({ kind: 'game', audience: 'public', theme: 'b', phase: 'night', n: 1, nightNumber: 1 });
  const steps = s.state.night?.steps ?? [];
  for (const [i, step] of steps.entries()) {
    if (step.kind === 'mafia') {
      s = more(s, [cmd('setNightInput', { step: `${i}:mafia`, choice: { target: 'p9' } })]);
      expect(publicView(s.state)).toEqual(first);
    }
    s = more(s, [cmd('advanceStep', {})]);
    expect(publicView(s.state)).toEqual(first);
  }
  const roleList = BASE.filter((r) => r !== 'simpleCitizen');
  const n0 = more(dealtGame(10, { dealing: 'manual', roleList }), [cmd('startNight', {}), cmd('registerRole', { playerId: 'p1', roleId: 'godfather' })]);
  expect(publicView(n0.state)).toEqual({ kind: 'game', audience: 'public', theme: 'b', phase: 'night', n: 0, nightNumber: 0 });
});
