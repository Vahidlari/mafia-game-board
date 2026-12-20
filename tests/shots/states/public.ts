// The laptop screen (S10).
import type { Page } from '@playwright/test';
import type { Ctx, State } from '../ctx.ts';
import { withFont } from './font.ts';

async function scene(ctx: Ctx, name: string): Promise<Page> {
  const page = await ctx.open('public', 'tv');
  await page.waitForSelector(`[data-screen="${name}"]`);
  return page;
}

const tv = (state: string, setup: (ctx: Ctx) => Promise<Page>): State => ({ view: 'public', size: 'tv', state, setup });

export const publicStates: State[] = [
  tv('none', async (ctx) => {
    await ctx.noGame();
    return scene(ctx, 'waiting');
  }),
  tv('lobby', async (ctx) => {
    await ctx.startGame('lobbyOpen');
    return scene(ctx, 'lobby');
  }),
  tv('dealt', async (ctx) => {
    await ctx.startGame('dealt');
    return scene(ctx, 'board');
  }),
  tv('night', async (ctx) => {
    await ctx.startGame('night');
    return withFont(await scene(ctx, 'night'));
  }),
];
