// `npm run shots`: photographs every state in Chromium and writes, into $SHOTS_DIR (default reports/shots/):
//   <view>-<size>[-<state>].png, visible-text.json, layout-a.json, layout-b.json, layout-c.json, layout-recap.json,
//   motion-s18.json (the `-rm` shots), contrast-c.json (every `-c` shot), external-requests.json; S23: dom-s23.json,
//   layout-s23.json and layout-recap-pages-revealed.json; S24: dom-s24.json and layout-s24.json;
//   S25: layout-s25.json; S26: layout-s26.json; S27: layout-s27.json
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
import { isMotionState, motionStates } from './states/motion.ts';
import { isS24, measurePortrait, portraitStates, smallInSurface } from './states/portraits.ts';
import { cardPickStates, isS25, measureCardPick } from './states/cardPick.ts';
import { confirmShotStates, isS26, measureShot } from './states/confirmShot.ts';
import { isS27, measureSheet, removePlayerStates } from './states/removePlayer.ts';
import { everyRecapPage, everyRevealedPage, godNightStatesC, isGodNightC, isRecapLayout, isS23Dom, isS23Phone, recapStates, revealStates } from './states/recap.ts';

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

/** S17: the laptop recap and end pages: the page's scroll height, the lowest box, text under 20 px, lines per column. */
type RecapLayoutEntry = {
  name: string;
  viewport: { width: number; height: number };
  bottom: number;
  scrollHeight: number;
  small: string[];
  lines: number[];
  /** The end scene's recap hint: its box, and the texts it covers. */
  hint: { top: number; bottom: number; covers: string[] } | null;
  /** Each column's bottom and its rows' lowest bottom (no row may pass its frame), and the footer's top. */
  cols: { round: string; bottom: number; itemsBottom: number }[];
  footTop: number | null;
  /** Fix round 3: the winners' line on the last page, its on-screen box (the tilt included), or null. */
  winner: { top: number; bottom: number } | null;
};
function measureRecap(page: Page): Promise<Omit<RecapLayoutEntry, 'name' | 'viewport'>> {
  return page.evaluate(() => {
    const root = (document.querySelector('[data-screen="recap"], [data-screen="end"]') ?? document.body) as HTMLElement;
    const all = [root, ...root.querySelectorAll('*')];
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
    };
    const bottom = Math.max(...all.filter(visible).map((e) => e.getBoundingClientRect().bottom));
    const small: string[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = (n.textContent ?? '').trim();
      if (!text || !el || !visible(el)) continue;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 20) small.push(`${size}px ${text.slice(0, 30)}`);
    }
    const lines = [...root.querySelectorAll('[data-recap-col]')].map((c) => c.querySelectorAll('[data-recap-item]').length);
    const hintEl = root.querySelector('[data-recap-hint]');
    let hint: { top: number; bottom: number; covers: string[] } | null = null;
    if (hintEl && visible(hintEl)) {
      const h = hintEl.getBoundingClientRect();
      const covers: string[] = [];
      const hits = (r: DOMRect) => r.width > 0 && r.left < h.right && h.left < r.right && r.top < h.bottom && h.top < r.bottom;
      // Text by its glyph boxes (a heading's block is wider than its words); pictures by their boxes.
      const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = texts.nextNode(); n; n = texts.nextNode()) {
        const el = n.parentElement;
        if (!el || hintEl.contains(el) || !(n.textContent ?? '').trim() || !visible(el)) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        if ([...range.getClientRects()].some(hits)) covers.push((n.textContent ?? '').trim().slice(0, 30));
      }
      for (const el of root.querySelectorAll('img, svg, .avatar')) if (visible(el) && hits(el.getBoundingClientRect())) covers.push(el.tagName.toLowerCase());
      hint = { top: Math.round(h.top * 10) / 10, bottom: Math.round(h.bottom * 10) / 10, covers };
    }
    const r1 = (x: number) => Math.round(x * 10) / 10;
    const cols = [...root.querySelectorAll('[data-recap-col]')].map((c) => {
      const all = [...c.querySelectorAll('*')].filter(visible).map((e) => e.getBoundingClientRect().bottom);
      return { round: c.getAttribute('data-recap-round') ?? '', bottom: r1(c.getBoundingClientRect().bottom), itemsBottom: r1(all.length ? Math.max(...all) : 0) };
    });
    const foot = root.querySelector('[data-recap-page]');
    const footTop = foot ? r1(foot.getBoundingClientRect().top) : null;
    // getBoundingClientRect is the box after the transform, so a tilted stamp is measured by its corners.
    const winEl = root.querySelector('[data-recap-item="winner"]');
    const w = winEl && visible(winEl) ? winEl.getBoundingClientRect() : null;
    const winner = w ? { top: r1(w.top), bottom: r1(w.bottom) } : null;
    return { bottom: r1(bottom), scrollHeight: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight), small, lines, hint, cols, footTop, winner };
  });
}

