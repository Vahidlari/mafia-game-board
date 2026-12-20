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

type NightGame = {
  game: { seats: string[]; players: { id: string; role?: string; alive: boolean }[]; night?: { cursor: number; steps: { kind: string; roleId?: string }[] } };
};

const nightGame = async (ctx: Ctx) => ((await ctx.godConn()).view as NightGame).game;

const holder = async (ctx: Ctx, role: string, k = 0) => (await nightGame(ctx)).players.filter((p) => p.role === role)[k].id;

/** Walks the night over the Node God with these inputs; stops on the step of `until`. */
async function walkTo(ctx: Ctx, until?: string, inputs: Record<string, { target: string | null; option?: string }> = {}): Promise<void> {
  for (;;) {
    const night = (await nightGame(ctx)).night;
    const step = night?.steps[night.cursor];
    const slot = step ? (step.kind === 'role' ? step.roleId : step.kind) : undefined;
    if (!night || !slot || slot === until) return;
    if (inputs[slot]) await ctx.god('setNightInput', { step: `${night.cursor}:${slot}`, choice: inputs[slot] });
    await ctx.god('advanceStep');
  }
}

/** The twelve-player night 1, on the step of `slot`. */
async function atStep(ctx: Ctx, slot: string): Promise<Page> {
  await ctx.startGame('nightTwelve');
  await walkTo(ctx, slot);
  return console_(ctx, 'night-step');
}

/** Night 1 with every kind of news, confirmed: the morning. */
async function morningOf(ctx: Ctx): Promise<void> {
  await ctx.startGame('nightTwelve');
  await walkTo(ctx, undefined, {
    mafia: { target: await holder(ctx, 'doctor') },
    psychiatrist: { target: await holder(ctx, 'simpleCitizen') },
    seller: { target: await holder(ctx, 'professional') },
    dieHard: { target: null, option: 'use' },
  });
  await ctx.god('confirmNight');
}

async function publish(ctx: Ctx, items: string[]): Promise<void> {
  for (const item of items) await ctx.god('publishMorningItem', { item });
}

export const nightStates: State[] = [
  god('night-step', async (ctx) => {
    const page = await atStep(ctx, 'mafia');
    await page.locator(`[data-tile="${await holder(ctx, 'dieHard')}"]`).click();
    await page.waitForSelector('[data-hint]');
    return page;
  }),
  god('night-fake', async (ctx) => {
    await ctx.startGame('nightTwelve');
    await walkTo(ctx, undefined, { mafia: { target: await holder(ctx, 'doctor') } });
    await ctx.god('confirmNight');
    await ctx.god('startDay', { startSeat: 1 });
    await ctx.god('callNight');
    await walkTo(ctx, 'doctor');
    const page = await console_(ctx, 'night-step');
    await page.waitForSelector('[data-pause-ms]');
    await page.waitForTimeout(2500);
    return page;
  }),
  god('night-detective', async (ctx) => {
    const page = await atStep(ctx, 'detective');
    await page.locator(`[data-tile="${await holder(ctx, 'simpleMafia')}"]`).click();
    await page.waitForSelector('[data-answer]');
    return page;
  }),
  god('night-card', async (ctx) => {
    await ctx.startGame('nightCard');
    return console_(ctx, 'night-step');
  }),
  god('night-option', async (ctx) => {
    const page = await atStep(ctx, 'dieHard');
    await page.locator('[data-option="use"]').click();
    await page.waitForSelector('[data-option="use"][aria-pressed="true"]');
    return page;
  }),
  god('night-overview', async (ctx) => {
    const page = await atStep(ctx, 'mafia');
    await page.locator('[data-action="overview"]').click();
    await page.waitForSelector('[data-sheet="overview"]');
    return page;
  }),
  god('night-resolution', async (ctx) => {
    await ctx.startGame('nightTwelve');
    await walkTo(ctx, undefined, {
      mafia: { target: await holder(ctx, 'dieHard') },
      psychiatrist: { target: await holder(ctx, 'simpleCitizen') },
      seller: { target: await holder(ctx, 'professional') },
      detective: { target: await holder(ctx, 'joker') },
      dieHard: { target: null, option: 'use' },
    });
    return console_(ctx, 'resolution');
  }),
  god('morning', async (ctx) => {
    await morningOf(ctx);
    await publish(ctx, ['end']);
    return console_(ctx, 'morning');
  }),
  god('morning-win', async (ctx) => {
    await ctx.startGame('nightTwelve');
    await walkTo(ctx);
    await ctx.god('confirmNight');
    await ctx.god('startDay', { startSeat: 1 });
    // All but the Godfather leave the table by day; the Professional shoots him at night: the citizens' win hint.
    for (const p of (await nightGame(ctx)).players) {
      if (['drLecter', 'joker', 'simpleMafia'].includes(p.role ?? '')) await ctx.god('eliminate', { playerId: p.id, cause: 'other' });
    }
    await ctx.god('callNight');
    await walkTo(ctx, undefined, { professional: { target: await holder(ctx, 'godfather') } });
    await ctx.god('confirmNight');
    const page = await console_(ctx, 'morning');
    await page.waitForSelector('[data-win]');
    return page;
  }),
  god('insomnia', async (ctx) => {
    await ctx.startGame('dayInsomnia');
    await ctx.god('callNight');
    return console_(ctx, 'morning');
  }),
  god('log', async (ctx) => {
    await morningOf(ctx);
    await publish(ctx, ['end']);
    const page = await console_(ctx, 'morning');
    await page.locator('.menu-btn').click();
    await page.locator('[data-action="log"]').click();
    await page.waitForSelector('[data-sheet="log"]');
    return page;
  }),
];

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
