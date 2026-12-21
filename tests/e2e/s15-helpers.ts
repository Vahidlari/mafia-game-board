// Helpers for the theme A tests (S15): the S14 games with the theme changed to A before dealing.
import type { Page } from '@playwright/test';
import { expect, type NodeGod } from './fixtures.ts';
import { longDay, toDay } from './s14-helpers.ts';

export * from './s14-helpers.ts';

export const AMBER = 'rgb(240, 166, 70)';
export const BLOOD = 'rgb(200, 50, 60)';

/** `toDay` with the game's theme set to A before dealing (the phones and the laptop opened by `beforeDeal` see A). */
export function toDayA(node: NodeGod, n: number, roleList: string[], patch: Record<string, unknown> = {}, startSeat = 1, beforeDeal?: (ids: string[]) => Promise<void>): Promise<string[]> {
  return toDay(node, n, roleList, patch, startSeat, async (ids) => {
    await node.send('changeTheme', { theme: 'a' });
    await beforeDeal?.(ids);
  });
}

export function longDayA(node: NodeGod, check: () => Promise<void>, beforeDeal?: (ids: string[]) => Promise<void>): Promise<void> {
  return longDay(node, check, async (ids) => {
    await node.send('changeTheme', { theme: 'a' });
    await beforeDeal?.(ids);
  });
}

/** The stroke colour of theme A's ring bar. */
export const barColourA = (page: Page): Promise<string> => page.locator('[data-ring] .a-ring__bar').evaluate((el) => getComputedStyle(el).stroke);

/** The page is drawn by theme A: its html theme, every screen inside a layout-a root, and no `b-` class outside reused parts. */
export async function drawnByA(page: Page, what: string): Promise<void> {
  await expect(page.locator('html'), `${what}: html theme`).toHaveAttribute('data-theme', 'a');
  const found = await page.evaluate(() => {
    const screens = [...document.querySelectorAll('[data-screen]')];
    const loose = screens.filter((s) => !s.closest('[data-layout="a"]')).map((s) => s.getAttribute('data-screen'));
    const b = [...document.querySelectorAll('[class]')]
      .filter((el) => !el.closest('[data-reused]') && [...el.classList].some((c) => c.startsWith('b-')))
      .map((el) => el.getAttribute('class'));
    return { screens: screens.length, loose, b };
  });
  expect(found.screens, `${what}: a screen is shown`).toBeGreaterThan(0);
  expect(found.loose, `${what}: screens outside layout a`).toEqual([]);
  expect(found.b, `${what}: b- classes`).toEqual([]);
}

/** Names of the properties that the running animations of the page move, by their keyframes. */
export const animatedProperties = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const props = new Set<string>();
    for (const a of document.getAnimations()) {
      const effect = a.effect as KeyframeEffect | null;
      for (const k of effect?.getKeyframes() ?? []) for (const key of Object.keys(k)) if (!['offset', 'easing', 'composite', 'computedOffset'].includes(key)) props.add(key);
    }
    return [...props];
  });

export const MOVES = ['transform', 'translate', 'rotate', 'scale', 'offsetDistance', 'insetInlineStart', 'insetBlockStart', 'left', 'top'];
