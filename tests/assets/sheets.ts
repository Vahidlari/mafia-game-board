// `node tests/assets/sheets.ts`: the review sheets of the game's art, into $SHEETS_DIR (default reports/sheets/).
// Art sheets are photographed in Chromium and app screens in WebKit (the iPhone engine). The pixel checks run in
// both, one browser at a time: every tinted emblem shows, and every avatar and card back loads. Exit 1 on failure.
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { chromium, webkit, type Browser, type BrowserType, type Locator, type Page } from '@playwright/test';
import { CARD_IDS, ROLE_IDS, THEME_IDS } from '../../src/engine/ids.ts';
import { fixtureFile } from '../fixtures/games/build.ts';
import { createCtx, type Ctx } from '../shots/ctx.ts';
import { playerStates } from '../shots/states/player.ts';
import { AVATAR_IDS, checkArt } from './check.ts';

const out = path.resolve(process.env.SHEETS_DIR ?? 'reports/sheets');
const assets = path.resolve('assets');
const problems: string[] = [];
const written: string[] = [];

// ---- art sheets ----------------------------------------------------------------------------------------------

type Theme = (typeof THEME_IDS)[number];
const token = (theme: Theme, name: string): string => {
  const css = readFileSync(`src/client/themes/${theme}/tokens.css`, 'utf8');
  const value = css.match(new RegExp(`\\s--${name}:\\s*([^;]+);`))?.[1].trim();
  if (!value) throw new Error(`theme ${theme} has no --${name}`);
  return value;
};

// The emblem's tint and the paper under it; theme C prints ink on paper.
const TINT: Record<Theme, { ink: string; paper: string; text: string }> = {
  a: { ink: token('a', 'accent'), paper: token('a', 'surface'), text: token('a', 'ink') },
  b: { ink: token('b', 'accent'), paper: token('b', 'surface'), text: token('b', 'ink') },
  c: { ink: token('c', 'ink'), paper: token('c', 'bg'), text: token('c', 'ink') },
};

const content = (file: string) => JSON.parse(readFileSync(`content/${file}`, 'utf8')) as Record<string, { name_fa: string }>;
const roles = content('roles.json');
const cards = content('cards.json');
const EMBLEMS = [...ROLE_IDS.map((id) => ({ id, name: roles[id].name_fa })), ...CARD_IDS.map((id) => ({ id, name: cards[id].name_fa }))];

const html = (body: string, background: string, color: string) => `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><style>
@font-face { font-family: Vazirmatn; src: url(/fonts/Vazirmatn.woff2); }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font: 14px Vazirmatn, sans-serif; background: ${background}; color: ${color}; padding: 24px; }
.grid { display: grid; grid-template-columns: repeat(5, 184px); gap: 12px; }
.cell { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px; border: 1px solid #8884; border-radius: 12px; }
.row { display: flex; flex-wrap: wrap; align-items: end; justify-content: center; gap: 16px; padding: 16px; }
.mask { display: block; mask-size: contain; mask-repeat: no-repeat; mask-position: center; -webkit-mask-size: contain; -webkit-mask-repeat: no-repeat; -webkit-mask-position: center; }
.id { direction: ltr; font-family: ui-monospace, monospace; font-size: 12px; opacity: 0.85; }
.arch { object-fit: cover; border-radius: 999px 999px 10px 10px; display: block; }
</style><body>${body}</body></html>`;

const label = (id: string, name?: string) => `${name ? `<span>${name}</span>` : ''}<span class="id">${id}</span>`;

const mask = (id: string, size: number, ink: string) =>
  `<span class="mask" data-tint="${ink}" data-id="${id}@${size}" data-src="/emblems/${id}.svg" style="inline-size:${size}px;block-size:${size}px;background:${ink};mask-image:url(/emblems/${id}.svg);-webkit-mask-image:url(/emblems/${id}.svg)"></span>`;

const emblemSheet = (theme: Theme) => {
  const { ink, paper, text } = TINT[theme];
  return html(
    `<div class="grid">${EMBLEMS.map((e) => `<div class="cell">${mask(e.id, 140, ink)}${label(e.id, e.name)}</div>`).join('')}</div>`,
    paper,
    text,
  );
};

