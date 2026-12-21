// The laptop screen (S10).
import type { Page } from '@playwright/test';
import type { Ctx, State } from '../ctx.ts';
import { dayPublicStates } from './day.ts';
import { withFont } from './font.ts';

async function scene(ctx: Ctx, name: string): Promise<Page> {
  const page = await ctx.open('public', 'tv');
  await page.waitForSelector(`[data-screen="${name}"]`);
  return page;
}

/** The night fixture confirmed with a shot and an inquiry, or with nobody hurt, and these items published. */
async function morning(ctx: Ctx, target: boolean, items: string[]): Promise<Page> {
  await ctx.startGame('nightTwelve');
  type Game = { players: { id: string; role?: string }[]; night?: { cursor: number; steps: { kind: string; roleId?: string }[] } };
  const game = async () => ((await ctx.godConn()).view as { game: Game }).game;
  for (;;) {
    const { night, players } = await game();
    const step = night?.steps[night.cursor];
    if (!night || !step) break;
    const slot = step.kind === 'role' ? step.roleId : step.kind;
    const choice =
      slot === 'mafia' && target
        ? { target: players.find((p) => p.role === 'doctor')?.id }
        : slot === 'dieHard' && target
          ? { target: null, option: 'use' }
          : null;
    if (choice) await ctx.god('setNightInput', { step: `${night.cursor}:${slot}`, choice });
    await ctx.god('advanceStep');
  }
  await ctx.god('confirmNight');
  for (const item of items) await ctx.god('publishMorningItem', { item });
  const page = await scene(ctx, 'morning');
  // The dawn takes 3 s.
  await page.waitForTimeout(3200);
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
  tv('lobby-avatars', async (ctx) => {
    await ctx.startGame('lobbyAvatars');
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
  tv('dawn', (ctx) => morning(ctx, true, [])),
  tv('morning-dead', (ctx) => morning(ctx, true, ['end', 'dead'])),
  tv('morning-none', (ctx) => morning(ctx, false, ['end', 'dead'])),
  tv('morning-inquiry', (ctx) => morning(ctx, true, ['end', 'dead', 'inquiry'])),
  ...dayPublicStates,
];