/**
 * The contrast (WCAG) of every visible text against what is behind it, walking up the tree: the text pixel and a
 * background pixel next to it are composited through every ancestor's background and opacity (an opacity groups
 * its whole subtree, as the browser draws it), then over the page. Texts under 4.5:1 are listed. Fix round 3: colours
 * given as `color(srgb ...)` (what `color-mix()` computes to) are read too; a colour in any other form is listed as
 * unreadable, never skipped.
 */
function measureContrast(page: Page, within = 'body'): Promise<{ low: { text: string; ratio: number; color: string; background: string; el?: string }[]; checked: number }> {
  return page.evaluate((scope) => {
    type C = [number, number, number, number];
    let unread: string;
    const parse = (v: string): C => {
      const m = v.match(/rgba?\(([^)]+)\)/);
      if (m) {
        const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
        return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
      }
      const s = v.match(/color\(srgb ([^)]+)\)/);
      if (s) {
        const p = s[1].split(/[ /]+/).filter(Boolean).map(Number);
        return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1];
      }
      if (v !== 'transparent') unread = v;
      return [0, 0, 0, 0];
    };
    const over = (top: C, under: C): C => {
      const a = top[3] + under[3] * (1 - top[3]);
      if (a === 0) return [0, 0, 0, 0];
      return [0, 1, 2].map((i) => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a).concat(a) as C;
    };
    /** The text colour and the background beside it, as drawn on the page. */
    const drawn = (el: Element, color: C): { fg: C; bg: C } => {
      let fg: C = color;
      let bg: C = [0, 0, 0, 0];
      for (let e: Element | null = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        const layer = parse(cs.backgroundColor);
        fg = over(fg, layer);
        bg = over(bg, layer);
        const o = Number(cs.opacity);
        fg = [fg[0], fg[1], fg[2], fg[3] * o];
        bg = [bg[0], bg[1], bg[2], bg[3] * o];
      }
      const canvas: C = [255, 255, 255, 1];
      return { fg: over(fg, canvas), bg: over(bg, canvas) };
    };
    const lum = (c: C) => {
      const ch = c.slice(0, 3).map((v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const low: { text: string; ratio: number; color: string; background: string; el?: string }[] = [];
    let checked = 0;
    const where = (e: Element) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} < ${e.parentElement?.tagName.toLowerCase()}.${[...(e.parentElement?.classList ?? [])].join('.')}`;
    const walker = document.createTreeWalker(document.querySelector(scope) as Element, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = (n.textContent ?? '').trim();
      if (!text || !el) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none') continue;
      if (r.bottom < 0 || r.top > innerHeight) continue;
      // Text under a sheet or another layer is not seen: the topmost element at the text's centre must be its own.
      const range = document.createRange();
      range.selectNodeContents(n);
      const box = range.getBoundingClientRect();
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      if (top && top !== el && !el.contains(top) && !top.contains(el)) continue;
      unread = '';
      const { fg, bg } = drawn(el, parse(cs.color));
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      const ratio = unread ? 0 : Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100;
      checked++;
      if (unread) low.push({ text: text.slice(0, 30), ratio, color: `unreadable ${unread}`, background: '' });
      else if (ratio < 4.5) low.push({ text: text.slice(0, 30), ratio, color: cs.color, background: `rgb(${bg.slice(0, 3).map(Math.round).join(', ')})`, el: where(el) });
    }
    return { low, checked };
  }, within);
}

/**
 * S18 fix round 1: the contrast of the whole page. The phone pages scroll, so the measure walks the scroller from top to
 * bottom one screen at a time, merges what each screen found, and puts the scroll back at the top.
 */
async function measureContrastWhole(page: Page): Promise<{ low: { text: string; ratio: number; color: string; background: string; el?: string }[]; checked: number; first: { count: number; lowest: number | null } }> {
  const steps = await page.evaluate(() => {
    const root = document.scrollingElement as HTMLElement;
    let best: HTMLElement = root;
    let room = root.scrollHeight - innerHeight;
    for (const e of document.querySelectorAll<HTMLElement>('*')) {
      const o = getComputedStyle(e).overflowY;
      if ((o === 'auto' || o === 'scroll') && e.scrollHeight - e.clientHeight > room) { best = e; room = e.scrollHeight - e.clientHeight; }
    }
    (window as unknown as { __scroller: HTMLElement }).__scroller = best;
    return Math.max(0, Math.ceil(room / (innerHeight * 0.8)));
  });
  const merged = new Map<string, { text: string; ratio: number; color: string; background: string; el?: string }>();
  let checked = 0;
  let first = { count: 0, lowest: null as number | null };
  for (let i = 0; i <= steps; i++) {
    await page.evaluate((n) => { const sc = (window as unknown as { __scroller: HTMLElement }).__scroller; sc.scrollTop = n * innerHeight * 0.8; }, i);
    await page.waitForTimeout(60);
    const one = await measureContrast(page);
    checked = Math.max(checked, one.checked);
    // The first screen alone, as the measure was before the whole-page walk: a regression there shows on its own.
    if (i === 0) first = { count: one.low.length, lowest: one.low.length ? Math.min(...one.low.map((l) => l.ratio)) : null };
    for (const l of one.low) merged.set(`${l.text}|${l.el}|${l.ratio}`, l);
  }
  await page.evaluate(() => { (window as unknown as { __scroller: HTMLElement }).__scroller.scrollTop = 0; });
  return { low: [...merged.values()], checked, first };
}

/** S18: where the text and pictures of a reduced-motion shot end, the text under 20 px, and the low-contrast text. */
type MotionEntry = { name: string; viewport: { width: number; height: number }; bottom: number; scrollHeight: number; small: string[]; low: { text: string; ratio: number; color: string; background: string; el?: string }[] };
function measureMotion(page: Page): Promise<Pick<MotionEntry, 'bottom' | 'scrollHeight' | 'small'>> {
  return page.evaluate(() => {
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
    };
    let bottom = 0;
    const small: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = (n.textContent ?? '').trim();
      if (!text || !el || el.closest('script, style, [data-latin-only], [aria-hidden="true"]') || !visible(el)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) bottom = Math.max(bottom, r.bottom);
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 20) small.push(`${size}px ${text.slice(0, 30)}`);
    }
    for (const el of document.querySelectorAll('img, svg, .avatar, .card-art')) if (visible(el) && !el.closest('[aria-hidden="true"]')) bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
    return { bottom: Math.round(bottom * 10) / 10, scrollHeight: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight), small };
  });
}

/** S23: the reveal's markers in a shot: Dizziness rows, void rows and the reveal button. */
type DomEntry = { name: string; dizziness: number; void: number; reveal: number };
const countS23 = (page: Page): Promise<Omit<DomEntry, 'name'>> =>
  page.evaluate(() => ({
    dizziness: document.querySelectorAll('[data-act="dizziness"]').length,
    void: document.querySelectorAll('[data-recap-void]').length,
    reveal: document.querySelectorAll('[data-action="reveal-recap"]').length,
  }));

/** S23: every rendered text under 15 px on the whole page (scrolled out of view included). */
const smallPhoneText = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const small: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = (n.textContent ?? '').trim();
      if (!text || !el || el.closest('script, style, noscript')) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none') continue;
      const size = parseFloat(cs.fontSize);
      if (size < 15) small.push(`${size}px ${text.slice(0, 30)}`);
    }
    return small;
  });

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
const layoutRecap: RecapLayoutEntry[] = [];
/** S17 fix round 2: every page of both recap games in every theme, measured like layout-recap.json. */
const recapEveryPage: (RecapLayoutEntry & { theme: string; game: string; page: number; pages: number })[] = [];
/** S17 fix round 2: the contrast of every visible text in the theme-C S17 shots (fix round 3: and God's night console). */
const contrastC: { name: string; low: { text: string; ratio: number; color: string; background: string; el?: string }[]; checked: number }[] = [];
const contrastA: { name: string; low: { text: string; ratio: number; color: string; background: string; el?: string }[]; checked: number }[] = [];
const contrastB: { name: string; low: { text: string; ratio: number; color: string; background: string; el?: string }[]; checked: number }[] = [];
/** S18: the reduced-motion shots, measured. */
const motionS18: MotionEntry[] = [];
/** S23: the reveal's markers per state, the phone texts under 15 px, and every page of the revealed laptop recap. */
const domS23: DomEntry[] = [];
const layoutS23: { name: string; viewport: { width: number; height: number }; small: string[] }[] = [];
const revealedEveryPage: (RecapLayoutEntry & { theme: string; game: string; page: number; pages: number })[] = [];
/** S24: the portrait frame's markers per state, and the phone texts under 15 px with the face's overflow. */
const domS24: ({ name: string } & Awaited<ReturnType<typeof measurePortrait>>)[] = [];
const layoutS24: { name: string; viewport: { width: number; height: number }; small: string[]; faceOut: string[]; scrollX: boolean; frame: [number, number] | null; imgBox: [number, number] | null }[] = [];
/** S25: God's list of paper cards: order, boxes, text size, sideways scroll and the names' contrast. */
const layoutS25: ({ name: string } & Awaited<ReturnType<typeof measureCardPick>> & { contrast: { checked: number; low: { text: string; ratio: number }[] } })[] = [];
/** S26: God's confirm button: its box, the label, the name on one line, sideways scroll and the label's contrast. */
const layoutS26: ({ name: string } & Awaited<ReturnType<typeof measureShot>> & { contrast: { checked: number; low: { text: string; ratio: number }[] } })[] = [];
/** S27: God's add-player and player sheets: boxes, names, button heights, small text and the sheet's contrast. */
const layoutS27: ({ name: string } & Awaited<ReturnType<typeof measureSheet>> & { contrast: Awaited<ReturnType<typeof measureContrast>> })[] = [];
const problems: string[] = [];
const browser = await chromium.launch();
try {
  for (const state of [...netcheckStates, ...godStates, ...nightStates, ...dayStates, ...playerStates, ...publicStates, ...themeAStates, ...themeCStates, ...recapStates, ...godNightStatesC, ...motionStates, ...revealStates, ...portraitStates, ...cardPickStates, ...confirmShotStates, ...removePlayerStates]) {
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
      // S24: the held card goes away when the screenshot is taken, so its measures are taken first.
      const early = isS24(state)
        ? {
            contrast: await measureContrastWhole(page),
            dom: await measurePortrait(page, state.view === 'god' ? '.show-card' : '[data-role-face]'),
            small: await smallInSurface(page, state.view === 'god' ? '.showrole' : '[data-role-card]'),
          }
        : null;
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(out, `${name}.png`) });
      texts.push({ view: state.view, size: state.size, state: state.state ?? null, texts: await collectText(page) });
      // S18 decision 7: the contrast of every theme-C shot, and of every reduced-motion shot.
      // S18 fix round 1: every shot is measured over the whole page; A and B go to contrast-a.json and contrast-b.json.
      const contrast = early?.contrast ?? (await measureContrastWhole(page));
      if (state.state?.endsWith('-c') || isGodNightC(state)) contrastC.push({ name, ...contrast });
      else if (state.state?.endsWith('-a')) contrastA.push({ name, ...contrast });
      else contrastB.push({ name, ...contrast });
      if (isMotionState(state)) {
        motionS18.push({ name, viewport: page.viewportSize() ?? { width: 0, height: 0 }, ...(await measureMotion(page)), low: contrast?.low ?? [] });
        console.log(`shot ${name}`);
        continue;
      }
      if (isS23Dom(state)) domS23.push({ name, ...(await countS23(page)) });
      if (early) {
        domS24.push({ name, ...early.dom });
        layoutS24.push({ name, viewport: page.viewportSize() ?? { width: 0, height: 0 }, small: early.small, faceOut: early.dom.faceOut, scrollX: early.dom.scrollX, frame: early.dom.frame, imgBox: early.dom.imgBox });
      }
      if (isS25(state)) {
        layoutS25.push({ name, ...(await measureCardPick(page)), contrast: { checked: contrast.checked, low: contrast.low.map((l) => ({ text: l.text, ratio: l.ratio })) } });
      }
      if (isS26(state)) layoutS26.push({ name, ...(await measureShot(page)), contrast: await measureContrast(page, '[data-action="next"]') });
      if (isS27(state)) layoutS27.push({ name, ...(await measureSheet(page)), contrast: await measureContrast(page, '.sheet') });
      if (isS23Phone(state)) layoutS23.push({ name, viewport: page.viewportSize() ?? { width: 0, height: 0 }, small: await smallPhoneText(page) });
      if (isRecapLayout(state)) layoutRecap.push({ name, viewport: page.viewportSize() ?? { width: 0, height: 0 }, ...(await measureRecap(page)) });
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
  // S17 fix round 2: every page of both recap games in every theme.
  if (!process.env.SHOTS_ONLY || new RegExp(process.env.SHOTS_ONLY).test('public-tv-recap')) {
    for (const run of everyRecapPage) {
      const { ctx, close } = await createCtx(browser, external);
      try {
        const page = await run.open(ctx);
        const pages = Number(await page.locator('[data-recap-page]').getAttribute('data-pages'));
        for (let n = 1; n <= pages; n++) {
          await page.waitForSelector(`[data-recap-page][data-page="${n}"]`);
          recapEveryPage.push({ theme: run.theme, game: run.game, page: n, pages, name: `public-tv-recap-${run.game}-${run.theme}-p${n}`, viewport: page.viewportSize() ?? { width: 0, height: 0 }, ...(await measureRecap(page)) });
          await page.keyboard.press('ArrowLeft');
        }
        console.log(`pages ${run.game}-${run.theme}: ${pages}`);
      } catch (e) {
        problems.push(`recap pages ${run.game}-${run.theme}: ${(e as Error).message}`);
      } finally {
        await close();
      }
    }
  }
  // S23: every page of the revealed recap of endRecap in every theme.
  if (!process.env.SHOTS_ONLY || new RegExp(process.env.SHOTS_ONLY).test('public-tv-recap-revealed')) {
    for (const run of everyRevealedPage) {
      const { ctx, close } = await createCtx(browser, external);
      try {
        const page = await run.open(ctx);
        const pages = Number(await page.locator('[data-recap-page]').getAttribute('data-pages'));
        for (let n = 1; n <= pages; n++) {
          await page.waitForSelector(`[data-recap-page][data-page="${n}"]`);
          revealedEveryPage.push({ theme: run.theme, game: 'endRecap', page: n, pages, name: `public-tv-recap-revealed-${run.theme}-p${n}`, viewport: page.viewportSize() ?? { width: 0, height: 0 }, ...(await measureRecap(page)) });
          await page.keyboard.press('ArrowLeft');
        }
        console.log(`revealed pages ${run.theme}: ${pages}`);
      } catch (e) {
        problems.push(`revealed recap pages ${run.theme}: ${(e as Error).message}`);
      } finally {
        await close();
      }
    }
  }
} finally {
  await browser.close();
}

writeFileSync(path.join(out, 'visible-text.json'), JSON.stringify(texts, null, 2));
writeFileSync(path.join(out, 'layout-a.json'), JSON.stringify(layout, null, 2));
writeFileSync(path.join(out, 'layout-c.json'), JSON.stringify(layoutC, null, 2));
writeFileSync(path.join(out, 'layout-b.json'), JSON.stringify(layoutB, null, 2));
writeFileSync(path.join(out, 'layout-recap.json'), JSON.stringify(layoutRecap, null, 2));
writeFileSync(path.join(out, 'layout-recap-pages.json'), JSON.stringify(recapEveryPage, null, 2));
writeFileSync(path.join(out, 'motion-s18.json'), JSON.stringify(motionS18, null, 2));
writeFileSync(path.join(out, 'contrast-c.json'), JSON.stringify(contrastC, null, 2));
writeFileSync(path.join(out, 'contrast-a.json'), JSON.stringify(contrastA, null, 2));
writeFileSync(path.join(out, 'contrast-b.json'), JSON.stringify(contrastB, null, 2));
writeFileSync(path.join(out, 'dom-s23.json'), JSON.stringify(domS23, null, 2));
writeFileSync(path.join(out, 'dom-s24.json'), JSON.stringify(domS24, null, 2));
writeFileSync(path.join(out, 'layout-s24.json'), JSON.stringify(layoutS24, null, 2));
writeFileSync(path.join(out, 'layout-s25.json'), JSON.stringify(layoutS25, null, 2));
writeFileSync(path.join(out, 'layout-s26.json'), JSON.stringify(layoutS26, null, 2));
writeFileSync(path.join(out, 'layout-s27.json'), JSON.stringify(layoutS27, null, 2));
writeFileSync(path.join(out, 'layout-s23.json'), JSON.stringify(layoutS23, null, 2));
writeFileSync(path.join(out, 'layout-recap-pages-revealed.json'), JSON.stringify(revealedEveryPage, null, 2));
writeFileSync(path.join(out, 'external-requests.json'), JSON.stringify([...new Set(external)], null, 2));
if (problems.length) {
  for (const p of problems) console.error(`shots: ${p}`);
  process.exit(1);
}
console.log(`shots: ${texts.length} images in ${out}`);
