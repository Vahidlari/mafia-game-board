// S18: the motion scenes again with reduced motion, as `<name>-rm` (B), `<name>-rm-a` and `<name>-rm-c`. The page opens
// first, God's command follows, and the shot is taken 4.2 s later, when every scene is over. Their texts match the
// full-motion twin's, and they are measured for layout and contrast like theme C's shots. The `end` scene is the one
// exception to "page first": the end fixture is ended by the context itself, so its page opens on the finished scene.
import type { Page } from '@playwright/test';
import { type Ctx, type State, type ThemeOf } from '../ctx.ts';
import { drawn, lottery, plain, vote } from './day.ts';
import { withFont } from './font.ts';

const SCENE_MS = 4200;
const FONTS: Record<ThemeOf, string[]> = { a: ['20px Lalezar'], b: [], c: ['700 20px "Markazi Text"'] };

const tv = (ctx: Ctx): Promise<Page> => ctx.open('public', 'tv', { reducedMotion: true });
const phoneOf = (ctx: Ctx, id: string): Promise<Page> => ctx.open('player', 'phone', { player: ctx.playerToken(id), reducedMotion: true });

type Game = { players: { id: string; role?: string }[]; night?: { cursor: number; steps: { kind: string; roleId?: string }[] } };
const game = async (ctx: Ctx): Promise<Game> => ((await ctx.godConn()).view as { game: Game }).game;

/** Walks nightTwelve's night as the dawn twin does: a shot at the doctor and the Die-hard's armour used. */
async function walkNight(ctx: Ctx): Promise<void> {
  for (;;) {
    const { night, players } = await game(ctx);
    const step = night?.steps[night.cursor];
    if (!night || !step) break;
    const slot = step.kind === 'role' ? step.roleId : step.kind;
    const choice = slot === 'mafia' ? { target: players.find((p) => p.role === 'doctor')?.id } : slot === 'dieHard' ? { target: null, option: 'use' } : null;
    if (choice) await ctx.god('setNightInput', { step: `${night.cursor}:${slot}`, choice });
    await ctx.god('advanceStep');
  }
}

/** One state of one theme: `theme` sets the game's theme and the shot's suffix. */
function inTheme(theme: ThemeOf, s: State): State {
  const suffix = theme === 'b' ? '' : `-${theme}`;
  return {
    ...s,
    state: `${s.state}${suffix}`,
    fonts: FONTS[theme],
    async setup(ctx) {
      ctx.theme = theme;
      return s.setup(ctx);
    },
  };
}

const tvState = (name: string, setup: (ctx: Ctx) => Promise<Page>): State => ({ view: 'public', size: 'tv', state: `${name}-rm`, setup });
const phoneState = (name: string, setup: (ctx: Ctx) => Promise<Page>): State => ({ view: 'player', size: 'phone', state: `${name}-rm`, setup });

