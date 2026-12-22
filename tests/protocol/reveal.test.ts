// S23 over a real server with a temporary DATA_DIR, every frame recorded: endRecap is loaded without its GameEnded,
// God ends it for real and then reveals the full recap. Phones and the laptop get the room recap (S17) until the
// reveal and God's recap after it; refusals change nothing; reconnects get what is current; undo goes the reveal
// first, then the end; the history file does not change.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { GameEvent } from '../../src/engine/index.ts';
import { readGameFile } from '../../src/server/store/game.ts';
import { seeded } from '../fixtures/engine.ts';
import { fixtureFile, type FixtureGame } from '../fixtures/games/build.ts';
import { client, command, type TestClient, type ViewFrame } from '../helpers/client.ts';
import { g, startTable, type Ack, type Table } from '../helpers/game.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { waitFor } from '../helpers/wait.ts';

type Item = { kind: string; act?: string; void?: boolean; pick?: string };
type RecapV = { rounds: { items: Item[] }[] };

const fixture = JSON.parse(readFileSync(fixtureFile('endRecap'), 'utf8')) as FixtureGame;
const gameId = (fixture.events[0].payload as { gameId: string }).gameId;
const loaded = fixture.events.filter((e) => e.type !== 'GameEnded');
const views = (c: TestClient, from = 0, to?: number) =>
  c.frames.slice(from, to).filter((f): f is typeof f & ViewFrame => f.frame === 'view').map((f) => f.view);
const recapOf = (v: Record<string, unknown>) => v.recap as RecapV | undefined;
/** What only the full recap holds: a Dizziness act, a void mark or a Mayor pass. */
const fullOnly = (r: RecapV | undefined): string[] =>
  (r?.rounds ?? []).flatMap((x) => x.items).flatMap((i) => [
    ...(i.act === 'dizziness' ? ['dizziness act'] : []),
    ...(i.void !== undefined ? [`void ${i.kind}`] : []),
    ...(i.kind === 'mayorCall' && i.pick === 'pass' ? ['mayor pass'] : []),
  ]);
const historyFiles = (dir: string) => (existsSync(path.join(dir, 'history')) ? readdirSync(path.join(dir, 'history')).filter((f) => f.endsWith('.json')) : []);
const savedEvents = (dir: string) => (JSON.parse(readFileSync(path.join(dir, 'games', `${gameId}.json`), 'utf8')) as { events: GameEvent[] }).events;

/** Sends a command from a phone or the laptop and returns its ack. */
async function fromClient(c: TestClient, type: string, at: string): Promise<Ack> {
  const frame = command(type, at);
  const from = c.frames.length;
  c.send(frame);
  return (await c.next((f) => f.frame === 'ack' && f.id === frame.id, from)) as unknown as Ack;
}

