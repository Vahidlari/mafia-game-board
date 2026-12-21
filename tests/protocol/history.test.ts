// S17 over a real server with a temporary DATA_DIR, every frame recorded: GameEnded writes the history file before
// the game file, undoing it deletes the file, a failed write refuses the end; no phone or public frame holds a recap
// before GameEnded, and every one after it does.
import { chmodSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { roleOf, type Game, type GameEvent } from '../../src/engine/index.ts';
import { recap } from '../../src/engine/recap.ts';
import { NAMES, seeded } from '../fixtures/engine.ts';
import { client, type TestClient, type ViewFrame } from '../helpers/client.ts';
import { byRole, g, publishMorning, startTable, walkNight, type Table } from '../helpers/game.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { loadTerminalStrings } from '../../src/server/terminal.ts';
import { waitFor } from '../helpers/wait.ts';

const ROLES = ['godfather', 'doctor', 'detective'];
const views = (c: TestClient) => c.frames.filter((f): f is typeof f & ViewFrame => f.frame === 'view').map((f) => f.view);
const hasRecap = (v: Record<string, unknown>) => 'recap' in v;
const historyFiles = (dir: string) => (existsSync(path.join(dir, 'history')) ? readdirSync(path.join(dir, 'history')).filter((f) => f.endsWith('.json')) : []);
const localDate = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Six phones join; dealt automatically; the introduction night; day 1. */
async function toDayOne(t: Table): Promise<void> {
  await t.step('createGame', { theme: 'c' });
  for (let i = 0; i < 6; i++) await t.join(NAMES[i]);
  await t.step('changeSettings', { patch: { roleList: ROLES, cards: [] } });
  await t.step('setSeats', { order: g(t).players.map((p) => p.id) });
  await t.step('confirmSetup');
  await t.step('deal');
  await t.step('startNight');
  await walkNight(t, {}, false);
  await t.step('startDay', { startSeat: 1 });
}

describe('a real game to the end, undone and ended again', () => {
  const clock = { t: 1_800_000_000_000 };
  let srv: TestServer;
  let t: Table;
  /** Frame counts of each phone and the screen when GameEnded was acknowledged, and when it was undone. */
  const at = { end: new Map<TestClient, number>(), undo: new Map<TestClient, number>() };
  let sockets: TestClient[] = [];

  beforeAll(async () => {
    srv = await startTestServer({ room: 'game', random: seeded(5), now: () => clock.t });
    t = await startTable(srv);
    await toDayOne(t);
    // Night 1: the mafia shoot a citizen the Doctor saves; the Detective asks about the Godfather.
    await t.step('callNight');
    const citizen = g(t).players.find((p) => roleOf(g(t), p.id) === 'simpleCitizen')?.id as string;
    await walkNight(t, { mafia: citizen, doctor: citizen, detective: byRole(t, 'godfather') });
    await publishMorning(t);
    await t.step('startDay', { startSeat: 1 });
    // Day 2: the Godfather leaves the table; the citizens win.
    await t.step('eliminate', { playerId: byRole(t, 'godfather'), cause: 'other' });
    sockets = [t.screen, ...t.phones.values()];
    await t.barrier();
    for (const c of sockets) at.end.set(c, c.frames.length);
    await t.step('endGame');
  });

  afterAll(async () => {
    t?.close();
    await srv?.close();
  });

  test('[SECRECY:player] over a real game no phone frame before GameEnded holds a recap key; every phone frame after it does', () => {
    expect(t.phones.size).toBe(6);
    for (const [id, c] of t.phones) {
      const before = c.frames.slice(0, at.end.get(c)).filter((f) => f.frame === 'view').map((f) => (f as unknown as ViewFrame).view);
      const after = c.frames.slice(at.end.get(c)).filter((f) => f.frame === 'view').map((f) => (f as unknown as ViewFrame).view);
      expect(before.length, id).toBeGreaterThan(5);
      expect(before.filter(hasRecap), id).toEqual([]);
      expect(after.length, id).toBeGreaterThan(0);
      expect(after.every(hasRecap), id).toBe(true);
    }
    expect(t.problems.player).toEqual([]);
  });

  test('[SECRECY:public] over a real game no public frame before GameEnded holds a recap key; every public frame after it does', () => {
    const c = t.screen;
    const before = c.frames.slice(0, at.end.get(c)).filter((f) => f.frame === 'view').map((f) => (f as unknown as ViewFrame).view);
    const after = c.frames.slice(at.end.get(c)).filter((f) => f.frame === 'view').map((f) => (f as unknown as ViewFrame).view);
    expect(before.length).toBeGreaterThan(5);
    expect(before.filter(hasRecap)).toEqual([]);
    expect(after.length).toBeGreaterThan(0);
    expect(after.every(hasRecap)).toBe(true);
    expect(t.problems.public).toEqual([]);
  });

  test('[A6] undoing GameEnded deletes the history file and takes the recap off every frame; ending again writes one file', async () => {
    expect(historyFiles(srv.dataDir)).toHaveLength(1);
    for (const c of sockets) at.undo.set(c, c.frames.length);
    await t.step('undo');
    expect(g(t).ended).toBeUndefined();
    expect(historyFiles(srv.dataDir)).toEqual([]);
    for (const c of sockets) {
      const after = c.frames.slice(at.undo.get(c)).filter((f) => f.frame === 'view').map((f) => (f as unknown as ViewFrame).view);
      expect(after.length).toBeGreaterThan(0);
      expect(after.some(hasRecap)).toBe(false);
    }
    expect('recap' in t.godView()).toBe(false);
    await t.step('endGame');
    expect(historyFiles(srv.dataDir)).toHaveLength(1);
    expect(views(t.screen).at(-1)).toHaveProperty('recap');
    expect(t.problems).toEqual({ player: [], public: [] });
  });

  test('[A6] GameEnded writes data/history/<date>-<gameId>.json with theme, winner, every player\'s role and the recap; God\'s history lists it after a server restart', async () => {
    const game = g(t) as Game;
    const events = (JSON.parse(readFileSync(path.join(srv.dataDir, 'games', `${game.id}.json`), 'utf8')) as { events: GameEvent[] }).events;
    const [name] = historyFiles(srv.dataDir);
    expect(name).toBe(`${localDate(clock.t)}-${game.id}.json`);
    const file = JSON.parse(readFileSync(path.join(srv.dataDir, 'history', name), 'utf8')) as Record<string, unknown>;
    expect(file).toMatchObject({ format: 1, gameId: game.id, date: localDate(clock.t), endedAt: clock.t, theme: 'c', winner: 'citizen' });
    const players = file.players as { id: string; profileId: string; name: string; seat: number; role: string; alive: boolean }[];
    expect(players).toHaveLength(6);
    for (const p of game.players) {
      expect(players).toContainEqual({ id: p.id, profileId: p.profileId, name: p.name, avatar: p.avatar, seat: p.seat, alive: p.alive, role: roleOf(game, p.id) });
    }
    expect(file.recap).toEqual(JSON.parse(JSON.stringify(recap(events))));
    const items = (file.recap as ReturnType<typeof recap>).rounds.flatMap((r) => r.items);
    expect(items.some((i) => i.kind === 'act' && i.act === 'ask')).toBe(true);
    // After a restart the ended game is not reloaded: God is on the create screen, with the game in the history.
    const token = t.godToken;
    t.close();
    await srv.restart();
    const god = client(srv.wsUrl, 'god', { token });
    const view = (await waitFor(() => god.views().find((v) => v.view.audience === 'god'), 3000, 'god view')).view;
    expect(view.game).toBeNull();
    expect(view.history).toEqual([
      {
        gameId: game.id,
        endedAt: clock.t,
        theme: 'c',
        winner: 'citizen',
        players: players.map((p) => ({ name: p.name, avatar: null, seat: p.seat, alive: p.alive, role: p.role })),
      },
    ]);
    const profiles = view.profiles as { profileId: string; games?: number }[];
    expect(profiles).toHaveLength(6);
    expect(profiles.every((p) => p.games === 1)).toBe(true);
    // The public screen gets no history.
    const screen = client(srv.wsUrl, 'screen');
    const pub = (await screen.nextView()).view;
    expect(pub).not.toHaveProperty('history');
    god.close();
    screen.close();
  });
});

test('[A6] when the history file cannot be written, endGame is refused saveFailed and the game is not ended', async () => {
  // DATA_DIR/history is a file, so the history folder cannot be made.
  const srv = await startTestServer({ room: 'game', random: seeded(5), files: { history: 'not a folder' } });
  const t = await startTable(srv);
  try {
    await toDayOne(t);
    await t.step('eliminate', { playerId: byRole(t, 'godfather'), cause: 'other' });
    expect(g(t).winHint).toBe('citizen');
    const said = loadTerminalStrings().saveFailed;
    const before = srv.lines.filter((l) => l === said).length;
    const ack = await t.attempt('endGame');
    expect(ack).toMatchObject({ ok: false, refused: { key: 'saveFailed' } });
    expect(g(t).ended).toBeUndefined();
    const file = JSON.parse(readFileSync(path.join(srv.dataDir, 'games', `${g(t).id}.json`), 'utf8')) as { events: GameEvent[] };
    expect(file.events.some((e) => e.type === 'GameEnded')).toBe(false);
    // The terminal printed the save-failed line for this refusal.
    expect(srv.lines.filter((l) => l === said).length).toBe(before + 1);
    for (const c of [t.screen, ...t.phones.values()]) expect(views(c).some(hasRecap)).toBe(false);
  } finally {
    t.close();
    await srv.close();
  }
});

test('[A6] when the game file cannot be written after the history file, endGame is refused saveFailed, the history file is removed and the game is not ended', async () => {
  const srv = await startTestServer({ room: 'game', random: seeded(5) });
  const t = await startTable(srv);
  const games = path.join(srv.dataDir, 'games');
  try {
    await toDayOne(t);
    await t.step('eliminate', { playerId: byRole(t, 'godfather'), cause: 'other' });
    expect(g(t).winHint).toBe('citizen');
    // The games folder is read-only: the history file can be written, the game file cannot.
    chmodSync(games, 0o555);
    const ack = await t.attempt('endGame');
    chmodSync(games, 0o755);
    expect(ack).toMatchObject({ ok: false, refused: { key: 'saveFailed' } });
    expect(existsSync(path.join(srv.dataDir, 'history'))).toBe(true);
    expect(historyFiles(srv.dataDir)).toEqual([]);
    expect(g(t).ended).toBeUndefined();
    const file = JSON.parse(readFileSync(path.join(games, `${g(t).id}.json`), 'utf8')) as { events: GameEvent[] };
    expect(file.events.some((e) => e.type === 'GameEnded')).toBe(false);
    for (const c of [t.screen, ...t.phones.values()]) expect(views(c).some(hasRecap)).toBe(false);
    // Once the folder is writable again the end goes through and writes one file.
    await t.step('endGame');
    expect(historyFiles(srv.dataDir)).toHaveLength(1);
  } finally {
    chmodSync(games, 0o755);
    t.close();
    await srv.close();
  }
});

test('[A6] unreadable history files are skipped and left as they are; God\'s history lists the readable ones', async () => {
  const good = JSON.parse(readFileSync(new URL('../fixtures/games/history/h2.json', import.meta.url), 'utf8')) as { gameId: string; date: string; endedAt: number };
  const files: Record<string, unknown> = {
    [`history/${good.date}-${good.gameId}.json`]: good,
    'history/2027-01-01-gbad.json': 'not json {',
    'history/2027-01-02-gshape.json': { format: 1, gameId: 'gshape' },
    'history/2027-01-03-gformat.json': { ...good, gameId: 'gformat', format: 2 },
  };
  const srv = await startTestServer({ room: 'game', random: seeded(5), files });
  const t = await startTable(srv);
  try {
    const history = t.godView().history as { gameId: string; endedAt: number }[];
    expect(history.map((h) => h.gameId)).toEqual([good.gameId]);
    expect(history[0].endedAt).toBe(good.endedAt);
    expect(readFileSync(path.join(srv.dataDir, 'history', '2027-01-01-gbad.json'), 'utf8')).toBe('not json {');
    expect(historyFiles(srv.dataDir)).toHaveLength(4);
  } finally {
    t.close();
    await srv.close();
  }
});