const sizeSheet = () => {
  const { ink, paper, text } = TINT.b;
  const cells = EMBLEMS.map((e) => `<div class="cell"><div class="row">${[140, 80, 48].map((s) => mask(e.id, s, ink)).join('')}</div>${label(e.id, e.name)}</div>`);
  return html(`<div class="grid" style="grid-template-columns:repeat(3, 360px)">${cells.join('')}</div>`, paper, text);
};

const cardbackSheet = () => {
  const rows = THEME_IDS.map((theme) => {
    const card = `background:linear-gradient(${token(theme, 'surface-2')}, ${token(theme, 'bg')});color:${token(theme, 'ink')};border-radius:${token(theme, 'radius-card')}`;
    const sides = [140, 280].map(
      (s) => `<div style="${card};padding:32px;display:flex;justify-content:center"><img data-art src="/cardbacks/${theme}.svg" style="inline-size:${s}px;block-size:${s}px"></div>`,
    );
    return `<div class="row" style="align-items:center">${sides.join('')}${label(theme)}</div>`;
  });
  return html(rows.join(''), '#777', '#111');
};

const avatarSheet = () => {
  const grid = (theme: Theme, w: number, h: number, columns: number) =>
    `<section style="background:${token(theme, 'bg')};color:${token(theme, 'ink')};padding:16px;margin-block-end:12px"><div class="grid" style="grid-template-columns:repeat(${columns}, ${w + 34}px)">${AVATAR_IDS.map(
      (id) => `<div class="cell"><img data-art class="arch" src="/avatars/${id}.svg" style="inline-size:${w}px;block-size:${h}px">${label(id)}</div>`,
    ).join('')}</div></section>`;
  return html(`${(['b', 'a', 'c'] as const).map((t) => grid(t, 52, 62, 8)).join('')}${grid('b', 150, 180, 4)}`, '#777', '#111');
};

/** Every portrait of assets/portraits (not loaded by any theme yet), with its id under it. */
const PORTRAITS = (): string[] => (existsSync(path.join(assets, 'portraits')) ? readdirSync(path.join(assets, 'portraits')).filter((f) => f.endsWith('.webp')).sort() : []);
const portraitSheet = () =>
  html(
    `<div class="grid" style="grid-template-columns:repeat(4, 240px)">${PORTRAITS().map(
      (f) => `<div class="cell"><img data-art src="/portraits/${f}" style="inline-size:220px;block-size:220px;border-radius:8px">${label(f.slice(0, -'.webp'.length))}</div>`,
    ).join('')}</div>`,
    '#777',
    '#111',
  );

const SHEETS: Record<string, () => string> = {
  'emblems-a': () => emblemSheet('a'),
  'emblems-b': () => emblemSheet('b'),
  'emblems-c': () => emblemSheet('c'),
  'emblems-sizes': sizeSheet,
  cardbacks: cardbackSheet,
  avatars: avatarSheet,
  portraits: portraitSheet,
};

const server = createServer((req, res) => {
  const name = decodeURIComponent((req.url ?? '/').slice(1));
  if (SHEETS[name]) return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(SHEETS[name]());
  const file = path.join(assets, name);
  if (!file.startsWith(assets + path.sep) || !existsSync(file)) return res.writeHead(404).end();
  const type = file.endsWith('.svg') ? 'image/svg+xml' : file.endsWith('.woff2') ? 'font/woff2' : file.endsWith('.webp') ? 'image/webp' : 'application/octet-stream';
  res.writeHead(200, { 'content-type': type }).end(readFileSync(file));
});

// ---- checks ----------------------------------------------------------------------------------------------------

/** Waits for every image and mask file of the page. */
async function artLoaded(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const masks = [...document.querySelectorAll<HTMLElement>('.mask, .emblem__mask')];
    const urls = masks.map((m) => m.dataset.src ?? m.style.maskImage.match(/url\("?([^")]+)/)?.[1] ?? '');
    const imgs = [...document.images].map((i) => i.getAttribute('src') ?? '');
    await Promise.all(
      [...urls, ...imgs].filter(Boolean).map((src) => {
        const img = new Image();
        img.src = src;
        return img.decode().catch(() => undefined);
      }),
    );
    await document.fonts.ready;
  });
  await page.waitForTimeout(400);
}

