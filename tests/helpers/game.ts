// The socket game driver (S8): God sends real commands over a real socket; after each step every recorded socket is
// fenced with a ping/pong barrier, and the frames it received are checked against God's view of the game.
import {
  mayorCall,
  morningItems,
  roleOf,
  thresholds,
  type Choice,
  type Game,
  type RoleId,
} from '../../src/engine/index.ts';
import { client, pairGod, uuid, type Frame, type TestClient, type ViewFrame } from './client.ts';
import { leaks } from './leaks.ts';
import type { TestServer } from './server.ts';
import { waitFor } from './wait.ts';

export type Ack = { frame: 'ack'; id: string; ok: boolean; refused?: { key: string; params?: Record<string, unknown> } };

/** A recorded socket and whose frames they are: a player id, null for an unjoined phone, or 'public'. */
type Recorded = { c: TestClient; owner: string | null | 'public'; checked: number };

export type Table = {
  srv: TestServer;
  god: TestClient;
  godToken: string;
  screen: TestClient;
  /** Joined phones by player id. */
  phones: Map<string, TestClient>;
  tokens: Map<string, string>;
  /** Leak findings so far, per audience. */
  problems: { player: string[]; public: string[] };
  game(): Game | null;
  godView(): Record<string, unknown>;
  /** Sends a God command at the current step, waits for its ack and fences every socket; throws when refused. */
  step(type: string, payload?: unknown): Promise<Ack>;
  /** Like `step`, but returns a refusal instead of throwing. */
  attempt(type: string, payload?: unknown, opts?: { id?: string; at?: string }): Promise<Ack>;
  /** Ping/pong on every socket, then the leak check of the new frames. */
  barrier(): Promise<void>;
  /** A new phone joins with a new profile; returns its player id. */
  join(name: string): Promise<string>;
  /** Adds a socket to the recording. */
  record(c: TestClient, owner: string | null | 'public'): void;
  setOwner(c: TestClient, owner: string | null): void;
  close(): void;
};

let pingSeq = 0;

async function fence(c: TestClient): Promise<void> {
  if (c.closeCode !== null) return;
  const t0 = ++pingSeq;
  const from = c.frames.length;
  c.send({ frame: 'ping', t0 });
  await c.next((f) => f.frame === 'pong' && f.t0 === t0, from);
}

/** Pairs God, opens the public screen and records it. */
export async function startTable(srv: TestServer): Promise<Table> {
  const { god, token } = await pairGod(srv.wsUrl, srv.lastCode());
  const screen = client(srv.wsUrl, 'screen');
  await screen.nextView();
  const recorded: Recorded[] = [{ c: screen, owner: 'public', checked: 0 }];
  const phones = new Map<string, TestClient>();
  const tokens = new Map<string, string>();
  const problems = { player: [] as string[], public: [] as string[] };

  const godView = () => {
    const v = god.lastView()?.view;
    if (!v) throw new Error('no God view');
    return v;
  };
  const game = () => (godView().game ?? null) as Game | null;

  const checkFrames = () => {
    const g = game();
    for (const r of recorded) {
      const frames = r.c.frames.slice(r.checked);
      r.checked = r.c.frames.length;
      for (const f of frames) {
        if (f.frame !== 'view') continue;
        const found = leaks((f as unknown as ViewFrame).view, g, r.owner === 'public' ? null : r.owner);
        const list = r.owner === 'public' ? problems.public : problems.player;
        for (const l of found) list.push(`${String(r.owner)} v${String(f.v)}: ${l}`);
      }
    }
  };

  const barrier = async () => {
    await Promise.all([god, ...recorded.map((r) => r.c)].map(fence));
    checkFrames();
  };

  const attempt = async (type: string, payload: unknown = {}, opts: { id?: string; at?: string } = {}) => {
    const id = opts.id ?? uuid();
    const from = god.frames.length;
    god.send({ frame: 'command', id, type, payload, at: opts.at ?? String(godView().step) });
    const ack = (await god.next((f) => f.frame === 'ack' && f.id === id, from)) as unknown as Ack;
    await barrier();
    return ack;
  };

  const t: Table = {
    srv,
    god,
    godToken: token,
    screen,
    phones,
    tokens,
    problems,
    game,
    godView,
    attempt,
    async step(type, payload = {}) {
      const ack = await attempt(type, payload);
      if (!ack.ok) throw new Error(`${type} refused: ${JSON.stringify(ack.refused)}`);
      return ack;
    },
    barrier,
    async join(name) {
      const phone = client(srv.wsUrl, 'player');
      await phone.nextView();
      recorded.push({ c: phone, owner: null, checked: 0 });
      const id = uuid();
      const from = phone.frames.length;
      phone.send({ frame: 'join', id, newProfile: { name, avatar: null } });
      const ack = (await phone.next((f) => f.frame === 'ack' && f.id === id, from)) as unknown as Ack;
      if (!ack.ok) throw new Error(`join ${name} refused: ${JSON.stringify(ack.refused)}`);
      const session = phone.frames.slice(from).find((f) => f.frame === 'session');
      if (typeof session?.token !== 'string') throw new Error('join gave no token');
      await barrier();
      const player = game()?.players.find((p) => p.name === name);
      if (!player) throw new Error(`${name} is not in God's view`);
      t.setOwner(phone, player.id);
      phones.set(player.id, phone);
      tokens.set(player.id, session.token);
      return player.id;
    },
    record(c, owner) {
      recorded.push({ c, owner, checked: 0 });
    },
    setOwner(c, owner) {
      const r = recorded.find((x) => x.c === c);
      if (r) r.owner = owner;
    },
    close() {
      for (const r of recorded) r.c.close();
      god.close();
    },
  };
  await waitFor(() => (god.lastView()?.view.kind === 'game' ? true : undefined), 3000, 'God game view');
  return t;
}

