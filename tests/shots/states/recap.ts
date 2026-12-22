// S17: the recap and the session history, in theme B and again as `-a` and `-c`. Phone: the end screen's recap page.
// Laptop: the first page, the last page (the winners) and a page of the 20-player game. God: the recap on the end
// screen, the history on the create screen (three seeded finished games, the first opened), and the add-player sheet
// with each profile's finished games.
import type { Page } from '@playwright/test';
import type { Ctx, State, ThemeOf } from '../ctx.ts';

const phoneRecap = async (ctx: Ctx): Promise<Page> => {
  await ctx.startGame('endRecap');
  const page = await ctx.open('player', 'phone', { player: ctx.playerToken('p5') });
  await page.locator('[data-action="recap"]').click();
  await page.waitForSelector('[data-screen="recap"]');
  return page;
};

/** The laptop's recap on page `n` (from 1; 0 is the last page). */
const tvRecap = async (ctx: Ctx, fixture: 'endRecap' | 'endLong', n: number): Promise<Page> => {
  await ctx.startGame(fixture);
  const page = await ctx.open('public', 'tv');
  await page.waitForSelector('[data-screen="end"] [data-recap-hint]');
  await page.keyboard.press('Space');
  const foot = page.locator('[data-recap-page]');
  await foot.waitFor();
  const pages = Number(await foot.getAttribute('data-pages'));
  const target = n === 0 ? pages : Math.min(n, pages);
  for (let i = 1; i < target; i++) await page.keyboard.press('ArrowLeft');
  await page.waitForSelector(`[data-recap-page][data-page="${target}"]`);
  return page;
};

const godRecap = async (ctx: Ctx): Promise<Page> => {
  await ctx.startGame('endRecap');
  const page = await ctx.open('god', 'phone', { god: true });
  await page.waitForSelector('[data-screen="end"] [data-recap]');
  await page.locator('[data-recap] [data-recap-round="night-7"]').scrollIntoViewIfNeeded();
  return page;
};

const godHistory = async (ctx: Ctx): Promise<Page> => {
  await ctx.seedHistory();
  await ctx.noGame();
  const page = await ctx.open('god', 'phone', { god: true });
  await page.waitForSelector('[data-screen="create"] [data-history-game]');
  await page.locator('[data-history-game] [data-action="history-open"]').first().click();
  await page.locator('[data-history]').scrollIntoViewIfNeeded();
  return page;
};

/** A new game's add-player sheet with every seeded profile free: each shows its finished games. */
const godAddHistory = async (ctx: Ctx): Promise<Page> => {
  await ctx.seedHistory();
  await ctx.noGame();
  await ctx.god('createGame', {});
  const page = await ctx.open('god', 'phone', { god: true });
  await page.waitForSelector('[data-screen="lobby"]');
  await page.locator('.add-player').click();
  await page.waitForSelector('[data-sheet="add"] [data-profile-games]');
  return page;
};

const base: State[] = [
  { view: 'player', size: 'phone', state: 'end-recap', setup: phoneRecap },
  { view: 'public', size: 'tv', state: 'recap', setup: (ctx) => tvRecap(ctx, 'endRecap', 1) },
  { view: 'public', size: 'tv', state: 'recap-last', setup: (ctx) => tvRecap(ctx, 'endRecap', 0) },
  { view: 'public', size: 'tv', state: 'recap-long', setup: (ctx) => tvRecap(ctx, 'endLong', 3) },
  { view: 'god', size: 'phone', state: 'end-recap', setup: godRecap },
  { view: 'god', size: 'phone', state: 'history', setup: godHistory },
  { view: 'god', size: 'phone', state: 'add-history', setup: godAddHistory },
];

const FONTS: Record<ThemeOf, string[] | undefined> = { a: undefined, b: undefined, c: ['700 20px "Markazi Text"'] };

const inTheme = (s: State, theme: ThemeOf): State => ({
  ...s,
  state: theme === 'b' ? s.state : `${s.state}-${theme}`,
  ...(FONTS[theme] ? { fonts: FONTS[theme] } : {}),
  async setup(ctx) {
    ctx.theme = theme;
    return s.setup(ctx);
  },
});

/** Every S17 state in themes B, A and C. */
export const recapStates: State[] = (['b', 'a', 'c'] as const).flatMap((theme) => base.map((s) => inTheme(s, theme)));

/** The laptop states measured into layout-recap.json (with the end scenes, which carry the hint). */
export const isRecapLayout = (s: State): boolean => s.view === 'public' && /^(recap|end)(-|$)/.test(s.state ?? '');

/** Every S17 state (for the theme-C contrast measure). */
export const isRecapState = (s: State): boolean => recapStates.includes(s) || (s.view === 'public' && /^end(-|$)/.test(s.state ?? ''));

/**
 * Fix round 3 (verifier round 3): theme C's God console at night, where `html[data-night]` redefines the theme's
 * tokens: the night step (the topbar's connection label), and the menu's show-one-role sheet with its label. Measured
 * for contrast with the S17 theme-C shots.
 */
const godNight = async (ctx: Ctx): Promise<Page> => {
  await ctx.startGame('nightTwelve');
  const page = await ctx.open('god', 'phone', { god: true });
  await page.waitForSelector('[data-screen="night-step"]');
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-night'));
  return page;
};