/** The share of an element's pixels near the tint: an empty mask gives none, a broken one a solid square. */
async function tinted(page: Page, element: Locator, colour: string, what: string): Promise<void> {
  const png = (await element.screenshot()).toString('base64');
  const share = await page.evaluate(
    async ({ png, colour }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${png}`;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const g = canvas.getContext('2d') as CanvasRenderingContext2D;
      g.fillStyle = colour;
      g.fillRect(0, 0, 1, 1);
      const want = g.getImageData(0, 0, 1, 1).data;
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, img.width, img.height).data;
      let near = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (Math.hypot(data[i] - want[0], data[i + 1] - want[1], data[i + 2] - want[2]) < 60) near++;
      }
      return near / (img.width * img.height);
    },
    { png, colour },
  );
  if (!(share >= 0.03 && share <= 0.6)) problems.push(`${what}: ${(share * 100).toFixed(1)} % tinted (3 to 60 expected)`);
}

/** Every <img> picked by `selector` is there in the expected number and has loaded. */
async function loaded(page: Page, selector: string, count: number, what: string): Promise<void> {
  const widths = await page.locator(selector).evaluateAll((els) => els.map((e) => (e as HTMLImageElement).naturalWidth));
  if (widths.length !== count) problems.push(`${what}: ${widths.length} images, ${count} expected`);
  if (widths.some((w) => !(w > 0))) problems.push(`${what}: an image did not load`);
}

// ---- runs ------------------------------------------------------------------------------------------------------

async function artSheets(browser: Browser, engine: string, url: string, photograph: boolean): Promise<void> {
  for (const name of Object.keys(SHEETS)) {
    const context = await browser.newContext({ viewport: { width: name === 'emblems-sizes' ? 1152 : 1008, height: 700 } });
    const page = await context.newPage();
    await page.goto(`${url}/${name}`);
    await artLoaded(page);
    for (const element of await page.locator('[data-tint]').all()) {
      const [colour, id] = await element.evaluate((e) => [(e as HTMLElement).dataset.tint ?? '', (e as HTMLElement).dataset.id ?? '']);
      await tinted(page, element, colour, `${engine} ${name} ${id}`);
    }
    const images = await page.locator('img[data-art]').count();
    const expected = name === 'cardbacks' ? 6 : name === 'avatars' ? AVATAR_IDS.length * 4 : name === 'portraits' ? PORTRAITS().length : 0;
    if (images !== expected) problems.push(`${engine} ${name}: ${images} images, ${expected} expected`);
    await loaded(page, 'img[data-art]', expected, `${engine} ${name}`);
    if (photograph) await shoot(page, name, true);
    await context.close();
  }
}

/** `whole`: all of an art sheet. A phone or laptop screen is what its viewport shows. */
async function shoot(target: Page | Locator, name: string, whole = false): Promise<void> {
  const file = path.join(out, `${name}.png`);
  if ('goto' in target) await target.screenshot({ path: file, fullPage: whole });
  else await target.screenshot({ path: file });
  written.push(file);
}

const state = (name: string) => (ctx: Ctx) => {
  const found = playerStates.find((s) => s.state === name);
  if (!found) throw new Error(`no shot state ${name}`);
  return found.setup(ctx);
};

// The players' names come from a fixture game, so no text is written here.
const NAMES = (JSON.parse(readFileSync(fixtureFile('lobbyOpen'), 'utf8')) as { events: { type: string; payload: { profile?: { name: string } } }[] }).events
  .flatMap((e) => (e.type === 'PlayerAdded' && e.payload.profile ? [e.payload.profile.name] : []));

type AppSheet = { name: string; setup(ctx: Ctx): Promise<Page>; finish(page: Page, engine: string): Promise<Page | Locator> };

const APP: AppSheet[] = [
  {
    name: 'app-card-back',
    setup: state('card'),
    async finish(page, engine) {
      await artLoaded(page);
      await loaded(page, '.b-card__art', 1, `${engine} card back`);
      return page;
    },
  },
  {
    name: 'app-card-shown',
    setup: state('card-shown'),
    async finish(page, engine) {
      // The face hides by itself after 4 s: check the emblem after the photograph.
      await page.waitForTimeout(300);
      if ((await page.locator('[data-role-face] .emblem__mask').count()) !== 1) problems.push(`${engine} card: no emblem on the shown face`);
      return page;
    },
  },
  {
    name: 'app-reference-roles',
    setup: state('reference'),
    async finish(page, engine) {
      const list = page.locator('.b-roles');
      await list.scrollIntoViewIfNeeded();
      await artLoaded(page);
      const masks = await page.locator('.b-roles .emblem__mask').all();
      if (masks.length !== ROLE_IDS.length) problems.push(`${engine} reference: ${masks.length} emblems, ${ROLE_IDS.length} expected`);
      for (const [i, m] of masks.entries()) {
        await tinted(page, m, await m.evaluate((e) => getComputedStyle(e).backgroundColor), `${engine} reference ${ROLE_IDS[i]}`);
      }
      // The whole list: it is taller than the phone, and all 14 roles must be on the sheet.
      return list;
    },
  },
  {
    name: 'app-picker',
    setup: state('join-new'),
    async finish(page, engine) {
      await page.locator('.b-picker').scrollIntoViewIfNeeded();
      await artLoaded(page);
      await loaded(page, '.b-picker .avatar__img', AVATAR_IDS.length, `${engine} picker`);
      return page;
    },
  },
  {
    name: 'app-lobby-tv',
    async setup(ctx) {
      await ctx.noGame();
      await ctx.god('createGame', { theme: 'b' });
      if (NAMES.length < 12) throw new Error('the lobby fixture has fewer than 12 names');
      for (const [i, name] of NAMES.slice(0, 12).entries()) await ctx.god('addPlayer', { newProfile: { name, avatar: `set:${AVATAR_IDS[i]}` } });
      const page = await ctx.open('public', 'tv');
      await page.waitForSelector('[data-screen="lobby"]');
      return page;
    },
    async finish(page, engine) {
      await artLoaded(page);
      await page.waitForTimeout(800);
      await loaded(page, '.avatar__img', 12, `${engine} lobby`);
      return page;
    },
  },
];

async function appSheets(browser: Browser, engine: string, photograph: boolean): Promise<void> {
  for (const sheet of APP) {
    const external: string[] = [];
    const { ctx, close } = await createCtx(browser, external);
    try {
      const page = await sheet.setup(ctx);
      const target = await sheet.finish(page, engine);
      if (photograph) await shoot(target, sheet.name);
      if (external.length) problems.push(`${engine} ${sheet.name}: left the server: ${external.join(', ')}`);
    } catch (e) {
      problems.push(`${engine} ${sheet.name}: ${(e as Error).message}`);
    } finally {
      await close();
    }
  }
}

async function run(type: BrowserType, url: string, art: boolean): Promise<void> {
  const browser = await type.launch();
  try {
    await artSheets(browser, type.name(), url, art);
    await appSheets(browser, type.name(), !art);
  } finally {
    await browser.close();
  }
}

const newest = (target: string): number => {
  if (!existsSync(target)) return 0;
  const st = statSync(target);
  if (!st.isDirectory()) return st.mtimeMs;
  return Math.max(0, ...readdirSync(target).map((n) => newest(path.join(target, n))));
};

const bad = checkArt(assets);
if (bad.length) {
  for (const p of bad) console.error(`sheets: ${p}`);
  process.exit(1);
}
if (Math.max(newest('src/client'), newest('assets'), newest('vite.config.ts')) > newest('dist/index.html')) {
  console.log('sheets: building first');
  execSync('npm run --silent build', { stdio: 'inherit' });
}
mkdirSync(out, { recursive: true });
await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
try {
  await run(chromium, url, true);
  await run(webkit, url, false);
} finally {
  server.close();
}
for (const file of written) console.log(`sheet ${file}`);
if (problems.length) {
  for (const p of problems) console.error(`sheets: ${p}`);
  process.exit(1);
}
console.log(`sheets: ${written.length} images in ${out}`);
