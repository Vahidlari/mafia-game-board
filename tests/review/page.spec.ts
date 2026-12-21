// The review page, opened from disk (S21). Needs the folder that `npm run review` made (build/review).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import type { RunJson } from './stages.ts';

const OUT = path.resolve(process.env.REVIEW_OUT ?? 'build/review');
const label = JSON.parse(readFileSync('content/review.json', 'utf8')) as Record<string, unknown> & {
  stages: Record<string, { label_fa: string; hint_fa: string }>;
  exportOk_fa: string;
  exportNote_fa: string;
};
const faJson = JSON.parse(readFileSync('src/client/fa.json', 'utf8')) as { theme: Record<string, string> };

const themes = (): string[] => (existsSync(OUT) ? readdirSync(OUT).filter((d) => existsSync(path.join(OUT, d, 'run.json'))).sort() : []);
const runOf = (theme: string): RunJson => JSON.parse(readFileSync(path.join(OUT, theme, 'run.json'), 'utf8')) as RunJson;
// A Persian note written with escapes, so that no Persian letter sits in this file.
const NOTE = '\u06cc\u0647 \u0646\u06a9\u062a\u0647\u0670 \u0622\u0632\u0645\u0627\u06cc\u0634\u06cc';
const url = `file://${OUT}/index.html`;

async function open(page: Page): Promise<void> {
  expect(existsSync(path.join(OUT, 'index.html')), `${OUT}/index.html exists (run npm run review)`).toBe(true);
  await page.goto(url);
  await expect(page.locator('[data-theme-section]').first()).toBeVisible();
}

test('the review page opens from disk with nothing loaded from outside its folder and every clip plays @page', async ({ page, context }) => {
  test.setTimeout(240_000);
  const outside: string[] = [];
  await context.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith('file:')) return route.continue();
    outside.push(u);
    return route.abort();
  });
  await open(page);
  expect(themes().length).toBeGreaterThan(0);
  const videos = page.locator('video');
  const count = await videos.count();
  expect(count).toBe(themes().length * 4);
  for (let i = 0; i < count; i++) {
    const v = videos.nth(i);
    await v.scrollIntoViewIfNeeded();
    const state = await v.evaluate(async (el: HTMLVideoElement) => {
      el.muted = true;
      await el.play();
      await new Promise((r) => setTimeout(r, 1500));
      const out = { t: el.currentTime, duration: el.duration, error: el.error ? el.error.code : null };
      el.pause();
      return out;
    });
    expect(state.error, `video ${i} error`).toBeNull();
    expect(state.t, `video ${i} currentTime`).toBeGreaterThan(0.5);
    expect(Number.isFinite(state.duration), `video ${i} duration finite`).toBe(true);
    expect(state.duration, `video ${i} duration`).toBeLessThanOrEqual(360);
  }
  const broken = await page.evaluate(async () => {
    const bad: string[] = [];
    for (const img of Array.from(document.images)) {
      img.loading = 'eager';
      if (!img.complete) await new Promise((r) => { img.onload = r; img.onerror = r; setTimeout(r, 8000); });
      if (img.naturalWidth <= 0) bad.push(img.getAttribute('src') ?? '?');
    }
    return { bad, n: document.images.length };
  });
  expect(broken.n).toBeGreaterThan(0);
  expect(broken.bad).toEqual([]);
  expect(outside).toEqual([]);
});

test('a tick and a note survive a reload and the export lists them by theme and stage in Persian @page', async ({ page }) => {
  await open(page);
  const theme = themes()[0];
  const section = () => page.locator(`[data-theme-section="${theme}"]`);
  const stage = () => section().locator('[data-stage="turn"]');
  await stage().locator('[data-ok]').click();
  await stage().locator('textarea[data-note]').fill(NOTE);
  await page.reload();
  await expect(stage().locator('[data-ok]')).toBeChecked();
  await expect(stage().locator('textarea[data-note]')).toHaveValue(NOTE);
  await page.locator('[data-export]').click();
  const text = await page.locator('[data-export-text]').inputValue();
  expect(text).toContain(faJson.theme[theme]);
  expect(text).toContain(label.stages.turn.label_fa);
  expect(text).toContain(label.exportOk_fa);
  expect(text).toContain(label.exportNote_fa.replace('{note}', NOTE));
  expect(text).not.toContain(label.stages.lobby.label_fa);
  expect(/[A-Za-z]/.test(text.replace(/\{\w+\}/g, '')), 'no Latin letters in the export').toBe(false);
});

test('"play from here" moves every clip of the theme to that stage @page', async ({ page }) => {
  await open(page);
  const theme = themes()[0];
  const run = runOf(theme);
  const at = run.stages.find((s) => s.id === 'tally');
  expect(at).toBeDefined();
  await page.locator(`[data-theme-section="${theme}"] [data-stage="tally"] [data-from-here]`).click();
  await page.waitForTimeout(400);
  const times = await page.locator(`[data-theme-section="${theme}"] video`).evaluateAll((els) => els.map((el) => (el as HTMLVideoElement).currentTime));
  expect(times).toHaveLength(4);
  for (const [i, s] of run.screens.entries()) {
    const want = ((at?.atMs ?? 0) - s.startMs) / 1000;
    expect(Math.abs(times[i] - want), `clip ${s.id}: ${times[i]} vs ${want}`).toBeLessThan(2.2);
  }
});