const godNightShow = async (ctx: Ctx): Promise<Page> => {
  const page = await godNight(ctx);
  await page.locator('.menu-btn').click();
  await page.locator('[data-action="show-role"]').click();
  await page.waitForSelector('[data-sheet="show-pick"] .sheet__label');
  return page;
};

export const godNightStatesC: State[] = [
  { view: 'god', size: 'phone', state: 'night', setup: godNight },
  { view: 'god', size: 'phone', state: 'night-show', setup: godNightShow },
].map((s) => inTheme(s as State, 'c'));

/** The God night states measured for contrast (fix round 3). */
export const isGodNightC = (s: State): boolean => godNightStatesC.includes(s);

/** The laptop recap of both games in every theme, opened on page 1, for the every-page measure. */
export const everyRecapPage: { theme: ThemeOf; game: 'endRecap' | 'endLong'; open(ctx: Ctx): Promise<Page> }[] = (['a', 'b', 'c'] as const).flatMap((theme) =>
  (['endRecap', 'endLong'] as const).map((game) => ({
    theme,
    game,
    open: (ctx: Ctx) => {
      ctx.theme = theme;
      return tvRecap(ctx, game, 1);
    },
  })),
);

// S23: God's reveal of the full recap. God's end screen with the button, then after a real tap; a phone's recap and the
// laptop's page with night 7 after a real `revealRecap` (the Dizziness pick and the no-effect note), in B, `-a`, `-c`.
const godReveal = async (ctx: Ctx): Promise<Page> => {
  await ctx.startGame('endRecap');
  const page = await ctx.open('god', 'phone', { god: true });
  await page.waitForSelector('[data-screen="end"] [data-recap]');
  await page.waitForSelector('[data-action="reveal-recap"]');
  return page;
};

const godRevealed = async (ctx: Ctx): Promise<Page> => {
  const page = await godReveal(ctx);
  await page.locator('[data-action="reveal-recap"]').click();
  await page.waitForSelector('[data-action="reveal-recap"]', { state: 'detached' });
  await page.locator('[data-recap] [data-recap-round="night-7"]').scrollIntoViewIfNeeded();
  return page;
};

const phoneRevealed = async (ctx: Ctx): Promise<Page> => {
  await ctx.startGame('endRecap');
  await ctx.god('revealRecap');
  const page = await ctx.open('player', 'phone', { player: ctx.playerToken('p5') });
  await page.locator('[data-action="recap"]').click();
  await page.waitForSelector('[data-screen="recap"] [data-recap-round="night-7"] [data-recap-void]');
  await page.locator('[data-screen="recap"] [data-recap-round="night-7"]').scrollIntoViewIfNeeded();
  return page;
};

/** The laptop's revealed recap, opened on page 1. */
const tvRevealedOpen = async (ctx: Ctx): Promise<Page> => {
  await ctx.startGame('endRecap');
  await ctx.god('revealRecap');
  const page = await ctx.open('public', 'tv');
  await page.waitForSelector('[data-screen="end"] [data-recap-hint]');
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-recap-page][data-page="1"]');
  return page;
};

/** The laptop's revealed recap on the page that holds night 7. */
const tvRevealed = async (ctx: Ctx): Promise<Page> => {
  const page = await tvRevealedOpen(ctx);
  const pages = Number(await page.locator('[data-recap-page]').getAttribute('data-pages'));
  for (let n = 1; n <= pages; n++) {
    await page.waitForSelector(`[data-recap-page][data-page="${n}"]`);
    if (await page.locator('[data-recap-col][data-recap-round="night-7"]').count()) return page;
    await page.keyboard.press('ArrowLeft');
  }
  throw new Error('no page holds night 7');
};

const s23: State[] = [
  { view: 'god', size: 'phone', state: 'end-reveal', setup: godReveal },
  { view: 'god', size: 'phone', state: 'end-revealed', setup: godRevealed },
  { view: 'player', size: 'phone', state: 'end-recap-revealed', setup: phoneRevealed },
  { view: 'public', size: 'tv', state: 'recap-revealed', setup: tvRevealed },
];

/** Every S23 state in themes B, A and C. */
export const revealStates: State[] = (['b', 'a', 'c'] as const).flatMap((theme) => s23.map((s) => inTheme(s, theme)));

/** The states counted into dom-s23.json: the S23 ones and the S17 recap states they are compared with. */
export const isS23Dom = (s: State): boolean => revealStates.includes(s) || (recapStates.includes(s) && s.view !== 'god' && /^(end-recap|recap)(-[ac])?$/.test(s.state ?? ''));

/** The phone states measured into layout-s23.json (every text under 15 px, the whole page). */
export const isS23Phone = (s: State): boolean => revealStates.includes(s) && s.size === 'phone';

/** The laptop's revealed recap of endRecap in every theme, opened on page 1, for the every-page measure. */
export const everyRevealedPage: { theme: ThemeOf; open(ctx: Ctx): Promise<Page> }[] = (['a', 'b', 'c'] as const).map((theme) => ({
  theme,
  open: (ctx: Ctx) => {
    ctx.theme = theme;
    return tvRevealedOpen(ctx);
  },
}));
