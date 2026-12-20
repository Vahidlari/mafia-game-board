// The game room over real sockets (S8): stored acks, stale taps, who may command, restarts, the timer, unreadable
// files, folding time, undo and closing a game.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { fold, type GameEvent } from '../../src/engine/index.ts';
import { cmd, more, NAMES, lobby, seeded, T0 } from '../fixtures/engine.ts';
import { fixtureFile, type FixtureGame, type FixtureName } from '../fixtures/games/build.ts';
import { client, command, uuid } from '../helpers/client.ts';
import { g, startTable, walkNight, type Table } from '../helpers/game.ts';
import { leaks } from '../helpers/leaks.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { sleep, waitFor } from '../helpers/wait.ts';

const fixture = (name: FixtureName) => JSON.parse(readFileSync(fixtureFile(name), 'utf8')) as FixtureGame;
const gameFile = (name: FixtureName) => ({ 'games/g1.json': { format: 1, events: fixture(name).events, undone: [] } });
const strings = JSON.parse(readFileSync(new URL('../../content/terminal.json', import.meta.url), 'utf8')) as Record<string, string>;

let srv: TestServer | null = null;
let table: Table | null = null;
afterEach(async () => {
  table?.close();
  table = null;
  await srv?.close();
  srv = null;
});

/** A server on a fixture game, with a clock that runs in real time from `start`. */
async function onFixture(name: FixtureName, start = fixture(name).clock) {
  const offset = { ms: start - Date.now() };
  srv = await startTestServer({ room: 'game', random: seeded(fixture(name).seed), files: gameFile(name), now: () => Date.now() + offset.ms });
  table = await startTable(srv);
  return { srv, t: table, offset };
}

const savedEvents = (dataDir: string, id = 'g1') =>
  (JSON.parse(readFileSync(path.join(dataDir, 'games', `${id}.json`), 'utf8')) as { events: GameEvent[] }).events;

/** After a restart: God pairs again with the newly printed code (the old table's sockets are closed). */
async function reopen(s: TestServer, t: Table): Promise<Table> {
  t.close();
  table = await startTable(s);
  return table;
}

test('[A4] a resent command gets the stored ack and is applied once, also after a restart', async () => {
  srv = await startTestServer({ room: 'game', random: seeded(1) });
  let t = (table = await startTable(srv));
  await t.step('createGame', { theme: 'b' });
  const id = uuid();
  const at = String(t.godView().step);
  const add = { newProfile: { name: NAMES[0], avatar: null } };
  const first = await t.attempt('addPlayer', add, { id, at });
  expect(first).toEqual({ frame: 'ack', id, ok: true });
  expect(await t.attempt('addPlayer', add, { id, at })).toEqual(first);
  expect(g(t).players).toHaveLength(1);
  await srv.restart();
  t = await reopen(srv, t);
  expect(g(t).players).toHaveLength(1);
  expect(await t.attempt('addPlayer', add, { id, at })).toEqual(first);
  expect(g(t).players).toHaveLength(1);
  expect(savedEvents(srv.dataDir, g(t).id).filter((e) => e.type === 'PlayerAdded')).toHaveLength(1);
});

test('[A4] a tap made on an earlier step is refused stale', async () => {
  const { t } = await onFixture('lobby');
  const lobbyStep = String(t.godView().step);
  expect(lobbyStep).toBe('g1:lobby');
  await t.step('deal');
  expect(t.godView().step).toBe('g1:dealt');
  // A second God device tapped on the lobby step.
  const stale = await t.attempt('removePlayer', { playerId: 'p1' }, { at: lobbyStep });
  expect(stale.refused).toEqual({ key: 'stale' });
  expect(g(t).players).toHaveLength(10);
});

test('[A4] players and the public cannot send commands; timerElapsed from God is refused', async () => {
  const { srv: s, t } = await onFixture('day');
  const phone = client(s.wsUrl, 'player', { token: s.issuePlayerToken('p1') });
  const anon = client(s.wsUrl, 'player');
  t.record(phone, 'p1');
  t.record(anon, null);
  await phone.nextView();
  await anon.nextView();
  const before = g(t).seq;
  for (const c of [phone, anon, t.screen]) {
    const c1 = command('pauseTimer', String(t.godView().step));
    const from = c.frames.length;
    c.send(c1);
    expect(await c.next((f) => f.frame === 'ack' && f.id === c1.id, from)).toEqual({ frame: 'ack', id: c1.id, ok: false, refused: { key: 'notAllowed' } });
  }
  expect((await t.attempt('timerElapsed')).refused).toEqual({ key: 'notAllowed' });
  await t.barrier();
  expect(g(t).seq).toBe(before);
  expect(g(t).timer?.endsAt).toBe(T0 + 60_000);
});

