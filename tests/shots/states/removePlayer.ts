// S27: removing and deleting players. God's phone in the lobby, with 12-character names.
//   god-phone-player-sheet   a player with a phone, in B, `-a` and `-c`
//   god-phone-add-edit       three saved profiles that are not in the game, the first one's panel open
// layout-s27.json also measures the S17 `add-history` states (the games count beside the name).
import type { Page } from '@playwright/test';
import { LONG_NAMES } from '../../e2e/s26-helpers.ts';
import type { Ctx, State, ThemeOf } from '../ctx.ts';

const FONTS: Record<ThemeOf, string[] | undefined> = { a: ['20px Lalezar'], b: undefined, c: ['700 20px "Markazi Text"'] };

const gamePlayers = async (ctx: Ctx): Promise<{ id: string }[]> => ((await ctx.godConn()).view as { game: { players: { id: string }[] } }).game.players;

const shotState = (name: 'player-sheet' | 'add-edit', theme: ThemeOf): State => ({
  view: 'god',
  size: 'phone',
  state: theme === 'b' ? name : `${name}-${theme}`,
  ...(FONTS[theme] ? { fonts: FONTS[theme] } : {}),
  async setup(ctx: Ctx) {
    ctx.theme = theme;
    await ctx.noGame();
    await ctx.god('createGame');
    for (const player of LONG_NAMES.slice(0, 3)) await ctx.god('addPlayer', { newProfile: { name: player, avatar: null } });
    const players = await gamePlayers(ctx);
    if (name === 'player-sheet') await ctx.claim(players[0].id);
    else for (const p of players) await ctx.god('removePlayer', { playerId: p.id });
    const page = await ctx.open('god', 'phone', { god: true });
    await page.waitForSelector('[data-screen="lobby"]');
    if (name === 'player-sheet') {
      await page.locator(`[data-player="${players[0].id}"]`).click();
      await page.waitForSelector('[data-sheet="player"] [data-action="delete-player"]');
    } else {
      await page.locator('.add-player').click();
      await page.locator('.profile__edit').first().click();
      await page.waitForSelector('[data-action="delete-profile"]');
    }
    return page;
  },
});

export const removePlayerStates: State[] = (['player-sheet', 'add-edit'] as const).flatMap((name) => (['b', 'a', 'c'] as const).map((theme) => shotState(name, theme)));

export const isS27 = (s: State): boolean => removePlayerStates.includes(s) || /^add-history(-[ac])?$/.test(s.state ?? '');

type Box = { x: number; y: number; width: number; height: number };

/** What layout-s27.json records of the open sheet. */
export const measureSheet = (
  page: Page,
): Promise<{
  viewport: { width: number; height: number };
  sheet: Box;
  scrollX: { page: boolean; sheet: boolean };
  names: { name: string; lines: number; inside: boolean }[];
  buttons: { button: string; height: number }[];
  small: string[];
}> =>
  page.evaluate(() => {
    const r1 = (x: number) => Math.round(x * 10) / 10;
    const sheet = document.querySelector('.sheet') as HTMLElement;
    const s = sheet.getBoundingClientRect();
    // A name sits in a profile's tile, or in the player sheet's head.
    const names = [...sheet.querySelectorAll('bdi')].map((n) => {
      const tile = (n.closest('.profile__add, .sheet__head') ?? sheet).getBoundingClientRect();
      const r = n.getBoundingClientRect();
      // Lines by the text's own boxes: a name that is a flex item is one box however it wraps.
      const range = document.createRange();
      range.selectNodeContents(n);
      const lines = new Set([...range.getClientRects()].map((x) => Math.round(x.top))).size;
      return { name: (n.textContent ?? '').trim(), lines, inside: r.left >= tile.left - 0.5 && r.right <= tile.right + 0.5 && r.top >= tile.top - 0.5 && r.bottom <= tile.bottom + 0.5 };
    });
    const buttons = [...sheet.querySelectorAll('.profile__edit, .remove, [data-action="delete-player"], [data-action="delete-profile"]')].map((b) => ({
      button: b.getAttribute('data-action') ?? (b.classList.contains('remove') ? 'remove' : 'edit'),
      height: r1(b.getBoundingClientRect().height),
    }));
    const small: string[] = [];
    const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = (n.textContent ?? '').trim();
      if (!text || !el) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === 'hidden') continue;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 15) small.push(`${size}px ${text.slice(0, 30)}`);
    }
    return {
      viewport: { width: innerWidth, height: innerHeight },
      sheet: { x: r1(s.x), y: r1(s.y), width: r1(s.width), height: r1(s.height) },
      scrollX: { page: document.documentElement.scrollWidth > innerWidth, sheet: sheet.scrollWidth > sheet.clientWidth },
      names,
      buttons,
      small,
    };
  });
