import { toFaDigits } from '../../src/client/shared/format.ts';
import { expect, test } from './fixtures.ts';

test('[UX9] the code box shows Persian digits and still pairs with the Latin code @S2', async ({ device, srv }) => {
  const god = await device('/god');
  const input = god.locator('input#pair-code');
  await input.fill(srv.code());
  await expect(input).toHaveValue(toFaDigits(srv.code()));
  await god.locator('button[type=submit]').click();
  await expect(god.locator('[data-view="netcheck"]')).toBeVisible();
});

test('[UX10] public screen text is at least 20 px at 1280x720 and the arch fills the height @S2', async ({ browser, srv }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  await page.goto(`${srv.url}/screen`);
  await expect(page.locator('[data-view="netcheck"]')).toBeVisible();
  const small = await page.evaluate(() => {
    const out: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || !(n.textContent ?? '').trim()) continue;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 20) out.push(`${size}px ${(n.textContent ?? '').trim()}`);
    }
    return out;
  });
  expect(small).toEqual([]);
  const arch = await page.locator('.timer__arch').boundingBox();
  expect(arch?.height ?? 0).toBeGreaterThanOrEqual(720 * 0.55);
  await context.close();
});

test('[UX10] theme c loads Markazi Text and theme a loads Lalezar @S2', async ({ device }) => {
  const page = await device('/screen');
  await expect(page.locator('[data-view="netcheck"]')).toBeVisible();
  for (const [theme, family] of [['c', 'Markazi'], ['a', 'Lalezar']] as const) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() => page.evaluate((f) => [...document.fonts].some((x) => x.family.includes(f) && x.status === 'loaded'), family))
      .toBe(true);
  }
});

test('[UX10] the God action bar stays on screen with a request card and the hint @S2', async ({ device, pairedGod }) => {
  const god = await pairedGod();
  await god.locator('.btn--primary').click();
  await expect(god.locator('[data-remaining-ms]')).toBeVisible();
  const second = await device('/god');
  await second.locator('.pair-ask button').click();
  await expect(god.locator('.request')).toBeVisible();
  const box = await god.locator('.btn--primary').boundingBox();
  const view = god.viewportSize();
  expect(box).not.toBeNull();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual((view?.height ?? 0) - 8);
  const extend = await god.locator('.god-actions .btn:not(.btn--primary)').boundingBox();
  expect((extend?.y ?? 0) + (extend?.height ?? 0)).toBeLessThanOrEqual(view?.height ?? 0);
  const allow = await god.locator('.btn--allow').boundingBox();
  expect(allow?.y ?? 9999).toBeLessThan(view?.height ?? 0);
});
