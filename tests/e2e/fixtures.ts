// Shared e2e fixture: a real server in this process on a free port (fresh DATA_DIR, no keep-awake),
// and helpers that open pages in separate browser contexts, one per device.
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test as base, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { startServer, type RoomName, type RunningServer } from '../../src/server/app.ts';
import { connect, type Connection } from '../../src/client/shared/net/index.ts';
import type { GodView, PlayerView } from '../../src/views/index.ts';
import { NAMES, seeded } from '../fixtures/engine.ts';
import { fixtureFile, type FixtureGame, type S14FixtureName } from '../fixtures/games/build.ts';

export type Srv = {
  port: number;
  url: string;
  lines: string[];
  /** The newest 6-digit God code printed in the terminal. */
  code(): string;
  server: RunningServer;
};

/** A Node client next to the browser pages: a second socket of the paired God, or a phone. */
export type NodeGod = {
  conn: Connection;
  view(): GodView;
  /** Sends a command and waits for its ack and the next view. */
  send(type: string, payload?: unknown): Promise<void>;
  /** Adds `n` phoneless players with new profiles (names from the engine fixtures) and returns their ids. */
  addPlayers(n: number): Promise<string[]>;
};

export type Phone = { conn: Connection; playerId: string };

type Fixtures = {
  room: RoomName;
  /** A fixture game (tests/fixtures/games/) the server loads at start; its timers that run need the real clock. */
  game: S14FixtureName | null;
  /** The theme put into a fixture game's `GameCreated` (null keeps the stored one). */
  theme: 'a' | 'b' | 'c' | null;
  /** A phone that joins with a new name, or claims a saved profile with `{ profileId }`. */
  phone: (who: string | { profileId: string }) => Promise<Phone>;
  /** Pairs a God page on the game room. */
  godConsole: () => Promise<Page>;
  /** A Node client holding the same token as a paired God page. */
  nodeGod: (page: Page) => Promise<NodeGod>;
  srv: Srv;
  device: (path: string, init?: (page: Page) => Promise<void>) => Promise<Page>;
  pairedGod: () => Promise<Page>;
};

const DEVICE_KEYS = ['viewport', 'userAgent', 'isMobile', 'hasTouch', 'deviceScaleFactor', 'locale'] as const;

export async function newContext(browser: Browser): Promise<BrowserContext> {
  const use = base.info().project.use as Record<string, unknown>;
  const opts: Record<string, unknown> = {};
  for (const k of DEVICE_KEYS) if (use[k] !== undefined) opts[k] = use[k];
  return browser.newContext(opts);
}

/** Waits until the connection's view satisfies `pred`. */
export async function untilView(conn: Connection, pred: (view: unknown) => boolean): Promise<void> {
  await expect.poll(() => conn.view !== null && pred(conn.view), { timeout: 8000, intervals: [20, 50, 100] }).toBe(true);
}

const nodeClient = (port: number, entry: 'god' | 'player', token?: string): Connection => {
  const store = new Map<string, string>(token ? [[`mafia.token.${entry}`, token]] : []);
  return connect({
    url: `ws://127.0.0.1:${port}/ws`,
    entry,
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k) },
  });
};