// ---- Scripted play over sockets (the same moves as the engine fixtures) ----

export const g = (t: Table): Game => {
  const x = t.game();
  if (!x) throw new Error('no game');
  return x;
};

/** The k-th (from 0) player holding a role, in God's view. */
export function byRole(t: Table, role: RoleId, k = 0): string {
  const game = g(t);
  const hits = game.players.filter((p) => roleOf(game, p.id) === role);
  if (!hits[k]) throw new Error(`no ${role} #${k}`);
  return hits[k].id;
}

export type Slot = RoleId | 'mafia' | 'card';
export type Input = string | null | 'use' | Choice;
const toChoice = (x: Input): Choice =>
  x === 'use' ? { target: null, option: 'use' } : x === null ? { target: null } : typeof x === 'string' ? { target: x } : x;

/** Walks the started night's remaining steps with these inputs; `confirm` confirms it at the end. */
export async function walkNight(t: Table, inputs: Partial<Record<Slot, Input>> = {}, confirm = true): Promise<void> {
  const steps = g(t).night?.steps ?? [];
  for (let i = g(t).night?.cursor ?? 0; i < steps.length; i++) {
    const s = steps[i];
    const slot = s.kind === 'mafia' || s.kind === 'card' ? s.kind : s.kind === 'role' ? s.roleId : null;
    const input = slot ? inputs[slot] : undefined;
    if (slot && input !== undefined) await t.step('setNightInput', { step: `${i}:${slot}`, choice: toChoice(input) });
    await t.step('advanceStep');
  }
  if (confirm) await t.step('confirmNight');
}

/** Publishes every morning item not published yet, in order. */
export async function publishMorning(t: Table): Promise<void> {
  for (const m of morningItems(g(t))) {
    if (!g(t).published.morning.includes(m.item)) await t.step('publishMorningItem', { item: m.item });
  }
}

/** Sends a player to defense, lets the Mayor pass when due, and votes him out. */
export async function outByVote(t: Table, id: string): Promise<void> {
  await t.step('openVote', { kind: 'accusation' });
  await t.step('setVoteCounts', { counts: { [id]: thresholds(g(t)).accusation } });
  await t.step('applyVote');
  if (mayorCall(g(t)).due) await t.step('callMayor', { choice: 'pass' });
  await t.step('openVote', { kind: 'elimination' });
  await t.step('setVoteCounts', { counts: { [id]: Math.max(1, thresholds(g(t)).elimination) } });
  await t.step('applyVote');
}

/** Every living mafia-side player leaves the table; the citizens' win hint follows. */
export async function mafiaLeave(t: Table): Promise<void> {
  const mafia = ['godfather', 'drLecter', 'joker', 'simpleMafia', 'bodyguard'];
  for (const p of g(t).players) {
    if (p.alive && mafia.includes(roleOf(g(t), p.id) ?? '')) await t.step('eliminate', { playerId: p.id, cause: 'other' });
  }
}

/** The role ids a view frame names, anywhere. */
export function rolesIn(view: unknown, all: readonly string[]): string[] {
  const out: string[] = [];
  const walk = (x: unknown) => {
    if (typeof x === 'string' && all.includes(x)) out.push(x);
    else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk(view);
  return out;
}

export const viewsOf = (c: TestClient, from = 0): Record<string, unknown>[] =>
  c.frames.slice(from).filter((f: Frame) => f.frame === 'view').map((f) => (f as unknown as ViewFrame).view);
