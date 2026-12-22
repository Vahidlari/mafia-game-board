// S24: role portraits on the own role card and on God's show-role card, in B, `-a` and `-c`.
//   player-phone-portrait            doctor, held, portrait ready, 390 x 844
//   player-phone-portrait-small      godfather (the longest card text and a long name in the fixture, which has no mayor), held, ready, 360 x 640
//   player-phone-portrait-avatars    doctor, held, with illustrated avatars in the header and the roster (two faces)
//   player-phone-portrait-fallback   professional, held, the portrait file refused (the emblem fills the frame)
//   god-phone-show-role-portrait     detective, held, by day
//   god-phone-show-role-portrait-night   professional, held, introduction night
import type { Page } from '@playwright/test';
import type { Ctx, State, ThemeOf } from '../ctx.ts';

const FONTS: Record<ThemeOf, string[] | undefined> = { a: undefined, b: undefined, c: ['700 20px "Markazi Text"'] };

async function holder(ctx: Ctx, role: string): Promise<string> {
  const conn = await ctx.godConn();
  await ctx.until(conn, (v) => !!(v as { game?: unknown }).game);
  const found = (conn.view as { game: { players: { id: string; role?: string }[] } }).game.players.find((p) => p.role === role);
  if (!found) throw new Error(`no ${role} in the fixture`);
  return found.id;
}

/**
 * The 4 s hide timers are not set on these pages and the pointer leaving the card is ignored (a reflow under the
 * still mouse sends one), so the held card is still there when the runner measures it. Shot pages only.
 */
const keepHeld = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    const st = window.setTimeout.bind(window);
    for (const type of ['pointerout', 'pointerleave']) window.addEventListener(type, (e) => e.stopImmediatePropagation(), true);
    window.setTimeout = ((fn: TimerHandler, ms?: number, ...args: unknown[]) => (ms === 4000 ? 0 : st(fn, ms, ...args))) as typeof window.setTimeout;
  });
};

const FACES = ['laugher', 'gasper', 'moustache', 'smirker', 'grandma', 'hushed', 'winker', 'grumpy', 'sideeye', 'braid'];

async function heldPhone(ctx: Ctx, role: string, opts: { viewport?: { width: number; height: number }; refuse?: boolean; avatars?: boolean }): Promise<Page> {
  await ctx.startGame('dealt');
  if (opts.avatars) {
    // Every player gets an illustrated avatar, so the header and the roster show faces next to the role portrait.
    const conn = await ctx.godConn();
    await ctx.until(conn, (v) => !!(v as { game?: unknown }).game);
    const ids = (conn.view as { game: { players: { id: string }[] } }).game.players.map((p) => p.id);
    for (const [i, id] of ids.entries()) await ctx.god('changeAvatar', { playerId: id, avatar: `set:${FACES[i % FACES.length]}` });
  }
  const id = await holder(ctx, role);
  const page = await ctx.open('player', 'phone', {
    player: ctx.playerToken(id),
    ...(opts.viewport ? { viewport: opts.viewport } : {}),
    init: async (p) => {
      await keepHeld(p);
      if (opts.refuse) await p.route('**/assets/*.webp', (r) => r.abort());
    },
  });
  await page.waitForSelector('[data-screen="home"]');
  await page.locator('body').click({ position: { x: 4, y: 4 } });
  if (opts.refuse) await page.waitForTimeout(800);
  else await page.waitForSelector('[data-role-card][data-portrait-ready]');
  await page.locator('[data-role-card]').hover();
  await page.mouse.down();
  await page.waitForSelector('[data-role-face]');
  // The face opens in 250 ms; the card hides itself after 4 s, so the shot is taken soon after.
  await page.waitForTimeout(450);
  return page;
}

async function godShow(ctx: Ctx, role: string, night: boolean): Promise<Page> {
  await ctx.startGame('dealt');
  const id = await holder(ctx, role);
  if (night) await ctx.god('startNight');
  const page = await ctx.open('god', 'phone', { god: true, init: keepHeld });
  await page.waitForSelector(night ? '[data-screen="intro"]' : '[data-screen="dealt"]');
  await page.locator('.menu-btn').click();
  await page.locator('[data-action="show-role"]').click();
  await page.locator(`[data-pick="${id}"]`).click();
  await page.locator('.show-card').hover();
  await page.mouse.down();
  await page.waitForSelector('.show-card[data-held] .role-portrait');
  await page.waitForTimeout(450);
  return page;
}

