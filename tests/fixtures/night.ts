// Night fixture helpers (S4): games cast by manual dealing, nights walked with real commands, Persian names.
import {
  decide,
  evolve,
  morningItems,
  type Choice,
  type EventPayloads,
  type EventType,
  type Game,
  type GameEvent,
  type RoleId,
  type Settings,
} from '../../src/engine/index.ts';
import { cmd, dealtGame, env, more, pid } from './engine.ts';

// Casts by seat, player p<i+1> on seat i + 1.
// p1 Godfather, p2 Dr. Lecter, p3 Simple mafia, p4 Doctor, p5 Detective, p6 Professional, p7 Die-hard,
// p8 Psychiatrist, p9 and p10 Simple citizens.
export const BASE: RoleId[] = [
  'godfather',
  'drLecter',
  'simpleMafia',
  'doctor',
  'detective',
  'professional',
  'dieHard',
  'psychiatrist',
  'simpleCitizen',
  'simpleCitizen',
];
// With a Bodyguard instead of the Simple mafia.
export const BG: RoleId[] = BASE.map((r) => (r === 'simpleMafia' ? 'bodyguard' : r));
// Every role.
export const ALL: RoleId[] = [
  'godfather',
  'drLecter',
  'joker',
  'bodyguard',
  'simpleMafia',
  'doctor',
  'detective',
  'professional',
  'dieHard',
  'psychiatrist',
  'seller',
  'sleepwalker',
  'mayor',
  'simpleCitizen',
  'simpleCitizen',
  'simpleCitizen',
];

export type G = { state: Game; events: GameEvent[] };

/**
 * A game with `roles[i]` on seat i + 1 (player p<i+1>), dealt manually, every seat registered, the
 * introduction night walked and day 1 started from `startSeat` (seat 1 by default).
 */
export function cast(roles: RoleId[], patch: Partial<Settings> = {}, startSeat = 1): G {
  const roleList = roles.filter((r) => r !== 'simpleCitizen');
  const d = dealtGame(roles.length, { dealing: 'manual', roleList, ...patch });
  const n = more(d, [cmd('startNight', {})]);
  const reg = more(
    n,
    roles.flatMap((r, i) => (r === 'simpleCitizen' ? [] : [cmd('registerRole', { playerId: pid(i), roleId: r })])),
  );
  const steps = reg.state.night?.steps.length ?? 0;
  return more(reg, [...Array.from({ length: steps }, () => cmd('advanceStep', {})), cmd('startDay', { startSeat })]);
}

/** An automatic game of n players (roles by the seeded deal), the introduction night walked, day 1 started (S25). */
export function castAuto(n: number, patch: Partial<Settings> = {}, seed = 1): G {
  const g = more(dealtGame(n, { ...patch, dealing: 'auto' }, seed), [cmd('startNight', {})]);
  const steps = g.state.night?.steps.length ?? 0;
  return more(g, [...Array.from({ length: steps }, () => cmd('advanceStep', {})), cmd('startDay', { startSeat: 1 })]);
}

/** The id of the k-th (from 0) player holding a role. */
export function who(g: G, role: RoleId, k = 0): string {
  const hits = g.state.players.filter((p) => p.role === role || (!p.role && role === 'simpleCitizen'));
  const p = hits[k];
  if (!p) throw new Error(`no ${role} #${k}`);
  return p.id;
}

export type NightInput = string | null | 'use' | Choice;
/** `card`: the first step of a Final Shot or Dizziness night (S7). */
export type Slot = RoleId | 'mafia' | 'card';
export type NightInputs = Partial<Record<Slot, NightInput>>;

const toChoice = (x: NightInput): Choice =>
  x === 'use' ? { target: null, option: 'use' } : x === null ? { target: null } : typeof x === 'string' ? { target: x } : x;

/** The script index of a role's step (or the mafia team step) in the current night; -1 when absent. */
export function stepIndex(state: Game, slot: Slot): number {
  return (state.night?.steps ?? []).findIndex((s) =>
    slot === 'mafia' || slot === 'card' ? s.kind === slot : s.kind === 'role' && s.roleId === slot,
  );
}

/** The step key of a role's step in the current night. */
export function keyOf(state: Game, slot: Slot): string {
  const i = stepIndex(state, slot);
  if (i < 0) throw new Error(`no ${slot} step`);
  return `${i}:${slot}`;
}

/**
 * Calls the next night from the day (S6 `callNight`), sets the inputs on their steps as God reaches them and
 * walks every step; with `until`, stops on that step (its input set, not advanced past).
 */
export function night(g: G, inputs: NightInputs = {}, until?: Slot, seed = 1): G {
  let s = more(g, [cmd('callNight', {})], env(seed));
  for (const slot of Object.keys(inputs) as Slot[]) {
    if (stepIndex(s.state, slot) < 0) throw new Error(`night ${s.state.night?.n}: no ${slot} step`);
  }
  const stop = until === undefined ? -1 : stepIndex(s.state, until);
  if (until !== undefined && stop < 0) throw new Error(`night ${s.state.night?.n}: no ${until} step`);
  const steps = s.state.night?.steps ?? [];
  for (const [i, step] of steps.entries()) {
    const slot = step.kind === 'mafia' || step.kind === 'card' ? step.kind : step.kind === 'role' ? step.roleId : null;
    const input = slot ? inputs[slot] : undefined;
    const cmds = [];
    if (slot && input !== undefined) {
      cmds.push(cmd('setNightInput', { step: `${i}:${slot}`, choice: toChoice(input) }));
    }
    if (i === stop) return more(s, cmds);
    cmds.push(cmd('advanceStep', {}));
    s = more(s, cmds);
  }
  return s;
}

/** The night started and walked up to a step: the state God sees on that step. */
export const walkTo = (g: G, slot: Slot, inputs: NightInputs = {}) => night(g, inputs, slot);

export const confirm = (g: G): G => more(g, [cmd('confirmNight', {})]);

/** Publishes every morning item in order and starts the next day from seat 1. */
export function toNextNight(g: G): G {
  const items = morningItems(g.state).map((m) => cmd('publishMorningItem', { item: m.item }));
  return more(g, [...items, cmd('startDay', { startSeat: 1 })]);
}

/** A whole night with these inputs, confirmed, its morning published and the next day started. */
export const fullNight = (g: G, inputs: NightInputs = {}): G => toNextNight(confirm(night(g, inputs)));

/** Appends one event directly (S4 fixtures: `Eliminated` without running a day). */
export function inject<T extends EventType>(g: G, type: T, payload: EventPayloads[T]): G {
  const ev = { seq: g.state.seq, at: 0, type, payload, commandId: 'inject', actor: 'system' } as GameEvent;
  return { state: evolve(g.state, ev), events: [...g.events, ev] };
}

/** decide without applying: for refusals. */
export const tryCmd = (g: G, c: ReturnType<typeof cmd>) => decide(g.state, c, env());

export const alive = (g: G, id: string) => g.state.players.find((p) => p.id === id)?.alive;
export const player = (g: G, id: string) => {
  const p = g.state.players.find((x) => x.id === id);
  if (!p) throw new Error(`no player ${id}`);
  return p;
};
