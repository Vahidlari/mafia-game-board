// The states `npm run shots` photographs: the network check on every view, plus the states a reviewer
// needs to see (waiting, last 10 s, ended, offline, pairing, refusal, other themes).
import type { Page } from '@playwright/test';
import type { Ctx, Size, State, View } from '../ctx.ts';

/** Timer paused with `leftSec` seconds left (real start and pause commands, the clock moved in between). */
async function pausedAt(ctx: Ctx, leftSec: number): Promise<void> {
  await ctx.godCommand('start');
  ctx.clock.advance(60_000 - leftSec * 1000);
  await ctx.godCommand('pause');
}

async function tap(page: Page): Promise<void> {
  await page.locator('body').click({ position: { x: 4, y: 4 } });
}

async function ready(page: Page, withTimer = true): Promise<void> {
  await page.waitForSelector('[data-view="netcheck"]');
  await page.waitForSelector(withTimer ? '[data-remaining-ms]' : '.timer__text');
}

/** A scene with one device of each kind; returns the page of `view`. */
async function scene(ctx: Ctx, view: View, size: Size, opts: { tap?: boolean; timer?: boolean } = {}): Promise<Page> {
  if (opts.timer !== false) await pausedAt(ctx, 42);
  ctx.releaseGod();
  await ctx.others(view);
  const page = await ctx.open(view, size, { god: view === 'god' });
  await ready(page, opts.timer !== false);
  if (opts.tap !== false && view !== 'public') await tap(page);
  return page;
}

const base = (view: View, size: Size): State => ({ view, size, setup: (ctx) => scene(ctx, view, size) });

const wrongCode = (ctx: Ctx) => (ctx.code() === '000000' ? '111111' : '000000');

async function godUnpaired(ctx: Ctx): Promise<Page> {
  const page = await ctx.open('god', 'phone');
  await page.waitForSelector('[data-view="unpaired"]');
  return page;
}