test('[A6] restart mid-night: every client reconnects to the same view', async () => {
  const { srv: s, t } = await onFixture('night');
  const token = s.issuePlayerToken('p3');
  const phone = client(s.wsUrl, 'player', { token });
  await phone.nextView();
  await t.barrier();
  const godBefore = { step: t.godView().step, game: t.godView().game };
  const phoneBefore = phone.lastView()?.view;
  const screenBefore = t.screen.lastView()?.view;
  expect(phoneBefore).toEqual({ kind: 'game', audience: 'player', theme: 'b', phase: 'night', nightNumber: 1 });
  phone.close();
  await s.restart();
  expect(s.lines).toContain(strings.gameResumed.replace('{game}', 'g1'));
  const t2 = await reopen(s, t);
  const phone2 = client(s.wsUrl, 'player', { token });
  await phone2.nextView();
  expect(phone2.lastView()?.view).toEqual(phoneBefore);
  expect(t2.screen.lastView()?.view).toEqual(screenBefore);
  expect({ step: t2.godView().step, game: t2.godView().game }).toEqual(godBefore);
  phone2.close();
});

test('[A5] restart mid-timer: the turn still ends on time', async () => {
  // The day fixture: a long turn that ends at T0 + 60 s. The server stops and starts again 0.3 s before that.
  const { srv: s, t, offset } = await onFixture('day');
  const endsAt = T0 + 60_000;
  expect(g(t).timer?.endsAt).toBe(endsAt);
  t.close();
  await s.stop();
  offset.ms = endsAt - 300 - Date.now();
  await s.start();
  const t2 = (table = await startTable(s));
  await waitFor(() => (t2.god.lastView()?.view.game as { timer?: unknown } | null)?.timer === undefined, 3000, 'timer end');
  const elapsed = savedEvents(s.dataDir).at(-1);
  expect(elapsed).toMatchObject({ type: 'TimerElapsed', actor: 'system' });
  expect(elapsed?.at).toBeGreaterThanOrEqual(endsAt);
  expect(elapsed?.at).toBeLessThan(endsAt + 1000);
});

test('[A6] an unreadable game file is not loaded and the terminal names it', async () => {
  const bad = '{"format":1,"events":[{"seq":0,"type":"GameCreated"';
  srv = await startTestServer({ room: 'game', files: { 'games/broken.json': bad, 'games/odd.json': { format: 1, events: [{ seq: 0 }], undone: [] } } });
  expect(srv.lines).toContain(strings.gameFileBad.replace('{file}', 'broken.json'));
  expect(srv.lines).toContain(strings.gameFileBad.replace('{file}', 'odd.json'));
  table = await startTable(srv);
  expect(table.godView().game).toBeNull();
  // The file is left untouched.
  expect(readFileSync(path.join(srv.dataDir, 'games', 'broken.json'), 'utf8')).toBe(bad);
});

test('[A6] folding 1,000 events prints its time and stays under 250 ms', () => {
  let x = lobby(16);
  const themes = ['a', 'b', 'c'] as const;
  while (x.events.length < 1000) x = more(x, [cmd('changeTheme', { theme: themes[x.events.length % 3] })]);
  const events = x.events.slice(0, 1000);
  fold(events);
  const t0 = performance.now();
  const state = fold(events);
  const ms = performance.now() - t0;
  console.log(`[A6] fold of ${events.length} events: ${ms.toFixed(2)} ms`);
  expect(state?.seq).toBe(1000);
  expect(ms).toBeLessThan(250);
});

test('[UX5] undo of a published morning item returns the public view to the earlier state', async () => {
  const { t } = await onFixture('morning');
  await t.barrier();
  const before = t.screen.lastView()?.view;
  await t.step('publishMorningItem', { item: 'silenced' });
  expect(t.screen.lastView()?.view).not.toEqual(before);
  expect(t.godView().undo).toMatchObject({ type: 'MorningItemPublished' });
  await t.step('undo');
  expect(t.screen.lastView()?.view).toEqual(before);
  expect(g(t).published.morning).toEqual(['end', 'dead']);
});

test('[UX5] undo removes the newest command with any timer end after it; the same undo id again changes nothing, also after a restart', async () => {
  // The day fixture's long turn ends at T0 + 60 s; the clock starts 0.5 s before.
  const { srv: s, t } = await onFixture('day', T0 + 59_500);
  await t.step('pauseTimer');
  const paused = g(t).timer;
  await t.step('resumeTimer');
  await waitFor(() => (t.godView().game as { timer?: unknown }).timer === undefined, 3000, 'timer end');
  const log = savedEvents(s.dataDir).map((e) => e.type);
  expect(log.slice(-3)).toEqual(['TimerPaused', 'TimerResumed', 'TimerElapsed']);
  const undoId = uuid();
  const at = String(t.godView().step);
  expect(await t.attempt('undo', {}, { id: undoId, at })).toEqual({ frame: 'ack', id: undoId, ok: true });
  expect(g(t).timer).toEqual(paused);
  const after = savedEvents(s.dataDir);
  expect(after.at(-1)?.type).toBe('TimerPaused');
  expect(await t.attempt('undo', {}, { id: undoId, at })).toEqual({ frame: 'ack', id: undoId, ok: true });
  expect(savedEvents(s.dataDir)).toEqual(after);
  await s.restart();
  const t2 = await reopen(s, t);
  expect(await t2.attempt('undo', {}, { id: undoId, at })).toEqual({ frame: 'ack', id: undoId, ok: true });
  expect(savedEvents(s.dataDir)).toEqual(after);
  expect(g(t2).timer).toEqual(paused);
});

