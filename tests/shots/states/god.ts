// The God console (S9): every screen a reviewer needs, on the phone.
import type { Page } from '@playwright/test';
import type { Ctx, State } from '../ctx.ts';

async function console_(ctx: Ctx, screen: string): Promise<Page> {
  const page = await ctx.open('god', 'phone', { god: true });
  await page.waitForSelector(`[data-screen="${screen}"]`);
  return page;
}

const tab = (page: Page, id: string) => page.locator(`[data-tab="${id}"]`).click();

const god = (state: string, setup: (ctx: Ctx) => Promise<Page>): State => ({ view: 'god', size: 'phone', state, setup });

/** A new game with `n` phoneless players. */
async function lobbyOf(ctx: Ctx, n: number): Promise<void> {
  await ctx.noGame();
  await ctx.god('createGame', { theme: 'b' });
  const names = ['سارا', 'علی', 'مریم', 'رضا', 'نگار', 'امید', 'لیلا', 'حسین', 'پریسا', 'بهرام', 'شیما', 'کاوه'];
  for (const name of names.slice(0, n)) await ctx.god('addPlayer', { newProfile: { name, avatar: null } });
}

async function introEnd(ctx: Ctx): Promise<Page> {
  await ctx.startGame('introManual');
  const page = await console_(ctx, 'intro');
  const next = page.locator('[data-action="next"]');
  while (await next.count()) {
    const step = await page.locator('[data-intro-step]').getAttribute('data-intro-step');
    await next.click();
    await page.waitForFunction((s) => document.querySelector('[data-intro-step]')?.getAttribute('data-intro-step') !== s, step);
  }
  await page.waitForSelector('[data-start-seat]');
  return page;
}

export const godStates: State[] = [
  god('create', async (ctx) => {
    await ctx.noGame();
    return console_(ctx, 'create');
  }),
  god('lobby', async (ctx) => {
    await ctx.startGame('lobbyOpen');
    await ctx.claim('p1');
    await ctx.claim('p2');
    const page = await console_(ctx, 'lobby');
    await page.waitForSelector('[data-phone="yes"]');
    return page;
  }),
  god('add', async (ctx) => {
    await lobbyOf(ctx, 6);
    // A saved profile that is free to add again.
    const conn = await ctx.godConn();
    const players = (conn.view as { game: { players: { id: string }[] } }).game.players;
    await ctx.god('removePlayer', { playerId: players[5].id });
    const page = await console_(ctx, 'lobby');
    await page.locator('.add-player').click();
    await page.waitForSelector('[data-sheet="add"]');
    return page;
  }),
  god('setup-refused', async (ctx) => {
    await lobbyOf(ctx, 8);
    const page = await console_(ctx, 'lobby');
    await tab(page, 'setup');
    await page.waitForSelector('[data-chip="refusal"]');
    return page;
  }),
  god('setup-warning', async (ctx) => {
    await ctx.startGame('lobbyOpen');
    await ctx.god('changeSettings', { patch: { roleList: ['godfather', 'drLecter', 'doctor', 'detective', 'professional', 'mayor'] } });
    const page = await console_(ctx, 'lobby');
    await tab(page, 'setup');
    await page.waitForSelector('[data-chip="warning"]');
    return page;
  }),
  god('seats', async (ctx) => {
    await ctx.startGame('lobbyOpen');
    const page = await console_(ctx, 'lobby');
    await tab(page, 'seats');
    await page.waitForSelector('[data-seat="7"]');
    return page;
  }),
  god('dealt', async (ctx) => {
    await ctx.startGame('dealt');
    return console_(ctx, 'dealt');
  }),
  god('claim', async (ctx) => {
    await ctx.startGame('dealt');
    const page = await console_(ctx, 'dealt');
    await ctx.claim('p3');
    await page.waitForSelector('[data-claim-hint]');
    return page;
  }),
  god('show-role', async (ctx) => {
    await ctx.startGame('dealt');
    const page = await console_(ctx, 'dealt');
    await page.locator('.menu-btn').click();
    await page.locator('[data-action="show-role"]').click();
    await page.locator('[data-pick="p4"]').click();
    await page.locator('.show-card').hover();
    await page.mouse.down();
    await page.waitForSelector('.show-card[data-held]');
    return page;
  }),
  god('intro-auto', async (ctx) => {
    await ctx.startGame('dealt');
    await ctx.god('startNight');
    return console_(ctx, 'intro');
  }),
  god('intro-manual', async (ctx) => {
    await ctx.startGame('introManual');
    return console_(ctx, 'intro');
  }),
  god('intro-end', introEnd),
  god('menu', async (ctx) => {
    await ctx.startGame('dealt');
    const page = await console_(ctx, 'dealt');
    await page.locator('.menu-btn').click();
    await page.waitForSelector('[data-sheet="menu"]');
    return page;
  }),
  god('toast', async (ctx) => {
    await ctx.startGame('lobbyOpen');
    const page = await console_(ctx, 'lobby');
    await tab(page, 'seats');
    await page.locator('[data-unseated]').first().click();
    await page.waitForSelector('.undo-toast');
    return page;
  }),
];