export const test = base.extend<Fixtures>({
  room: ['netcheck', { option: true }],
  game: [null, { option: true }],
  theme: [null, { option: true }],
  phone: async ({ srv }, use) => {
    const conns: Connection[] = [];
    await use(async (who) => {
      const conn = nodeClient(srv.port, 'player');
      conns.push(conn);
      await untilView(conn, () => true);
      conn.join(typeof who === 'string' ? { newProfile: { name: who, avatar: null } } : who);
      await untilView(conn, (v) => !!(v as PlayerView).me);
      return { conn, playerId: (conn.view as PlayerView).me?.id as string };
    });
    for (const c of conns) c.close();
  },
  godConsole: async ({ device, srv }, use) => {
    await use(async () => {
      const page = await device(`/god#pair=${srv.code()}`);
      await expect(page.locator('[data-view="game"]')).toBeVisible();
      return page;
    });
  },
  nodeGod: async ({ srv }, use) => {
    const conns: Connection[] = [];
    await use(async (page) => {
      const token = (await page.evaluate(() => localStorage.getItem('mafia.token.god'))) as string;
      const conn = nodeClient(srv.port, 'god', token);
      conns.push(conn);
      await untilView(conn, (v) => (v as GodView).audience === 'god');
      const view = () => conn.view as GodView;
      const send = async (type: string, payload: unknown = {}) => {
        const before = JSON.stringify(view());
        const id = conn.command(type, payload, view().step);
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
        await untilView(conn, (v) => JSON.stringify(v) !== before);
      };
      return {
        conn,
        view,
        send,
        async addPlayers(n) {
          for (let i = 0; i < n; i++) await send('addPlayer', { newProfile: { name: NAMES[i], avatar: null } });
          return view().game?.players.map((p) => p.id) ?? [];
        },
      };
    });
    for (const c of conns) c.close();
  },
  srv: async ({ baseURL, room, game, theme }, use) => {
    void baseURL;
    const tmp = await realpath(os.tmpdir());
    const dataDir = await mkdtemp(path.join(tmp, 'mafia-e2e-'));
    const lines: string[] = [];
    let random: (() => number) | undefined;
    if (game) {
      const f = JSON.parse(readFileSync(fixtureFile(game), 'utf8')) as FixtureGame;
      if (theme) (f.events[0].payload as { theme: string }).theme = theme;
      await mkdir(path.join(dataDir, 'games'), { recursive: true });
      await writeFile(path.join(dataDir, 'games', `${(f.events[0].payload as { gameId: string }).gameId}.json`), `${JSON.stringify({ format: 1, events: f.events, undone: [] })}\n`);
      random = seeded(f.seed);
    }
    const server = await startServer({
      port: 0,
      host: '127.0.0.1',
      dataDir,
      distDir: 'dist',
      now: Date.now,
      keepAwake: false,
      room,
      ...(random ? { random } : {}),
      lanAddress: '127.0.0.1',
      out: (line) => lines.push(...line.split('\n')),
    });
    const codes = () => lines.map((l) => l.trim()).filter((l) => /^\d{6}$/.test(l));
    await use({
      port: server.port,
      url: `http://127.0.0.1:${server.port}`,
      lines,
      code: () => {
        const all = codes();
        if (!all.length) throw new Error('no pairing code printed');
        return all[all.length - 1];
      },
      server,
    });
    await server.close();
    await rm(dataDir, { recursive: true, force: true });
  },
  device: async ({ browser, srv }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async (route, init) => {
      const ctx = await newContext(browser);
      contexts.push(ctx);
      const page = await ctx.newPage();
      if (init) await init(page);
      await page.goto(`${srv.url}${route}`);
      return page;
    });
    for (const c of contexts) await c.close();
  },
  pairedGod: async ({ device, srv }, use) => {
    await use(async () => {
      const page = await device(`/god#pair=${srv.code()}`);
      await expect(page.locator('[data-view="netcheck"]')).toBeVisible();
      return page;
    });
  },
});

export { expect };

/** A 390x844 phone, as in the shots. WebKit keeps the old `100dvh` after a live resize, hence the reload. */
export async function fullHeight(page: Page): Promise<void> {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator('[data-view="game"]')).toBeVisible();
}

/** Visible text of a page without the parts marked `data-latin` (names, the address). */
export const visibleText = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const clone = document.body.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[data-latin]').forEach((e) => e.remove());
    clone.querySelectorAll('script, style').forEach((e) => e.remove());
    return clone.textContent ?? '';
  });

/** Remaining milliseconds on the ring, as the end time on this device's clock, so pages can be compared. */
export const endEstimate = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const el = document.querySelector('[data-remaining-ms]') as HTMLElement | null;
    if (!el) return Number.NaN;
    return Date.now() + Number(el.dataset.remainingMs);
  });