const base: State[] = [
  { view: 'player', size: 'phone', state: 'portrait', setup: (ctx) => heldPhone(ctx, 'doctor', {}) },
  { view: 'player', size: 'phone', state: 'portrait-small', setup: (ctx) => heldPhone(ctx, 'godfather', { viewport: { width: 360, height: 640 } }) },
  { view: 'player', size: 'phone', state: 'portrait-avatars', setup: (ctx) => heldPhone(ctx, 'doctor', { avatars: true }) },
  { view: 'player', size: 'phone', state: 'portrait-fallback', setup: (ctx) => heldPhone(ctx, 'professional', { refuse: true }) },
  { view: 'god', size: 'phone', state: 'show-role-portrait', setup: (ctx) => godShow(ctx, 'detective', false) },
  { view: 'god', size: 'phone', state: 'show-role-portrait-night', setup: (ctx) => godShow(ctx, 'professional', true) },
];

const inTheme = (s: State, theme: ThemeOf): State => ({
  ...s,
  state: theme === 'b' ? s.state : `${s.state}-${theme}`,
  ...(FONTS[theme] ? { fonts: FONTS[theme] } : {}),
  async setup(ctx) {
    ctx.theme = theme;
    return s.setup(ctx);
  },
});

/** Every S24 state in B, then A and C. */
export const portraitStates: State[] = (['b', 'a', 'c'] as const).flatMap((theme) => base.map((s) => inTheme(s, theme)));

export const isS24 = (s: State): boolean => portraitStates.includes(s);

/** What the frame holds, for dom-s24.json and layout-s24.json. */
export const measurePortrait = (page: Page, held: string): Promise<{ img: number; naturalWidth: number; alt: string | null; mask: number; fallback: number; frame: [number, number] | null; imgBox: [number, number] | null; opacity: number | null; kind: string | null; faceOut: string[]; scrollX: boolean }> =>
  page.evaluate((sel) => {
    const face = document.querySelector(sel) as HTMLElement | null;
    const frame = face?.querySelector('.role-portrait') as HTMLElement | null;
    const img = frame?.querySelector('img') as HTMLImageElement | null;
    const masks = [...(face?.querySelectorAll('.emblem__mask') ?? [])].filter((m) => (m as HTMLElement).getBoundingClientRect().width > 0);
    const fr = face?.getBoundingClientRect();
    const faceOut: string[] = [];
    if (face && fr) {
      for (const el of face.querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (r.width && r.height && (r.top < fr.top - 4 || r.bottom > fr.bottom + 4 || r.left < fr.left - 4 || r.right > fr.right + 4)) faceOut.push(String(el.className));
      }
    }
    return {
      img: frame?.querySelectorAll('img').length ?? 0,
      naturalWidth: img?.naturalWidth ?? 0,
      alt: img ? img.getAttribute('alt') : null,
      mask: masks.length,
      fallback: frame?.querySelectorAll('.role-portrait__emblem').length ?? 0,
      frame: frame ? [frame.offsetWidth, frame.offsetHeight] : null,
      imgBox: img ? [img.offsetWidth, img.offsetHeight] : null,
      opacity: frame ? Number(getComputedStyle(frame).opacity) : null,
      kind: frame?.getAttribute('data-portrait') ?? null,
      faceOut,
      scrollX: document.documentElement.scrollWidth > innerWidth,
    };
  }, held);

/** The texts under 15 px inside the card or the sheet this step changes (the rest of the page is older). */
export const smallInSurface = (page: Page, sel: string): Promise<string[]> =>
  page.evaluate((s) => {
    const root = document.querySelector(s);
    if (!root) return [`no ${s}`];
    const small: string[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = (n.textContent ?? '').trim();
      if (!text || !el) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none') continue;
      if (parseFloat(cs.fontSize) < 15) small.push(`${cs.fontSize} ${text.slice(0, 30)}`);
    }
    return small;
  }, sel);
