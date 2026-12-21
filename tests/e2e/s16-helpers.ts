// Helpers for the theme C tests (S16): the S14 games with the theme changed to C before dealing.
import type { Page } from '@playwright/test';
import { expect, type NodeGod } from './fixtures.ts';
import { longDay, toDay } from './s14-helpers.ts';

export * from './s14-helpers.ts';

/** Ink `#1f1c17` and stamp red `#b3261e`, as the browser computes them. */
export const INK = 'rgb(31, 28, 23)';
export const STAMP = 'rgb(179, 38, 30)';

/** `toDay` with the game's theme set to C before dealing (the phones and the laptop opened by `beforeDeal` see C). */
export function toDayC(node: NodeGod, n: number, roleList: string[], patch: Record<string, unknown> = {}, startSeat = 1, beforeDeal?: (ids: string[]) => Promise<void>): Promise<string[]> {
  return toDay(node, n, roleList, patch, startSeat, async (ids) => {
    await node.send('changeTheme', { theme: 'c' });
    await beforeDeal?.(ids);
  });
}

export function longDayC(node: NodeGod, check: () => Promise<void>, beforeDeal?: (ids: string[]) => Promise<void>): Promise<void> {
  return longDay(node, check, async (ids) => {
    await node.send('changeTheme', { theme: 'c' });
    await beforeDeal?.(ids);
  });
}

/** The fuse of a page: the bar's width over the track's, and the bar's colour. */
export const fuseOf = (page: Page): Promise<{ ratio: number; colour: string; track: number; bar: number }> =>
  page.locator('[data-ring]').evaluate((ring) => {
    const bar = ring.querySelector('.c-fuse__bar') as HTMLElement;
    const track = ring.querySelector('.c-fuse__track') as HTMLElement;
    const b = bar.getBoundingClientRect().width;
    const w = track.getBoundingClientRect().width;
    return { ratio: b / w, colour: getComputedStyle(bar).backgroundColor, track: w, bar: b };
  });

/** The page is drawn by theme C: its html theme, every screen inside a layout-c root, and no `a-` or `b-` class outside reused parts. */
export async function drawnByC(page: Page, what: string): Promise<void> {
  await expect(page.locator('html'), `${what}: html theme`).toHaveAttribute('data-theme', 'c');
  const found = await page.evaluate(() => {
    const screens = [...document.querySelectorAll('[data-screen]')];
    const loose = screens.filter((s) => !s.closest('[data-layout="c"]')).map((s) => s.getAttribute('data-screen'));
    const other = [...document.querySelectorAll('[class]')]
      .filter((el) => !el.closest('[data-reused]') && [...el.classList].some((c) => c.startsWith('b-') || c.startsWith('a-')))
      .map((el) => el.getAttribute('class'));
    return { screens: screens.length, loose, other };
  });
  expect(found.screens, `${what}: a screen is shown`).toBeGreaterThan(0);
  expect(found.loose, `${what}: screens outside layout c`).toEqual([]);
  expect(found.other, `${what}: a- or b- classes`).toEqual([]);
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

export { measureC, type CBoxes } from '../shots/measureC.ts';
