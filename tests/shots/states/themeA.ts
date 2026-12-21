// Theme A (S15): every phone and laptop state of B again, in a theme-A game, as `<name>-a`. The scenes are the same
// fixtures and real commands; only the game's theme differs. Lalezar must load, as the digits and titles use it.
import type { State } from '../ctx.ts';
import { playerStates } from './player.ts';
import { publicStates } from './public.ts';

const inA = (s: State): State => ({
  ...s,
  state: `${s.state}-a`,
  fonts: ['20px Lalezar'],
  async setup(ctx) {
    ctx.theme = 'a';
    return s.setup(ctx);
  },
});

/** The laptop in the last ten seconds of a turn (the ring is blood red). */
const last10: State = {
  view: 'public',
  size: 'tv',
  state: 'last10-a',
  fonts: ['20px Lalezar'],
  async setup(ctx) {
    ctx.theme = 'a';
    await ctx.startGame('dayTimer');
    await ctx.god('resumeTimer');
    const page = await ctx.open('public', 'tv');
    await page.waitForSelector('[data-screen="board"] [data-ring][data-last10]');
    return page;
  },
};

export const themeAStates: State[] = [...[...playerStates, ...publicStates].map(inA), last10];
