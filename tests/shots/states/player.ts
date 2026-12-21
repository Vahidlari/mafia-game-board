// The phone (S10): from the empty join screen to the dark night.
import type { Page } from '@playwright/test';
import type { Ctx, State } from '../ctx.ts';
import { dayPlayerStates } from './day.ts';
import { withFont } from './font.ts';

async function screen(page: Page, name: string): Promise<Page> {
  await page.waitForSelector(`[data-screen="${name}"]`);
  return page;
}

/** A tap starts the keep-awake clip, which also removes its hint, as on a phone in use. */
async function tap(page: Page): Promise<Page> {
  await page.locator('body').click({ position: { x: 4, y: 4 } });
  return page;
}

const phoneOf = (ctx: Ctx, playerId: string) => ctx.open('player', 'phone', { player: ctx.playerToken(playerId) });

/** The first player of the fixture who holds this role. */
async function holder(ctx: Ctx, role: string): Promise<string> {
  const conn = await ctx.godConn();
  await ctx.until(conn, (v) => !!(v as { game?: unknown }).game);
  const players = (conn.view as { game: { players: { id: string; role?: string }[] } }).game.players;
  const found = players.find((p) => p.role === role);
  if (!found) throw new Error(`no ${role} in the fixture`);
  return found.id;
}

async function home(ctx: Ctx): Promise<Page> {
  await ctx.startGame('dealt');
  // A doctor: his card text names no other role.
  return tap(await screen(await phoneOf(ctx, await holder(ctx, 'doctor')), 'home'));
}

async function join(ctx: Ctx): Promise<Page> {
  await ctx.noGame();
  await ctx.god('createGame', { theme: 'b' });
  for (const name of ['سارا', 'علی', 'مریم', 'رضا', 'نگار']) await ctx.god('addPlayer', { newProfile: { name, avatar: null } });
  const conn = await ctx.godConn();
  const players = (conn.view as { game: { players: { id: string }[] } }).game.players;
  // Two have a phone; the rest are free to tap.
  await ctx.claim(players[0].id);
  await ctx.claim(players[1].id);
  return screen(await ctx.open('player', 'phone'), 'join');
}

const player = (state: string, setup: (ctx: Ctx) => Promise<Page>): State => ({ view: 'player', size: 'phone', state, setup });

export const playerStates: State[] = [
  player('wait', async (ctx) => {
    await ctx.noGame();
    return screen(await ctx.open('player', 'phone'), 'join');
  }),
  player('join', join),
  player('join-new', async (ctx) => {
    const page = await join(ctx);
    await page.locator('[data-action="new-player"]').click();
    await page.locator('input#new-player-name').fill('مهتاب');
    return page;
  }),
  player('lobby', async (ctx) => {
    await ctx.startGame('lobbyOpen');
    return tap(await screen(await phoneOf(ctx, 'p3'), 'lobby'));
  }),
  player('lobby-avatars', async (ctx) => {
    await ctx.startGame('lobbyAvatars');
    return tap(await screen(await phoneOf(ctx, 'p3'), 'lobby'));
  }),
  player('reference-roles', async (ctx) => {
    const page = await home(ctx);
    await page.locator('[data-action="reference"]').click();
    await screen(page, 'reference');
    // The roles section from its heading, so the first rows show whole.
    await page.locator('.b-roles').evaluate((el) => el.previousElementSibling?.scrollIntoView({ block: 'start' }));
    return page;
  }),
  // S10's role card; S14's last-move card is `card`, so the two no longer overwrite each other (S15 decision 5).
  player('role-card', home),
  player('card-shown', async (ctx) => {
    const page = await home(ctx);
    await page.locator('[data-role-card]').hover();
    await page.mouse.down();
    await page.waitForSelector('[data-role-face]');
    return page;
  }),
  player('paper', async (ctx) => {
    await ctx.startGame('dealtManual');
    return tap(await screen(await phoneOf(ctx, 'p3'), 'home'));
  }),
  player('reference', async (ctx) => {
    const page = await home(ctx);
    await page.locator('[data-action="reference"]').click();
    return screen(page, 'reference');
  }),
  player('roster', async (ctx) => {
    await ctx.startGame('day');
    const page = await tap(await screen(await phoneOf(ctx, 'p3'), 'home'));
    await page.locator('.b-roster, .a-roster, .c-roster').evaluate((e) => e.scrollIntoView());
    return page;
  }),
  player('night', async (ctx) => {
    await ctx.startGame('night');
    return withFont(await screen(await phoneOf(ctx, 'p3'), 'night'));
  }),
  player('morning', async (ctx) => {
    await ctx.startGame('morning');
    const page = await tap(await screen(await phoneOf(ctx, 'p3'), 'home'));
    await page.locator('.b-roster, .a-roster, .c-roster').evaluate((e) => e.scrollIntoView());
    return page;
  }),
  ...dayPlayerStates,
];