describe('a real game ended and revealed', () => {
  const clock = { t: fixture.clock };
  let srv: TestServer;
  let t: Table;
  let sockets: TestClient[] = [];
  /** Frame counts per socket: when the end was acknowledged and when the reveal was. */
  const at = { end: new Map<TestClient, number>(), reveal: new Map<TestClient, number>(), done: new Map<TestClient, number>() };
  const acks: Record<string, Ack> = {};
  /** View frames that refusals produced, per refusal. */
  const refusalFrames: Record<string, number> = {};
  let godFull: RecapV | undefined;
  let historyBefore = '';
  let historyAfter = '';

  /** Every recorded socket's frame count. */
  const mark = (m: Map<TestClient, number>) => {
    for (const c of [t.god, ...sockets]) m.set(c, c.frames.length);
  };
  /** A refusal: the ack, and how many view frames any socket got from it. */
  const refused = async (label: string, send: () => Promise<Ack>) => {
    await t.barrier();
    const before = new Map<TestClient, number>();
    mark(before);
    acks[label] = await send();
    await t.barrier();
    refusalFrames[label] = [t.god, ...sockets].reduce((n, c) => n + views(c, before.get(c)).length, 0);
  };

  beforeAll(async () => {
    srv = await startTestServer({
      room: 'game',
      random: seeded(fixture.seed),
      now: () => clock.t,
      files: { [`games/${gameId}.json`]: { format: 1, events: loaded, undone: [] } },
    });
    t = await startTable(srv);
    for (const p of g(t).players) {
      const phone = client(srv.wsUrl, 'player', { token: srv.issuePlayerToken(p.id) });
      await phone.nextView();
      t.record(phone, p.id);
      t.phones.set(p.id, phone);
    }
    sockets = [t.screen, ...t.phones.values()];
    await t.barrier();
    const step = () => String(t.godView().step);
    const phone = t.phones.get('p6') as TestClient;
    // Before the end: from a phone, from the laptop, from God.
    await refused('phone before', () => fromClient(phone, 'revealRecap', step()));
    await refused('laptop before', () => fromClient(t.screen, 'revealRecap', step()));
    await refused('god before', () => t.attempt('revealRecap'));
    mark(at.end);
    await t.step('endGame');
    historyBefore = readFileSync(path.join(srv.dataDir, 'history', historyFiles(srv.dataDir)[0]), 'utf8');
    await refused('phone after end', () => fromClient(phone, 'revealRecap', step()));
    await refused('laptop after end', () => fromClient(t.screen, 'revealRecap', step()));
    for (const [k, payload] of [['key', { x: 1 }], ['revealed', { revealed: true }], ['empty key', { '': null }]] as const) {
      await refused(`payload ${k}`, () => t.attempt('revealRecap', payload));
    }
    mark(at.reveal);
    await t.step('revealRecap');
    godFull = t.godView().recap as RecapV;
    historyAfter = readFileSync(path.join(srv.dataDir, 'history', historyFiles(srv.dataDir)[0]), 'utf8');
    await refused('god again', () => t.attempt('revealRecap'));
    await refused('phone after reveal', () => fromClient(phone, 'revealRecap', step()));
    mark(at.done);
  });

  afterAll(async () => {
    t?.close();
    await srv?.close();
  });

  test('[R34] revealRecap from a phone or the laptop is refused notAllowed, from God before the end wrongPhase, after a reveal gameOver, and a refusal sends no new frame', () => {
    for (const k of ['phone before', 'laptop before', 'phone after end', 'laptop after end', 'phone after reveal']) {
      expect(acks[k]?.refused, k).toEqual({ key: 'notAllowed' });
    }
    expect(acks['god before']?.refused).toEqual({ key: 'wrongPhase' });
    expect(acks['god again']?.refused).toEqual({ key: 'gameOver' });
    for (const [k, n] of Object.entries(refusalFrames)) expect(n, k).toBe(0);
    expect(Object.keys(refusalFrames)).toHaveLength(10);
    expect(g(t).ended).toEqual({ winner: 'citizen', revealed: true });
  });

  test('[SECRECY:player] over a real game no phone frame before the reveal holds a Dizziness act, a void mark or a Mayor pass, and every phone frame after it holds God\'s recap', () => {
    expect(t.phones.size).toBe(12);
    expect(fullOnly(godFull).length).toBeGreaterThan(2);
    for (const [id, c] of t.phones) {
      const before = views(c, 0, at.reveal.get(c));
      const ended = views(c, at.end.get(c), at.reveal.get(c));
      const after = views(c, at.reveal.get(c), at.done.get(c));
      expect(before.length, id).toBeGreaterThan(1);
      expect(ended.length, id).toBeGreaterThan(0);
      expect(ended.every((v) => recapOf(v) !== undefined), id).toBe(true);
      expect(before.flatMap((v) => fullOnly(recapOf(v))), id).toEqual([]);
      expect(after.length, id).toBeGreaterThan(0);
      for (const v of after) expect(recapOf(v), id).toEqual(godFull);
      for (const v of [...before, ...after]) expect(JSON.stringify(v).includes('"revealed"'), id).toBe(false);
    }
    expect(t.problems.player).toEqual([]);
  });

  test('[SECRECY:public] over a real game no laptop frame before the reveal holds a Dizziness act, a void mark or a Mayor pass, and every laptop frame after it holds God\'s recap', () => {
    const c = t.screen;
    const before = views(c, 0, at.reveal.get(c));
    const ended = views(c, at.end.get(c), at.reveal.get(c));
    const after = views(c, at.reveal.get(c), at.done.get(c));
    expect(before.length).toBeGreaterThan(1);
    expect(ended.length).toBeGreaterThan(0);
    expect(ended.every((v) => recapOf(v) !== undefined)).toBe(true);
    expect(before.flatMap((v) => fullOnly(recapOf(v)))).toEqual([]);
    expect(after.length).toBeGreaterThan(0);
    for (const v of after) expect(recapOf(v)).toEqual(godFull);
    for (const v of [...before, ...after]) expect(JSON.stringify(v).includes('"revealed"')).toBe(false);
    expect(t.problems.public).toEqual([]);
  });

  test('[R34] a phone and the laptop that reconnect after the reveal get the full recap in their first frame; after the reveal is undone every frame has the S17 recap and God\'s undo then removes GameEnded', async () => {
    const phone = client(srv.wsUrl, 'player', { token: srv.issuePlayerToken('p9') });
    const screen = client(srv.wsUrl, 'screen');
    t.record(phone, 'p9');
    t.record(screen, 'public');
    expect(recapOf((await phone.nextView()).view)).toEqual(godFull);
    expect(recapOf((await screen.nextView()).view)).toEqual(godFull);
    const all = [...sockets, phone, screen];
    // Undo takes the reveal off first.
    const from = new Map(all.map((c) => [c, c.frames.length]));
    expect(t.godView().undo).toMatchObject({ type: 'RecapRevealed' });
    await t.step('undo');
    expect(g(t).ended).toEqual({ winner: 'citizen' });
    expect(t.godView().recap).toEqual(godFull);
    const room = recapOf(views(t.screen).at(-1) as Record<string, unknown>);
    expect(room).toBeDefined();
    expect(fullOnly(room)).toEqual([]);
    for (const c of all) {
      const after = views(c, from.get(c));
      expect(after.length).toBeGreaterThan(0);
      for (const v of after) expect(recapOf(v)).toEqual(room);
    }
    expect(historyFiles(srv.dataDir)).toHaveLength(1);
    // The next undo removes GameEnded and the history file, as in S17.
    await t.step('undo');
    expect(g(t).ended).toBeUndefined();
    expect(historyFiles(srv.dataDir)).toEqual([]);
    for (const c of all) expect('recap' in (views(c).at(-1) as Record<string, unknown>)).toBe(false);
    expect(t.problems).toEqual({ player: [], public: [] });
  });

  test('[A6] the reveal leaves the history file byte for byte; after a restart the game file ending in RecapRevealed reads, is not reloaded, and God\'s history lists the game', async () => {
    expect(historyBefore.length).toBeGreaterThan(100);
    expect(historyAfter).toBe(historyBefore);
    // End and reveal again (the previous test undid both).
    await t.step('endGame');
    const [name] = historyFiles(srv.dataDir);
    const file = path.join(srv.dataDir, 'history', name);
    const ended = readFileSync(file, 'utf8');
    await t.step('revealRecap');
    expect(readFileSync(file, 'utf8')).toBe(ended);
    expect(savedEvents(srv.dataDir).at(-1)?.type).toBe('RecapRevealed');
    const read = readGameFile(path.join(srv.dataDir, 'games', `${gameId}.json`));
    expect(read.game.ended).toEqual({ winner: 'citizen', revealed: true });
    const token = t.godToken;
    const mentions = () => srv.lines.filter((l) => l.includes(gameId)).length;
    const said = mentions();
    t.close();
    await srv.restart();
    const god = client(srv.wsUrl, 'god', { token });
    const view = (await waitFor(() => god.views().find((v) => v.view.audience === 'god'), 3000, 'god view')).view;
    expect(view.game).toBeNull();
    expect((view.history as { gameId: string }[]).map((h) => h.gameId)).toEqual([gameId]);
    // Neither resumed nor reported unreadable.
    expect(mentions()).toBe(said);
    expect(readFileSync(file, 'utf8')).toBe(ended);
    god.close();
  });
});

test('[A3] revealRecap with any payload key is refused badCommand', async () => {
  const srv = await startTestServer({
    room: 'game',
    random: seeded(fixture.seed),
    now: () => fixture.clock,
    files: { [`games/${gameId}.json`]: { format: 1, events: loaded, undone: [] } },
  });
  const t = await startTable(srv);
  try {
    await t.step('endGame');
    for (const payload of [{ x: 1 }, { revealed: true }, { '': null }, { recap: {} }, [], 'yes', 1]) {
      expect((await t.attempt('revealRecap', payload)).refused, JSON.stringify(payload)).toEqual({ key: 'badCommand' });
      expect(g(t).ended).toEqual({ winner: 'citizen' });
    }
    // The same command with an empty payload is accepted: the refusals came from the keys.
    await t.step('revealRecap', {});
    expect(g(t).ended).toEqual({ winner: 'citizen', revealed: true });
  } finally {
    t.close();
    await srv.close();
  }
});
