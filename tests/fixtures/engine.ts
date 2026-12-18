// Engine fixture helpers: build games by running real commands through decide + evolve, with Persian
// player names, a seeded random source and a fixed clock.
import {
  decide,
  evolve,
  type Command,
  type CommandPayloads,
  type CommandType,
  type Env,
  type Game,
  type GameEvent,
  type Settings,
} from '../../src/engine/index.ts';

export const NAMES = [
  'سارا',
  'علی',
  'مریم',
  'رضا',
  'نگار',
  'امید',
  'لیلا',
  'حسین',
  'پریسا',
  'بهرام',
  'شیما',
  'کاوه',
  'نسرین',
  'آرش',
  'مینا',
  'داریوش',
  'یاسمن',
  'فرهاد',
  'الهام',
  'بابک',
  'ترانه',
  'سیاوش',
];

export const T0 = 1_800_000_000_000;

/** mulberry32: a small deterministic random source in [0, 1). */
export const seeded = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const env = (seed = 1, now = T0): Env => ({ now, random: seeded(seed) });

let counter = 0;
export const cmd = <T extends CommandType>(type: T, payload: CommandPayloads[T]): Command =>
  ({ id: `c${++counter}`, type, payload, actor: 'god:test' }) as Command;

export const pid = (i: number) => `p${i + 1}`;

/** Runs commands one by one; throws on the first refusal. */
export function run(state: Game | null, commands: Command[], e: Env = env()) {
  const events: GameEvent[] = [];
  let s = state;
  for (const c of commands) {
    const r = decide(s, c, e);
    if (!r.ok) throw new Error(`${c.type} refused: ${JSON.stringify(r.refused)}`);
    for (const ev of r.events) {
      s = evolve(s, ev);
      events.push(ev);
    }
  }
  if (!s) throw new Error('no game');
  return { state: s, events };
}

/** Continues a fixture with more commands, keeping the whole event log. */
export function more(prev: { state: Game; events: GameEvent[] }, commands: Command[], e: Env = env()) {
  const next = run(prev.state, commands, e);
  return { state: next.state, events: [...prev.events, ...next.events] };
}

export const addPlayerCmd = (i: number) =>
  cmd('addPlayer', {
    playerId: pid(i),
    profile: { profileId: `pr${i + 1}`, name: NAMES[i] ?? `${NAMES[i % NAMES.length]}${i}`, avatar: `a${(i % 12) + 1}` },
    hasPhone: true,
  });

/** A lobby with n players p1..pn, nobody seated. */
export function lobby(n: number, theme: 'a' | 'b' | 'c' = 'b') {
  return run(null, [cmd('createGame', { gameId: 'g1', theme }), ...Array.from({ length: n }, (_, i) => addPlayerCmd(i))]);
}

/** A lobby with settings applied, everyone seated in id order, setup confirmed. */
export function seatedGame(n: number, patch: Partial<Settings> = {}) {
  const l = lobby(n);
  const cmds: Command[] = [];
  if (Object.keys(patch).length) cmds.push(cmd('changeSettings', { patch }));
  cmds.push(cmd('setSeats', { order: l.state.players.map((p) => p.id) }));
  cmds.push(cmd('confirmSetup', {}));
  return more(l, cmds);
}

/** A seated, confirmed and dealt game. */
export function dealtGame(n: number, patch: Partial<Settings> = {}, seed = 1) {
  return more(seatedGame(n, patch), [cmd('deal', {})], env(seed));
}

/** n simple mafia: for "only Simple roles" setups. */
export const simpleMafia = (n: number) => Array.from({ length: n }, () => 'simpleMafia' as const);

/** Deep-freezes a value so any mutation throws in strict mode. */
export function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}
