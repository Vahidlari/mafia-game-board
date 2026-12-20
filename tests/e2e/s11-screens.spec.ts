// S11 screen review fixes: what must be readable across the room and within reach of God's thumb.
import type { Page } from '@playwright/test';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, fullHeight, test } from './fixtures.ts';
import { byRole, firstNight, onStep, walk } from './s11-helpers.ts';

test.use({ room: 'game' });

/** Tiles whose box is not wholly inside the unscrolled step area. */
const hiddenTiles = (page: Page) =>
  page.evaluate(() => {
    const scroll = document.querySelector('.night-step') as HTMLElement;
    scroll.scrollTop = 0;
    const box = scroll.getBoundingClientRect();
    return [...scroll.querySelectorAll('.tile')].filter((el) => el.getBoundingClientRect().bottom > box.bottom + 0.5).map((el) => el.textContent);
  });

const insideViewport = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight;
  });

test('[UX6] every night target fits a 390 px phone without scrolling; the overview button sits beside Next and its sheet shows its last button @S11', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  await fullHeight(god);
  const node = await nodeGod(god);
  await firstNight(node);
  await onStep(god, 'mafia');
  await god.locator(`[data-tile="${byRole(node, 'dieHard')}"]`).click();
  await expect(god.locator('[data-hint]')).toBeVisible();
  await expect(god.locator('.undo-toast')).toBeVisible();
  expect(await hiddenTiles(god)).toEqual([]);
  const overview = (await god.locator('[data-action="overview"]').boundingBox()) as { y: number };
  const next = (await god.locator('[data-action="next"]').boundingBox()) as { y: number; height: number };
  expect(overview.y).toBeGreaterThanOrEqual(next.y - 1);
  expect(overview.y).toBeLessThan(next.y + next.height);
  await god.locator('[data-action="overview"]').click();
  await expect(god.locator('[data-sheet="overview"]')).toBeVisible();
  // The slide-in takes 200 ms.
  await god.waitForTimeout(400);
  expect(await insideViewport(god, '.sheet__cancel')).toBe(true);
});

test('[UX6] a finished step has its own dot colour; the resolution ribbon names the night result and its lines show they flip @S11', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node);
  await walk(node, { mafia: byRole(node, 'dieHard') }, 'joker');
  await onStep(god, 'joker');
  const colour = (selector: string) => god.locator(selector).first().evaluate((el) => getComputedStyle(el).backgroundColor);
  const done = await colour('.ribbon__dots i[data-state="done"]');
  expect(done).not.toBe(await colour('.ribbon__dots i:not([data-state])'));
  expect(done).not.toBe(await colour('.ribbon__dots i[data-state="now"]'));
  await walk(node);
  await expect(god.locator('[data-screen="resolution"]')).toBeVisible();
  await expect(god.locator('.ribbon')).toContainText(t('god.resolve.title'));
  const tappable = await god.locator('button.line').count();
  expect(tappable).toBeGreaterThan(0);
  await expect(god.locator('button.line .line__flip')).toHaveCount(tappable);
  await expect(god.locator('div.line .line__flip')).toHaveCount(0);
});

test('[UX5] log rows of the same kind are told apart by step number @S11', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node);
  await walk(node, {}, 'doctor');
  await onStep(god, 'doctor');
  await god.locator('.menu-btn').click();
  await god.locator('[data-action="log"]').click();
  const rows = god.locator('[data-sheet="log"] li', { hasText: t('god.event.NightStepAdvanced') });
  await expect(rows.first()).toBeVisible();
  const texts = await rows.locator('.log__label').allTextContents();
  expect(texts.length).toBeGreaterThan(1);
  expect(new Set(texts).size).toBe(texts.length);
});

test('[UX3] the morning reads across the room: large names, a readable table, the inquiry inside its arch @S11', async ({ godConsole, nodeGod, device }) => {
  const screen = await device('/screen');
  await screen.setViewportSize({ width: 1280, height: 720 });
  const node = await nodeGod(await godConsole());
  await firstNight(node);
  const bought = byRole(node, 'professional');
  await walk(node, { mafia: byRole(node, 'doctor'), psychiatrist: byRole(node, 'joker'), seller: bought, dieHard: 'use' });
  await node.send('confirmNight');
  for (const item of ['end', 'dead', 'silenced', 'bought', 'inquiry']) await node.send('publishMorningItem', { item });
  await expect(screen.locator('[data-item="inquiry"]')).toBeVisible();
  await screen.waitForTimeout(3200);
  const sizes = (selector: string) => screen.locator(selector).evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).fontSize)));
  const atLeast = async (selector: string, px: number) => {
    const found = await sizes(selector);
    expect(found.length).toBeGreaterThan(0);
    expect(Math.min(...found)).toBeGreaterThanOrEqual(px);
  };
  await atLeast('[data-item="dead"] bdi', 64);
  await atLeast('[data-item="dead"] .b-news__text', 28);
  await atLeast('.b-strip li bdi', 20);
  await atLeast('.b-strip .b-seat__n', 20);
  await atLeast('[data-inquiry] .emblem__name', 24);
  expect(await screen.locator('[data-inquiry] .emblem__name').first().evaluate((el) => getComputedStyle(el).fontFamily)).toContain('Vazirmatn');
  // The heading's corners are inside the rounded top of its card.
  const outside = await screen.locator('[data-item="inquiry"]').evaluate((card) => {
    const c = card.getBoundingClientRect();
    const radius = Math.min(parseFloat(getComputedStyle(card).borderTopLeftRadius), c.width / 2);
    const range = document.createRange();
    range.selectNodeContents(card.querySelector('.b-news__text') as Element);
    return [...range.getClientRects()].some((r) =>
      [r.left - c.left, c.right - r.right].some((dx) => {
        const dy = r.top + r.height / 4 - c.top;
        return dx < radius && dy < radius && Math.hypot(radius - dx, radius - dy) > radius;
      }),
    );
  });
  expect(outside).toBe(false);
  // A dark backing keeps the table clear of the sun, and the whole morning fits the screen.
  expect(await screen.locator('.b-strip').evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  expect(await screen.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(720);
});