const base: State[] = [
  tvState('night', async (ctx) => {
    await ctx.startGame('dayTimer');
    const page = await tv(ctx);
    await page.waitForSelector('[data-screen="board"]');
    await ctx.god('callNight');
    await page.waitForSelector('[data-screen="night"]');
    await page.waitForTimeout(SCENE_MS);
    return withFont(page);
  }),
  tvState('dawn', async (ctx) => {
    await ctx.startGame('nightTwelve');
    const page = await tv(ctx);
    await page.waitForSelector('[data-screen="night"]');
    await walkNight(ctx);
    await ctx.god('confirmNight');
    await page.waitForSelector('[data-screen="morning"]');
    await page.waitForTimeout(SCENE_MS);
    return page;
  }),
  tvState('morning-dead', async (ctx) => {
    await ctx.startGame('nightTwelve');
    const page = await tv(ctx);
    await page.waitForSelector('[data-screen="night"]');
    await walkNight(ctx);
    await ctx.god('confirmNight');
    await page.waitForSelector('[data-screen="morning"]');
    for (const item of ['end', 'dead']) await ctx.god('publishMorningItem', { item });
    await page.waitForSelector('[data-item="dead"]');
    await page.waitForTimeout(SCENE_MS);
    return page;
  }),
  tvState('day-outcome', async (ctx) => {
    await ctx.startGame('dayTimer');
    const ids = [await plain(ctx, 0)];
    await vote(ctx, 'accusation', ids);
    await ctx.god('postTally');
    const page = await tv(ctx);
    await page.waitForSelector('[data-screen="board"]');
    await ctx.god('applyVote');
    await page.waitForSelector('[data-outcome]');
    await page.waitForTimeout(SCENE_MS);
    return page;
  }),
  tvState('day-eliminated', async (ctx) => {
    await ctx.startGame('dayTimer');
    const ids = [await plain(ctx, 0)];
    await vote(ctx, 'accusation', ids);
    await ctx.god('applyVote');
    await vote(ctx, 'elimination', ids);
    const page = await tv(ctx);
    await page.waitForSelector('[data-screen="board"]');
    await ctx.god('applyVote');
    await page.waitForSelector('[data-outcome][data-kind="eliminated"]');
    await page.waitForTimeout(SCENE_MS);
    return page;
  }),
  tvState('lottery-flipped', async (ctx) => {
    const ids = await lottery(ctx);
    const page = await tv(ctx);
    await page.waitForSelector('[data-lottery]');
    await ctx.god('pickLottery', { playerId: ids[0], card: 1 });
    await page.waitForSelector('[data-lottery] [data-card="1"]:is([data-red],[data-safe])');
    await page.waitForTimeout(SCENE_MS);
    return page;
  }),
  tvState('card', async (ctx) => {
    await drawn(ctx);
    const target = await plain(ctx, 0);
    await ctx.god('setCardChoice', { choice: { target, role: 'doctor' } });
    const page = await tv(ctx);
    await page.waitForSelector('[data-screen="board"]');
    await ctx.god('publishCard');
    await page.waitForSelector('[data-published-card]');
    await page.waitForTimeout(SCENE_MS);
    return page;
  }),
  tvState('end', async (ctx) => {
    await ctx.startGame('end');
    const page = await tv(ctx);
    await page.waitForSelector('[data-screen="end"]');
    await page.waitForTimeout(SCENE_MS);
    return page;
  }),
  phoneState('card', async (ctx) => {
    await ctx.startGame('dayTimer');
    const out = await plain(ctx, 0);
    await vote(ctx, 'accusation', [out]);
    await ctx.god('applyVote');
    await vote(ctx, 'elimination', [out]);
    await ctx.god('applyVote');
    const page = await phoneOf(ctx, out);
    await page.waitForSelector('[data-screen="home"]');
    await ctx.god('drawCard', { playerId: out });
    await page.waitForSelector('[data-last-move]');
    await page.locator('body').click({ position: { x: 4, y: 4 } });
    await page.waitForTimeout(SCENE_MS);
    return page;
  }),
  phoneState('card-shown', async (ctx) => {
    await ctx.startGame('dealt');
    const conn = await ctx.godConn();
    await ctx.until(conn, (v) => !!(v as { game?: unknown }).game);
    const doctor = ((conn.view as { game: Game }).game.players.find((p) => p.role === 'doctor') as { id: string }).id;
    const page = await phoneOf(ctx, doctor);
    await page.waitForSelector('[data-screen="home"]');
    await page.locator('body').click({ position: { x: 4, y: 4 } });
    await page.locator('[data-role-card]').hover();
    await page.mouse.down();
    await page.waitForSelector('[data-role-face]');
    // The face stays 4 s at most: the fade is over after 300 ms.
    await page.waitForTimeout(400);
    return page;
  }),
];

/** Every S18 state in B, then in A and C. */
export const motionStates: State[] = [...base, ...base.map((s) => inTheme('a', s)), ...base.map((s) => inTheme('c', s))];

/** True for the S18 motion shots (the runner measures them in `motion-s18.json`). */
export const isMotionState = (s: State): boolean => !!s.state && /-rm(-[ac])?$/.test(s.state);
