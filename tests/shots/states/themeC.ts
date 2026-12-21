// Theme C (S16): every phone and laptop state of B again, in a theme-C game, as `<name>-c`. The scenes are the same
// fixtures and real commands; only the game's theme differs. Markazi Text must load: titles, names and digits use it.
// Three states are C's own: the last ten seconds, and the 12-player day (a challenge before the first speaker with
// 11 in the queue and one out, and a running long turn), the tightest laptop layouts.
import { morningItems, speakingOrder, type Game } from '../../../src/engine/index.ts';
import { NAMES } from '../../fixtures/engine.ts';
import type { Ctx, State } from '../ctx.ts';
import { playerStates } from './player.ts';
import { publicStates } from './public.ts';

const FONTS = ['700 20px "Markazi Text"'];

const inC = (s: State): State => ({
  ...s,
  state: `${s.state}-c`,
  fonts: FONTS,
  async setup(ctx) {
    ctx.theme = 'c';
    return s.setup(ctx);
  },
});

/** The laptop in the last ten seconds of a turn (the fuse is stamp red). */
const last10: State = {
  view: 'public',
  size: 'tv',
  state: 'last10-c',
  fonts: FONTS,
  async setup(ctx) {
    ctx.theme = 'c';
    await ctx.startGame('dayTimer');
    await ctx.god('resumeTimer');
    const page = await ctx.open('public', 'tv');
    await page.waitForSelector('[data-screen="board"] [data-ring][data-last10]');
    return page;
  },
};

const gameOf = async (ctx: Ctx): Promise<Game> => ((await ctx.godConn()).view as { game: Game }).game;

/** nightTwelve walked through its night and into day 1, with the last player in the speaking order put out. */
async function twelveDay(ctx: Ctx): Promise<string[]> {
  ctx.theme = 'c';
  await ctx.startGame('nightTwelve');
  for (;;) {
    const { night } = await gameOf(ctx);
    if (!night || night.cursor >= night.steps.length) break;
    await ctx.god('advanceStep');
  }
  await ctx.god('confirmNight');
  const g = await gameOf(ctx);
  for (const entry of morningItems(g)) await ctx.god('publishMorningItem', { item: entry.item });
  await ctx.god('startDay', { startSeat: 1 });
  const order = speakingOrder(await gameOf(ctx));
  await ctx.god('eliminate', { playerId: order[order.length - 1], cause: 'other' });
  return order;
}

/** A 20-player game built by commands, walked into day 1, with the last two in the speaking order put out. */
async function twentyDay(ctx: Ctx): Promise<string[]> {
  ctx.theme = 'c';
  await ctx.noGame();
  await ctx.god('createGame', {});
  for (let i = 0; i < 20; i++) await ctx.god('addPlayer', { newProfile: { name: NAMES[i], avatar: null } });
  const ids = (await gameOf(ctx)).players.map((p) => p.id);
  await ctx.god('changeSettings', { patch: { roleList: ['godfather', 'doctor', 'detective'], cards: [] } });
  await ctx.god('setSeats', { order: ids });
  await ctx.god('confirmSetup');
  await ctx.god('deal');
  await ctx.god('startNight');
  for (;;) {
    const { night } = await gameOf(ctx);
    if (!night || night.cursor >= night.steps.length) break;
    await ctx.god('advanceStep');
  }
  await ctx.god('startDay', { startSeat: 1 });
  const order = speakingOrder(await gameOf(ctx));
  for (const id of order.slice(-2)) await ctx.god('eliminate', { playerId: id, cause: 'other' });
  return order;
}

const twelve = (state: string, setup: (ctx: Ctx, order: string[]) => Promise<string>): State => ({
  view: 'public',
  size: 'tv',
  state,
  fonts: FONTS,
  async setup(ctx) {
    const order = await twelveDay(ctx);
    const wait = await setup(ctx, order);
    const page = await ctx.open('public', 'tv');
    await page.waitForSelector(wait);
    return page;
  },
});

const twelveStates: State[] = [
  twelve('day-twelve-c', async (ctx, order) => {
    await ctx.god('startChallenge', { playerId: order[1] });
    return '[data-challenge-panel]';
  }),
  twelve('day-twelve-speaking-c', async (ctx, order) => {
    await ctx.god('startSpeaker', { playerId: order[0] });
    return '[data-screen="board"] [data-ring][data-remaining-ms]:not([data-paused])';
  }),
];

/** The two-row roster of 13 to 20 players, with a challenge before the first speaker (the queue at its cap). */
const twenty: State = {
  view: 'public',
  size: 'tv',
  state: 'day-twenty-c',
  fonts: FONTS,
  async setup(ctx) {
    const order = await twentyDay(ctx);
    await ctx.god('startChallenge', { playerId: order[1] });
    const page = await ctx.open('public', 'tv');
    await page.waitForSelector('[data-challenge-panel]');
    return page;
  },
};

export const themeCStates: State[] = [...[...playerStates, ...publicStates].map(inC), last10, ...twelveStates, twenty];
