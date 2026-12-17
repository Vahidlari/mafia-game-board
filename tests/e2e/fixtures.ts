// Shared e2e fixture: a real server in this process on a free port (fresh DATA_DIR, no keep-awake),
// and helpers that open pages in separate browser contexts, one per device.
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test as base, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { startServer, type RunningServer } from '../../src/server/app.ts';

export type Srv = {
  port: number;
  url: string;
  lines: string[];
  /** The newest 6-digit God code printed in the terminal. */
  code(): string;
  server: RunningServer;
};

type Fixtures = {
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

export const test = base.extend<Fixtures>({
  srv: async ({ baseURL }, use) => {
    void baseURL;
    const tmp = await realpath(os.tmpdir());
    const dataDir = await mkdtemp(path.join(tmp, 'mafia-e2e-'));
    const lines: string[] = [];
    const server = await startServer({
      port: 0,
      host: '127.0.0.1',
      dataDir,
      distDir: 'dist',
      now: Date.now,
      keepAwake: false,
      room: 'netcheck',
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
