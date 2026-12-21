// Helpers for the recap and history tests (S17): the game room on a recap fixture loaded without its GameEnded (ended
// games are never reloaded), so God ends it for real; restarts on the same port and data; the laptop at 1280x720.
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { startServer, type RunningServer } from '../../src/server/app.ts';
import { connect, type Connection } from '../../src/client/shared/net/index.ts';
import type { GodView } from '../../src/views/index.ts';
import { seeded, T0 } from '../fixtures/engine.ts';
import { fixtureFile, type FixtureGame } from '../fixtures/games/build.ts';
import { expect, test as base, untilView, type Srv } from './fixtures.ts';

export type RecapGame = 'endRecap' | 'endLong' | 'end';
export type Theme = 'a' | 'b' | 'c';
export const THEMES: Theme[] = ['a', 'b', 'c'];

/** What a test can do with its server beyond the shared fixture. */
export type Ctl = {
  dataDir: string;
  /** Stops the server and starts it again on the same port and data. */
  restart(): Promise<void>;
  /** Restarts the server on another recap fixture (loaded without its GameEnded) in this theme. */
  load(name: RecapGame, theme: Theme): Promise<void>;
};

type Opts = { recapGame: RecapGame; atT0: boolean; ctl: Ctl };

/** The fixture's events up to its GameEnded, with this theme; and its players' profiles, saved as God's profiles. */
function fixtureData(name: RecapGame, theme: Theme): { gameId: string; game: string; profiles: string; seed: number } {
  const f = JSON.parse(readFileSync(fixtureFile(name), 'utf8')) as FixtureGame;
  (f.events[0].payload as { theme: string }).theme = theme;
  const events = f.events.filter((e) => e.type !== 'GameEnded');
  const profiles = f.events.filter((e) => e.type === 'PlayerAdded').map((e) => (e.payload as { profile: { profileId: string; name: string; avatar: string | null } }).profile);
  return {
    gameId: (f.events[0].payload as { gameId: string }).gameId,
    game: `${JSON.stringify({ format: 1, events, undone: [] })}\n`,
    profiles: `${JSON.stringify({ profiles: profiles.map((p) => ({ profileId: p.profileId, name: p.name, avatar: null })) })}\n`,
    seed: f.seed,
  };
}

export const test = base.extend<Opts>({
  recapGame: ['endRecap', { option: true }],
  atT0: [false, { option: true }],
  ctl: async ({ recapGame }, use) => {
    // Filled in by `srv`, which every S17 test uses.
    void recapGame;
    await use({} as Ctl);
  },
  srv: async ({ ctl, recapGame, theme, atT0 }, use) => {
    const tmp = await realpath(os.tmpdir());
    const dataDir = await mkdtemp(path.join(tmp, 'mafia-e2e-s17-'));
    const lines: string[] = [];
    const started = Date.now();
    const now = atT0 ? () => T0 + (Date.now() - started) : Date.now;
    let server: RunningServer | null = null;
    let port = 0;
    let seed = 7;
    const write = async (name: RecapGame, th: Theme) => {
      const d = fixtureData(name, th);
      seed = d.seed;
      await mkdir(path.join(dataDir, 'games'), { recursive: true });
      await writeFile(path.join(dataDir, 'games', `${d.gameId}.json`), d.game);
      await writeFile(path.join(dataDir, 'profiles.json'), d.profiles);
    };
    const start = async () => {
      server = await startServer({
        port,
        host: '127.0.0.1',
        dataDir,
        distDir: 'dist',
        now,
        keepAwake: false,
        room: 'game',
        random: seeded(seed),
        lanAddress: '127.0.0.1',
        out: (line) => lines.push(...line.split('\n')),
      });
      port = server.port;
    };
    const stop = async () => {
      await server?.close();
      server = null;
    };
    await write(recapGame, theme ?? 'b');
    await start();
    ctl.dataDir = dataDir;
    ctl.restart = async () => {
      await stop();
      await start();
    };
    ctl.load = async (name, th) => {
      await stop();
      await write(name, th);
      await start();
    };
    const codes = () => lines.map((l) => l.trim()).filter((l) => /^\d{6}$/.test(l));
    const srv: Srv = {
      get port() {
        return port;
      },
      get url() {
        return `http://127.0.0.1:${port}`;
      },
      lines,
      code: () => {
        const all = codes();
        if (!all.length) throw new Error('no pairing code printed');
        return all[all.length - 1];
      },
      get server() {
        if (!server) throw new Error('server not running');
        return server;
      },
    };
    await use(srv);
    await stop();
    await rm(dataDir, { recursive: true, force: true });
  },
});

