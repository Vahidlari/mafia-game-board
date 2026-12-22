// What a screenshot state can use: a real server with a controllable clock, a Node God client that sends
// real commands, and helpers that open browser pages on the phone and tv sizes.
import { readFileSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { startServer, type RunningServer } from '../../src/server/app.ts';
import { connect, type Connection, type NetEvent } from '../../src/client/shared/net/index.ts';
import { seeded } from '../fixtures/engine.ts';
import { fixtureFile, historyFixtureFile, HISTORY_FIXTURES, type FixtureGame, type FixtureName, type S10FixtureName, type S11FixtureName, type S13FixtureName, type S14FixtureName, type S17FixtureName, type S25FixtureName, type S9FixtureName } from '../fixtures/games/build.ts';

export type Size = 'phone' | 'tv';
export type View = 'player' | 'god' | 'public';

export const SIZES: Record<Size, { width: number; height: number; phone: boolean }> = {
  phone: { width: 390, height: 844, phone: true },
  tv: { width: 1280, height: 720, phone: false },
};
const ROUTES: Record<View, string> = { player: '/', god: '/god', public: '/screen' };

export type OpenOptions = {
  /** Put the God token in localStorage so the page is paired. */
  god?: boolean;
  /** A player token to put in localStorage, so the page is that player's phone. */
  player?: string;
  init?: (page: Page) => Promise<void>;
  /** S18: the page asks for reduced motion (`prefers-reduced-motion: reduce`). */
  reducedMotion?: boolean;
  /** S24: a smaller phone than the usual 390 x 844 (a shot of the smallest supported phone). */
  viewport?: { width: number; height: number };
};

export type ThemeOf = 'a' | 'b' | 'c';

export type Ctx = {
  readonly url: string;
  /** The theme of the games the states build: a fixture's `GameCreated`, the stored `lastTheme` and `createGame`. */
  theme: ThemeOf;
  /** The server's clock (settable). */
  readonly clock: { now(): number; advance(ms: number): void };
  /** The newest 6-digit God code printed in the terminal. */
  code(): string;
  /** The Node God client: pairs on first use, then sends real commands. */
  godCommand(type: 'start' | 'pause' | 'resume' | 'extend'): Promise<void>;
  /** Pairs a Node client as God and returns its token. */
  godToken(): Promise<string>;
  /** Closes the Node God client (the token stays valid), so counts show only the pages. */
  releaseGod(): void;
  /** The paired Node God connection (pairs it first if needed). */
  godConn(): Promise<Connection>;
  /** Drops the server and starts another on the same data, `ms` later on the clock. */
  restart(advanceMs: number): Promise<void>;
  /** Opens a page in its own context. */
  open(view: View, size: Size, opts?: OpenOptions): Promise<Page>;
  /** Opens the other two kinds of device (small), so the counts show one of each. */
  others(view: View): Promise<void>;
  /** Raw protocol access for states that need a second phone. */
  connectNode(entry: 'god' | 'player' | 'screen'): { conn: Connection; storage: Map<string, string> };
  /** Waits for a connection's view to satisfy `pred`. */
  until(conn: Connection, pred: (view: unknown) => boolean, ms?: number): Promise<void>;
  /**
   * Restarts the server as the game room on a fixture game (tests/fixtures/games/), at its clock and seed. An ended
   * fixture is loaded without its last event and ended by a real `endGame` (ended games are never reloaded).
   */
  startGame(name: FixtureName | S9FixtureName | S10FixtureName | S11FixtureName | S13FixtureName | S14FixtureName | S17FixtureName | S25FixtureName): Promise<void>;
  /** S17: puts the three history fixtures in the data folder, and their players as saved profiles (read at the next boot). */
  seedHistory(): Promise<void>;
  /** Restarts the server as the game room with no game. */
  noGame(): Promise<void>;
  /** Sends a game-room command as the Node God and waits for its ack and the next view. */
  god(type: string, payload?: unknown): Promise<void>;
  /** A Node phone claims this player's profile. */
  claim(playerId: string): Promise<void>;
  /** A player token for a fixture's player (put it in the phone page's storage). */
  playerToken(playerId: string): string;
  /** Called by the runner for each request that is not to the test origin. */
  external: string[];
};

export type State = {
  view: View;
  size: Size;
  state?: string;
  /** Fonts that must load for this shot (`document.fonts.load` finds a face and it is loaded). */
  fonts?: string[];
  /** Builds the scene and returns the page to photograph. */
  setup(ctx: Ctx): Promise<Page>;
};

const memStorage = () => {
  const m = new Map<string, string>();
  return {
    m,
    api: {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    },
  };
};

export async function createCtx(browser: Browser, external: string[]): Promise<{ ctx: Ctx; close(): Promise<void> }> {
  const tmp = await realpath(os.tmpdir());
  const dataDir = await mkdtemp(path.join(tmp, 'mafia-shots-'));
  let clockNow = 1_800_000_000_000;
  const lines: string[] = [];
  let server: RunningServer;
  let url = '';
  const contexts: BrowserContext[] = [];
  const conns: Connection[] = [];
  let god: { conn: Connection; storage: Map<string, string> } | null = null;
  let token: string | null = null;
  let room: 'game' | 'netcheck' = 'netcheck';
  let random: (() => number) | undefined;

  const boot = async () => {
    server = await startServer({
      port: 0,
      host: '127.0.0.1',
      dataDir,
      distDir: 'dist',
      now: () => clockNow,
      keepAwake: false,
      room,
      ...(random ? { random } : {}),
      lanAddress: '127.0.0.1',
      out: (line) => lines.push(...line.split('\n')),
    });
    url = `http://127.0.0.1:${server.port}`;
  };
  await boot();

  const until = (conn: Connection, pred: (view: unknown) => boolean, ms = 8000) =>
    new Promise<void>((resolve, reject) => {
      if (conn.view !== null && pred(conn.view)) return resolve();
      const timer = setTimeout(() => {
        off();
        reject(new Error(`view did not match within ${ms} ms: ${JSON.stringify(conn.view)}`));
      }, ms);
      const off = conn.subscribe((e: NetEvent) => {
        if (e.kind === 'view' && pred(e.view)) {
          clearTimeout(timer);
          off();
          resolve();
        }
      });
    });

  const connectNode = (entry: 'god' | 'player' | 'screen', stored?: string) => {
    const { m, api } = memStorage();
    if (stored && entry !== 'screen') m.set(`mafia.token.${entry}`, stored);
    const conn = connect({ url: `ws://127.0.0.1:${server.port}/ws`, entry, storage: api });
    conns.push(conn);
    return { conn, storage: m };
  };

  const code = () => {
    const all = lines.map((l) => l.trim()).filter((l) => /^\d{6}$/.test(l));
    if (!all.length) throw new Error('no pairing code printed');
    return all[all.length - 1];
  };

  const godToken = async () => {
    if (token) return token;
    if (!god) {
      god = connectNode('god');
      await until(god.conn, (v) => (v as { kind?: string }).kind === 'unpaired');
      god.conn.pair(code());
      await until(god.conn, (v) => (v as { audience?: string }).audience === 'god');
    }
    token = god.storage.get('mafia.token.god') ?? null;
    if (!token) throw new Error('God client got no token');
    return token;
  };

  const ctx: Ctx = {
    theme: 'b',
    get url() {
      return url;
    },
    clock: {
      now: () => clockNow,
      advance: (ms) => {
        clockNow += ms;
      },
    },
    code,
    godToken,
    async godConn() {
      await godToken();
      // After a restart or startGame the token still holds: connect again with it.
      if (!god && token) god = connectNode('god', token);
      if (!god) throw new Error('the Node God client was released');
      return god.conn;
    },
    releaseGod() {
      god?.conn.close();
      god = null;
    },
    async godCommand(type) {
      await godToken();
      if (!god) throw new Error('the Node God client was released');
      const g = god;
      const view = g.conn.view as { step: string };
      const before = JSON.stringify((g.conn.view as { timer: unknown }).timer);
      const id = g.conn.command(type, {}, view.step);
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`no ack for ${type}`)), 5000);
        const off = g.conn.subscribe((e) => {
          if (e.kind === 'ack' && e.ack.id === id) {
            clearTimeout(timer);
            off();
            if (e.ack.ok) resolve();
            else reject(new Error(`${type} refused: ${e.ack.refused.key}`));
          }
        });
      });
      // The ack comes before the new view; the next command must name the new step.
      await until(g.conn, (v) => JSON.stringify((v as { timer: unknown }).timer) !== before);
    },
    async restart(advanceMs) {
      for (const c of conns) c.close();
      conns.length = 0;
      god = null;
      // The token stays valid: sessions are saved with the data.
      await server.close();
      clockNow += advanceMs;
      await boot();
    },
    async open(view, size, opts = {}) {
      const s = SIZES[size];
      const context = await browser.newContext({
        viewport: opts.viewport ?? { width: s.width, height: s.height },
        deviceScaleFactor: s.phone ? 2 : 1,
        isMobile: s.phone,
        hasTouch: s.phone,
        locale: 'fa-IR',
        ...(opts.reducedMotion ? { reducedMotion: 'reduce' as const } : {}),
      });
      contexts.push(context);
      const origin = url;
      await context.route('**/*', (route) => {
        const target = route.request().url();
        if (target.startsWith(origin + '/') || target === origin) return route.continue();
        external.push(target);
        return route.abort();
      });
      if (opts.god) {
        const token = await godToken();
        await context.addInitScript((t) => localStorage.setItem('mafia.token.god', t), token);
      }
      if (opts.player) await context.addInitScript((t) => localStorage.setItem('mafia.token.player', t), opts.player);
      const page = await context.newPage();
      page.on('websocket', (ws) => {
        if (!ws.url().startsWith(`ws://127.0.0.1:${server.port}/`)) external.push(ws.url());
      });
      if (opts.init) await opts.init(page);
      await page.goto(`${url}${ROUTES[view]}`);
      return page;
    },
    async others(view) {
      for (const v of ['god', 'player', 'public'] as const) {
        if (v === view) continue;
        const page = await ctx.open(v, 'phone', { god: v === 'god' });
        await page.waitForSelector('[data-view="netcheck"]');
      }
    },
    connectNode: (entry) => connectNode(entry),
    until,
    async noGame() {
      for (const c of conns) c.close();
      conns.length = 0;
      god = null;
      await server.close();
      room = 'game';
      await writeFile(path.join(dataDir, 'prefs.json'), `${JSON.stringify({ lastTheme: ctx.theme })}\n`);
      await boot();
    },
    async seedHistory() {
      const dir = path.join(dataDir, 'history');
      await mkdir(dir, { recursive: true });
      const profiles = new Map<string, { profileId: string; name: string; avatar: string | null }>();
      for (const name of HISTORY_FIXTURES) {
        const entry = JSON.parse(readFileSync(historyFixtureFile(name), 'utf8')) as { date: string; gameId: string; players: { profileId: string; name: string }[] };
        await copyFile(historyFixtureFile(name), path.join(dir, `${entry.date}-${entry.gameId}.json`));
        for (const p of entry.players) if (!profiles.has(p.profileId)) profiles.set(p.profileId, { profileId: p.profileId, name: p.name, avatar: null });
      }
      await writeFile(path.join(dataDir, 'profiles.json'), `${JSON.stringify({ profiles: [...profiles.values()] })}\n`);
    },
    async god(type, payload = {}) {
      const conn = await ctx.godConn();
      await until(conn, (v) => (v as { audience?: string }).audience === 'god');
      const view = () => conn.view as { step: string };
      const before = JSON.stringify(view());
      const sent = type === 'createGame' ? { ...(payload as object), theme: ctx.theme } : payload;
      const id = conn.command(type, sent, view().step);
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`no ack for ${type}`)), 5000);
        const off = conn.subscribe((e) => {
          if (e.kind !== 'ack' || e.ack.id !== id) return;
          clearTimeout(timer);
          off();
          if (e.ack.ok) resolve();
          else reject(new Error(`${type} refused: ${e.ack.refused.key}`));
        });
      });
      await until(conn, (v) => JSON.stringify(v) !== before);
    },
    async claim(playerId) {
      const godConn = await ctx.godConn();
      await until(godConn, (v) => !!(v as { game?: unknown }).game);
      const players = (godConn.view as { game: { players: { id: string; profileId: string }[] } }).game.players;
      const profileId = players.find((p) => p.id === playerId)?.profileId;
      if (!profileId) throw new Error(`no player ${playerId}`);
      const { conn } = connectNode('player');
      await until(conn, (v) => (v as { kind?: string }).kind === 'join');
      conn.join({ profileId });
      await until(godConn, (v) => (v as { claimed: string[] }).claimed.includes(playerId));
    },
    async startGame(name) {
      const f = JSON.parse(readFileSync(fixtureFile(name), 'utf8')) as FixtureGame;
      (f.events[0].payload as { theme: string }).theme = ctx.theme;
      const ended = f.events.at(-1)?.type === 'GameEnded';
      const events = ended ? f.events.slice(0, -1) : f.events;
      const gameId = (f.events[0].payload as { gameId: string }).gameId;
      await mkdir(path.join(dataDir, 'games'), { recursive: true });
      await writeFile(path.join(dataDir, 'games', `${gameId}.json`), `${JSON.stringify({ format: 1, events, undone: [] })}\n`);
      for (const c of conns) c.close();
      conns.length = 0;
      god = null;
      await server.close();
      clockNow = f.clock;
      room = 'game';
      random = seeded(f.seed);
      await boot();
      if (!ended) return;
      // God taps End game on the fixture's win hint.
      const g = token ? connectNode('god', token) : null;
      if (g) god = g;
      await godToken();
      const conn = god?.conn;
      if (!conn) throw new Error('no God connection');
      await until(conn, (v) => (v as { audience?: string }).audience === 'god');
      const id = conn.command('endGame', {}, (conn.view as { step: string }).step);
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('no ack for endGame')), 5000);
        const off = conn.subscribe((e) => {
          if (e.kind === 'ack' && e.ack.id === id) {
            clearTimeout(timer);
            off();
            if (e.ack.ok) resolve();
            else reject(new Error(`endGame refused: ${e.ack.refused.key}`));
          }
        });
      });
      await until(conn, (v) => !!(v as { game?: { ended?: unknown } }).game?.ended);
    },
    playerToken: (playerId) => server.issuePlayerToken(playerId),
    external,
  };

  return {
    ctx,
    async close() {
      for (const c of conns) c.close();
      for (const c of contexts) await c.close().catch(() => undefined);
      await server.close();
      await rm(dataDir, { recursive: true, force: true });
    },
  };
}
