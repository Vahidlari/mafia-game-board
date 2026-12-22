// S26: the night shot is confirmed. God's phone on the mafia step of a game whose players all have 12-character names.
//   god-phone-night-shot      a player selected, in B, `-a` and `-c`
//   god-phone-night-no-shot   "no shot" selected, in B
import type { Page } from '@playwright/test';
import { LONG_NAMES, SEAT_ROLES } from '../../e2e/s26-helpers.ts';
import type { Ctx, State, ThemeOf } from '../ctx.ts';

const FONTS: Record<ThemeOf, string[] | undefined> = { a: ['20px Lalezar'], b: undefined, c: ['700 20px "Markazi Text"'] };

const shotState = (name: 'night-shot' | 'night-no-shot', theme: ThemeOf): State => ({
  view: 'god',
  size: 'phone',
  state: theme === 'b' ? name : `${name}-${theme}`,
  ...(FONTS[theme] ? { fonts: FONTS[theme] } : {}),
  async setup(ctx: Ctx) {
    ctx.theme = theme;
    await ctx.noGame();
    await ctx.god('createGame');
    for (const player of LONG_NAMES) await ctx.god('addPlayer', { newProfile: { name: player, avatar: null } });
    const view = (await ctx.godConn()).view as { game: { players: { id: string }[] } };
    const ids = view.game.players.map((p) => p.id);
    await ctx.god('changeSettings', { patch: { roleList: SEAT_ROLES, dealing: 'manual', firstNight: 'full' } });
    await ctx.god('setSeats', { order: ids });
    await ctx.god('confirmSetup');
    await ctx.god('deal');
    await ctx.god('startNight');
    for (const [i, roleId] of SEAT_ROLES.entries()) await ctx.god('registerRole', { playerId: ids[i], roleId });
    // The introduction steps of night 1 come before the mafia step.
    const night = async () => ((await ctx.godConn()).view as { game: { night: { cursor: number; steps: { kind: string }[] } } }).game.night;
    for (let n = await night(); n.steps[n.cursor].kind !== 'mafia'; n = await night()) await ctx.god('advanceStep');
    const page = await ctx.open('god', 'phone', { god: true });
    await page.waitForSelector('[data-screen="night-step"][data-step$=":mafia"]');
    // Seat 1 has the widest name and a citizen's role (SEAT_ROLES).
    await page.locator(`[data-tile="${name === 'night-shot' ? ids[0] : 'none'}"]`).click();
    await page.waitForSelector('[data-action="next"] .shot-label, [data-tile="none"][aria-pressed="true"]');
    return page;
  },
});

export const confirmShotStates: State[] = [
  shotState('night-shot', 'b'),
  shotState('night-shot', 'a'),
  shotState('night-shot', 'c'),
  shotState('night-no-shot', 'b'),
];

export const isS26 = (s: State): boolean => confirmShotStates.includes(s);

type Box = { x: number; y: number; width: number; height: number };

/** What layout-s26.json records: the viewport, the button and its label, the name's lines and any sideways scroll. */
export const measureShot = (page: Page): Promise<{ viewport: { width: number; height: number }; button: Box; label: string; labelBox: Box; textPx: number; nameLines: number | null; scrollX: boolean }> =>
  page.evaluate(() => {
    const r1 = (x: number) => Math.round(x * 10) / 10;
    const box = (r: DOMRect): { x: number; y: number; width: number; height: number } => ({ x: r1(r.x), y: r1(r.y), width: r1(r.width), height: r1(r.height) });
    const button = document.querySelector('[data-action="next"]') as HTMLElement;
    // The text's own boxes, so a label without a wrapping element is measured the same way.
    const range = document.createRange();
    range.selectNodeContents(button);
    const name = button.querySelector('bdi');
    const inner = button.querySelector('.shot-label') ?? button;
    return {
      viewport: { width: innerWidth, height: innerHeight },
      button: box(button.getBoundingClientRect()),
      label: (button.textContent ?? '').trim(),
      labelBox: box(range.getBoundingClientRect()),
      textPx: parseFloat(getComputedStyle(inner).fontSize),
      nameLines: name ? name.getClientRects().length : null,
      scrollX: document.documentElement.scrollWidth > innerWidth,
    };
  });