test('[UX5] the game creation cannot be undone', async () => {
  srv = await startTestServer({ room: 'game' });
  const t = (table = await startTable(srv));
  await t.step('createGame', { theme: 'b' });
  expect(t.godView().undo).toBeNull();
  expect((await t.attempt('undo')).refused).toEqual({ key: 'nothingToUndo' });
  expect(g(t).phase).toBe('lobby');
});

/** Six phones join, the game is dealt automatically and the introduction night walked to day 1. */
async function dayOne(t: Table) {
  await t.step('createGame', { theme: 'b' });
  for (let i = 0; i < 6; i++) await t.join(NAMES[i]);
  await t.step('changeSettings', { patch: { roleList: ['godfather', 'doctor'], cards: [] } });
  await t.step('setSeats', { order: g(t).players.map((p) => p.id) });
  await t.step('confirmSetup');
  await t.step('deal');
  await t.step('startNight');
}

test('[SECRECY:player] God closes the game mid-day: every phone goes to the join view and no frame holds a role', async () => {
  srv = await startTestServer({ room: 'game', random: seeded(2) });
  const t = (table = await startTable(srv));
  await dayOne(t);
  await walkNight(t, {}, false);
  await t.step('startDay', { startSeat: 1 });
  const from = new Map([...t.phones].map(([id, c]) => [id, c.frames.length]));
  await t.step('closeGame');
  expect(t.godView().game).toBeNull();
  for (const [id, c] of t.phones) {
    const frames = c.frames.slice(from.get(id));
    expect(frames).toContainEqual({ frame: 'session', token: null });
    expect(c.lastView()?.view).toMatchObject({ kind: 'join', game: 'none' });
    for (const f of frames.filter((x) => x.frame === 'view')) expect(leaks(f.view, null, null), id).toEqual([]);
    // The old token now opens the join view.
    const again = client(srv.wsUrl, 'player', { token: t.tokens.get(id) });
    expect((await again.nextView()).view).toMatchObject({ kind: 'join', game: 'none' });
    again.close();
  }
  expect(t.problems.player).toEqual([]);
  expect((await t.attempt('closeGame')).refused).toEqual({ key: 'noGame' });
});

test('[SECRECY:public] God closes the game mid-night: the public screen goes to the no-game view and no frame holds a role or a winner', async () => {
  srv = await startTestServer({ room: 'game', random: seeded(2) });
  const t = (table = await startTable(srv));
  await dayOne(t);
  expect(g(t).phase).toBe('night');
  const from = t.screen.frames.length;
  await t.step('closeGame');
  const frames = t.screen.frames.slice(from);
  expect(t.screen.lastView()?.view).toMatchObject({ kind: 'game', audience: 'public', phase: 'none', address: expect.any(String), joinQrSvg: expect.stringContaining('<svg') });
  for (const f of frames.filter((x) => x.frame === 'view')) {
    expect(leaks(f.view, null, null)).toEqual([]);
    expect(JSON.stringify(f)).not.toMatch(/winner|ended/);
  }
  expect(t.problems.public).toEqual([]);
});

test('[A6] a closed game is not reloaded after a restart and God can create a new game', async () => {
  const { srv: s, t } = await onFixture('day');
  await t.step('closeGame');
  const file = JSON.parse(readFileSync(path.join(s.dataDir, 'games', 'g1.json'), 'utf8')) as { closedAt?: number; events: unknown[] };
  expect(typeof file.closedAt).toBe('number');
  expect(file.events).toEqual(fixture('day').events);
  await s.restart();
  expect(s.lines.filter((l) => l === strings.gameResumed.replace('{game}', 'g1'))).toHaveLength(1);
  const t2 = await reopen(s, t);
  expect(t2.godView().game).toBeNull();
  expect(t2.godView().step).toBe('none');
  await t2.step('createGame', { theme: 'a' });
  expect(g(t2).id).not.toBe('g1');
  expect(existsSync(path.join(s.dataDir, 'games', `${g(t2).id}.json`))).toBe(true);
  await sleep(10);
});
