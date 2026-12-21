// `npm run shots`: photographs every state in Chromium and writes, into $SHOTS_DIR (default reports/shots/):
//   <view>-<size>[-<state>].png, visible-text.json, layout-a.json, layout-b.json, layout-c.json, external-requests.json
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { createCtx } from './ctx.ts';
import { dayStates, godStates, nightStates } from './states/god.ts';
import { netcheckStates } from './states/netcheck.ts';
import { playerStates } from './states/player.ts';
import { publicStates } from './states/public.ts';
import { measureC, type CBoxes } from './measureC.ts';
import { themeAStates } from './states/themeA.ts';
import { themeCStates } from './states/themeC.ts';

const out = path.resolve(process.env.SHOTS_DIR ?? 'reports/shots');

const newest = (target: string): number => {
  if (!existsSync(target)) return 0;
  const st = statSync(target);
  if (!st.isDirectory()) return st.mtimeMs;
  return Math.max(0, ...readdirSync(target).map((n) => newest(path.join(target, n))));
};

if (Math.max(newest('src/client'), newest('assets'), newest('vite.config.ts')) > newest('dist/index.html')) {
  console.log('shots: building first');
  execSync('npm run --silent build', { stdio: 'inherit' });
}

type TextEntry = { view: string; size: string; state: string | null; texts: string[] };
/** Where the public roster and the day stage sit in a laptop shot (S15: the roster stays inside 1280x720). */
type LayoutEntry = { name: string; viewport: { width: number; height: number }; roster: { top: number; bottom: number } | null; stageBottom: number | null };

/**
 * The roster's box (board, strip or end table) and the lowest edge of anything on the day stage, in CSS pixels, for
 * a theme's class prefix (`a`; S22 adds `b`, measured the same way).
 */
function measureLayout(page: Page, prefix: 'a' | 'b' = 'a'): Promise<Omit<LayoutEntry, 'name' | 'viewport'>> {
  return page.evaluate((x) => {
    const el = document.querySelector(`.${x}-board, .${x}-strip, .${x}-end__roster`);
    const r = el?.getBoundingClientRect();
    const stage = [...document.querySelectorAll(`.${x}-day__main > *, .${x}-day__side > *`)].map((y) => y.getBoundingClientRect().bottom);
    return {
      roster: r && r.height > 0 ? { top: Math.round(r.top * 10) / 10, bottom: Math.round(r.bottom * 10) / 10 } : null,
      stageBottom: stage.length ? Math.round(Math.max(...stage) * 10) / 10 : null,
    };
  }, prefix);
}

/** Visible text, title, labels, placeholders and alt text; elements with data-latin are left out. */
function collectText(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const texts = new Set<string>();
    const skip = (el: Element | null): boolean => !!el?.closest('[data-latin], script, style, noscript');
    const visible = (el: Element): boolean => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = (n.textContent ?? '').trim();
      if (text && el && !skip(el) && visible(el)) texts.add(text);
    }
    if (document.title.trim()) texts.add(document.title.trim());
    for (const attr of ['title', 'aria-label', 'placeholder', 'alt']) {
      document.querySelectorAll(`[${attr}]`).forEach((el) => {
        const v = (el.getAttribute(attr) ?? '').trim();
        if (v && !skip(el)) texts.add(v);
      });
    }
    document.querySelectorAll('input, textarea').forEach((el) => {
      const v = ((el as HTMLInputElement).value ?? '').trim();
      if (v && !skip(el)) texts.add(v);
    });
    return [...texts];
  });
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const external: string[] = [];
const texts: TextEntry[] = [];
const layout: LayoutEntry[] = [];
/** S22: theme B's public laptop shots (no `-a` suffix), measured like theme A's. */
const layoutB: LayoutEntry[] = [];
/** S16: theme C's laptop shots with their boxes, and the phone shots with their horizontal overflow. */
const layoutC: ((Omit<LayoutEntry, 'roster' | 'stageBottom'> & Partial<CBoxes> & { roster?: LayoutEntry['roster']; stageBottom?: LayoutEntry['stageBottom'] }) | { name: string; viewport: { width: number; height: number }; overflowX: boolean })[] = [];
const problems: string[] = [];
const browser = await chromium.launch();
try {
  for (const state of [...netcheckStates, ...godStates, ...nightStates, ...dayStates, ...playerStates, ...publicStates, ...themeAStates, ...themeCStates]) {
    const name = [state.view, state.size, state.state].filter(Boolean).join('-');
    // A working filter for iterating on one theme: SHOTS_ONLY=-c keeps only the names that match it.
    if (process.env.SHOTS_ONLY && !new RegExp(process.env.SHOTS_ONLY).test(name)) continue;
    const { ctx, close } = await createCtx(browser, external);
    try {
      const page = await state.setup(ctx);
      await page.evaluate(() => document.fonts.ready);
      const fontsOk = await page.evaluate(() => document.fonts.check('20px Vazirmatn'));
      const loadedFromServer = await page.evaluate(
        (origin) => performance.getEntriesByType('resource').some((e) => e.name.startsWith(origin) && e.name.includes('.woff2')),
        ctx.url,
      );
      if (!fontsOk || !loadedFromServer) problems.push(`${name}: Vazirmatn did not load from the server`);
      for (const font of state.fonts ?? []) {
        const ok = await page.evaluate((f) => document.fonts.load(f).then((faces) => faces.length > 0 && document.fonts.check(f)), font);
        if (!ok) problems.push(`${name}: font did not load: ${font}`);
      }
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(out, `${name}.png`) });
      texts.push({ view: state.view, size: state.size, state: state.state ?? null, texts: await collectText(page) });
      if (state.view === 'public' && state.state?.endsWith('-c')) {
        layoutC.push({ name, viewport: page.viewportSize() ?? { width: 0, height: 0 }, ...(await measureC(page)) });
      } else if (state.view === 'player' && state.state?.endsWith('-c')) {
        layoutC.push({ name, viewport: page.viewportSize() ?? { width: 0, height: 0 }, overflowX: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) });
      } else if (state.view === 'public' && state.state?.endsWith('-a')) {
        layout.push({ name, viewport: page.viewportSize() ?? { width: 0, height: 0 }, ...(await measureLayout(page)) });
      } else if (state.view === 'public' && state.size === 'tv') {
        layoutB.push({ name, viewport: page.viewportSize() ?? { width: 0, height: 0 }, ...(await measureLayout(page, 'b')) });
      }
      console.log(`shot ${name}`);
    } catch (e) {
      problems.push(`${name}: ${(e as Error).message}`);
    } finally {
      await close();
    }
  }
} finally {
  await browser.close();
}

writeFileSync(path.join(out, 'visible-text.json'), JSON.stringify(texts, null, 2));
writeFileSync(path.join(out, 'layout-a.json'), JSON.stringify(layout, null, 2));
writeFileSync(path.join(out, 'layout-c.json'), JSON.stringify(layoutC, null, 2));
writeFileSync(path.join(out, 'layout-b.json'), JSON.stringify(layoutB, null, 2));
writeFileSync(path.join(out, 'external-requests.json'), JSON.stringify([...new Set(external)], null, 2));
if (problems.length) {
  for (const p of problems) console.error(`shots: ${p}`);
  process.exit(1);
}
console.log(`shots: ${texts.length} images in ${out}`);