export { expect };

/** A Node God on the God page's token: sends one command, waits for its ack and a new view, and closes. */
export async function godSends(srv: Srv, page: Page, type: string, payload: unknown = {}): Promise<GodView> {
  const token = (await page.evaluate(() => localStorage.getItem('mafia.token.god'))) as string;
  const store = new Map<string, string>([['mafia.token.god', token]]);
  const conn: Connection = connect({
    url: `ws://127.0.0.1:${srv.port}/ws`,
    entry: 'god',
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k) },
  });
  try {
    await untilView(conn, (v) => (v as GodView).audience === 'god');
    const before = JSON.stringify(conn.view);
    const id = conn.command(type, payload, (conn.view as GodView).step);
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
    return conn.view as GodView;
  } finally {
    conn.close();
  }
}

/** God's page on the loaded game, and God ends it. */
export async function endedBy(srv: Srv, god: Page): Promise<GodView> {
  const view = await godSends(srv, god, 'endGame');
  await expect(god.locator('[data-screen="end"]')).toBeVisible();
  return view;
}

/** The laptop at 1280x720 (WebKit keeps the old `100dvh` after a live resize, hence the reload). */
export async function laptop(page: Page): Promise<Page> {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  await expect(page.locator('[data-view="game"]')).toBeVisible();
  return page;
}

/** The recap's page number and count on the laptop. */
export async function pageOf(page: Page): Promise<{ page: number; pages: number }> {
  const el = page.locator('[data-recap-page]');
  return { page: Number(await el.getAttribute('data-page')), pages: Number(await el.getAttribute('data-pages')) };
}

/** Waits for the laptop's recap to show page `n` (from 1). */
export async function onPage(page: Page, n: number): Promise<void> {
  await expect(page.locator('[data-recap-page]')).toHaveAttribute('data-page', String(n));
}

/** The laptop page's layout: the page's own scroll height, the lowest box, text under 20 px and the lines per column. */
export const recapLayout = (page: Page): Promise<{ scrollHeight: number; bottom: number; small: string[]; lines: number[]; spill: string[] }> =>
  page.evaluate(() => {
    const root = document.querySelector('[data-screen="recap"]') as HTMLElement;
    const all = [root, ...root.querySelectorAll('*')];
    const bottom = Math.max(...all.map((e) => e.getBoundingClientRect().bottom));
    const small: string[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = (n.textContent ?? '').trim();
      if (!text || !el) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none') continue;
      if (parseFloat(cs.fontSize) < 20) small.push(`${cs.fontSize} ${text.slice(0, 30)}`);
    }
    const lines = [...root.querySelectorAll('[data-recap-col]')].map((c) => c.querySelectorAll('[data-recap-item]').length);
    // No row may run past its column's frame, and no column may reach the footer.
    const spill: string[] = [];
    const footTop = root.querySelector('[data-recap-page]')?.getBoundingClientRect().top ?? Infinity;
    for (const c of root.querySelectorAll('[data-recap-col]')) {
      const cb = c.getBoundingClientRect().bottom;
      const lowest = Math.max(0, ...[...c.querySelectorAll('*')].map((e) => e.getBoundingClientRect().bottom));
      const round = c.getAttribute('data-recap-round');
      if (lowest > cb + 0.5) spill.push(`${round}: rows end at ${lowest}, the column at ${cb}`);
      if (cb > footTop + 0.5) spill.push(`${round}: the column ends at ${cb}, the footer starts at ${footTop}`);
    }
    return { scrollHeight: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight), bottom: Math.round(bottom * 10) / 10, small, lines, spill };
  });

/** Names in the rows of a round, row by row (player names sit in `data-latin="name"`). */
export const namesIn = (page: Page, selector: string): Promise<string[][]> =>
  page.locator(selector).evaluateAll((rows) => rows.map((r) => [...r.querySelectorAll('[data-latin="name"]')].map((n) => (n.textContent ?? '').trim())));

/** Visible text inside `selector`, without player names and the address (`data-latin`). */
export const visibleTextOf = (page: Page, selector: string): Promise<string> =>
  page.locator(selector).first().evaluate((root) => {
    const clone = root.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[data-latin]').forEach((e) => e.remove());
    return clone.textContent ?? '';
  });