export const netcheckStates: State[] = [
  base('player', 'phone'),
  base('player', 'tv'),
  base('god', 'phone'),
  base('god', 'tv'),
  base('public', 'phone'),
  base('public', 'tv'),

  { view: 'player', size: 'phone', state: 'tap', setup: (ctx) => scene(ctx, 'player', 'phone', { tap: false }) },
  { view: 'player', size: 'phone', state: 'waiting', setup: (ctx) => scene(ctx, 'player', 'phone', { timer: false }) },
  {
    view: 'player',
    size: 'phone',
    state: 'last10',
    async setup(ctx) {
      await pausedAt(ctx, 7);
      ctx.releaseGod();
      await ctx.others('player');
      const page = await ctx.open('player', 'phone');
      await ready(page);
      await page.waitForSelector('[data-last10]');
      await tap(page);
      return page;
    },
  },
  {
    view: 'player',
    size: 'phone',
    state: 'ended',
    async setup(ctx) {
      await ctx.godCommand('start');
      await ctx.restart(61_000);
      await ctx.others('player');
      const page = await ctx.open('player', 'phone');
      await page.waitForSelector('[data-ended]');
      await tap(page);
      return page;
    },
  },
  {
    view: 'player',
    size: 'phone',
    state: 'offline',
    async setup(ctx) {
      await pausedAt(ctx, 42);
      let refuse = false;
      const sockets: { close(): void }[] = [];
      const page = await ctx.open('player', 'phone', {
        init: async (p) => {
          await p.routeWebSocket('**/ws', (ws) => {
            if (refuse) {
              void ws.close();
              return;
            }
            sockets.push(ws);
            ws.connectToServer();
          });
        },
      });
      await ready(page);
      await tap(page);
      refuse = true;
      sockets[0].close();
      await page.waitForSelector('.offline-banner');
      return page;
    },
  },

  { view: 'god', size: 'phone', state: 'unpaired', setup: godUnpaired },
  {
    view: 'god',
    size: 'phone',
    state: 'badcode',
    async setup(ctx) {
      const page = await godUnpaired(ctx);
      await page.locator('input#pair-code').fill(wrongCode(ctx));
      await page.locator('button[type=submit]').click();
      await page.waitForSelector('[data-status-kind="badCode"]');
      return page;
    },
  },
  {
    view: 'god',
    size: 'phone',
    state: 'pending',
    async setup(ctx) {
      const page = await godUnpaired(ctx);
      await page.locator('.pair-ask button').click();
      await page.waitForSelector('[data-status-kind="pending"]');
      return page;
    },
  },
  {
    view: 'god',
    size: 'phone',
    state: 'rejected',
    async setup(ctx) {
      const god = await ctx.godConn();
      const page = await godUnpaired(ctx);
      await page.locator('.pair-ask button').click();
      await page.waitForSelector('[data-status-kind="pending"]');
      await ctx.until(god, (v) => ((v as { pairRequests?: unknown[] }).pairRequests?.length ?? 0) > 0);
      const request = (god.view as { pairRequests: { requestId: string }[] }).pairRequests[0];
      god.decidePair(request.requestId, false);
      await page.waitForSelector('[data-status-kind="rejected"]');
      return page;
    },
  },
  {
    view: 'god',
    size: 'phone',
    state: 'locked',
    async setup(ctx) {
      const wrong = wrongCode(ctx);
      for (let i = 0; i < 10; i++) {
        const { conn } = ctx.connectNode('god');
        await ctx.until(conn, (v) => (v as { kind?: string }).kind === 'unpaired');
        conn.pair(wrong);
        await ctx.until(conn, (v) => ['badCode', 'locked'].includes((v as { status?: string }).status ?? ''));
        conn.close();
      }
      const page = await ctx.open('god', 'phone');
      await page.waitForSelector('[data-status-kind="locked"]');
      return page;
    },
  },
  {
    view: 'god',
    size: 'phone',
    state: 'request',
    async setup(ctx) {
      await pausedAt(ctx, 42);
      ctx.releaseGod();
      const page = await ctx.open('god', 'phone', { god: true });
      await ready(page);
      await tap(page);
      const asker = ctx.connectNode('god');
      await ctx.until(asker.conn, (v) => (v as { kind?: string }).kind === 'unpaired');
      asker.conn.requestPair();
      await page.waitForSelector('.request');
      return page;
    },
  },
  {
    view: 'god',
    size: 'phone',
    state: 'refused',
    async setup(ctx) {
      await pausedAt(ctx, 42);
      ctx.releaseGod();
      const page = await ctx.open('god', 'phone', {
        god: true,
        init: async (p) => {
          await p.routeWebSocket('**/ws', (ws) => {
            const server = ws.connectToServer();
            ws.onMessage((message) => {
              const text = String(message);
              const frame = JSON.parse(text) as { frame: string; id?: string };
              if (frame.frame === 'command') {
                ws.send(JSON.stringify({ frame: 'ack', id: frame.id, ok: false, refused: { key: 'timerPaused' } }));
              } else {
                server.send(text);
              }
            });
          });
        },
      });
      await ready(page);
      await tap(page);
      await page.locator('.btn--primary').click();
      await page.waitForSelector('.toast');
      return page;
    },
  },
  { view: 'god', size: 'phone', state: 'theme-a', fonts: ['20px Lalezar'], setup: (ctx) => themed(ctx, 'a') },
  { view: 'god', size: 'phone', state: 'theme-c', fonts: ['700 20px "Markazi Text"'], setup: (ctx) => themed(ctx, 'c') },

  {
    view: 'public',
    size: 'tv',
    state: 'waiting',
    setup: (ctx) => scene(ctx, 'public', 'tv', { timer: false }),
  },
  {
    view: 'public',
    size: 'tv',
    state: 'last10',
    async setup(ctx) {
      await pausedAt(ctx, 7);
      ctx.releaseGod();
      await ctx.others('public');
      const page = await ctx.open('public', 'tv');
      await ready(page);
      await page.waitForSelector('[data-last10]');
      return page;
    },
  },
];

async function themed(ctx: Ctx, theme: 'a' | 'c'): Promise<Page> {
  const page = await scene(ctx, 'god', 'phone');
  await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
  return page;
}
