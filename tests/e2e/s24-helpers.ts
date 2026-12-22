// Helpers for the portrait tests (S24): a request log for role portraits, the built portrait files, and a dealt game
// whose roles are known.
import { readdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { ROLE_IDS } from '../../src/engine/ids.ts';
import { expect, type NodeGod } from './fixtures.ts';
import { gameOf } from './s11-helpers.ts';
import { seated } from './s10-helpers.ts';

export { expect };
export { phoneOf, press } from './s10-helpers.ts';
export { finish } from './s18-helpers.ts';
export { byRole, gameOf, SMALL, toDay } from './s14-helpers.ts';

export type Theme = 'a' | 'b' | 'c';
export const THEMES: Theme[] = ['a', 'b', 'c'];

/** The built portrait files; exactly one per role id, so the request filter can never be empty. */
export function builtPortraits(): Record<string, string> {
  const files = readdirSync('dist/assets').filter((f) => f.endsWith('.webp'));
  const byRole: Record<string, string> = {};
  for (const id of ROLE_IDS) {
    const hits = files.filter((f) => f.startsWith(`${id}-`));
    expect(hits, `built portrait of ${id}`).toHaveLength(1);
    byRole[id] = hits[0];
  }
  expect(files, 'built .webp files').toHaveLength(ROLE_IDS.length);
  return byRole;
}

/** Starts logging the portrait requests of a page; call before `goto`. The log holds the role id of each request. */
export function portraitLog(page: Page): string[] {
  const log: string[] = [];
  page.on('request', (r) => {
    const p = new URL(r.url()).pathname;
    if (/^\/assets\/[^/]+\.webp$/.test(p)) log.push(p.slice('/assets/'.length).split('-')[0]);
  });
  return log;
}

/** An init that logs portrait requests into `into`; for `phoneOf` and `device`. */
export const logging = (into: { log: string[] }) => async (page: Page) => {
  into.log = portraitLog(page);
};

export const roleOfPlayer = (node: NodeGod, id: string): string => gameOf(node).players.find((p) => p.id === id)?.role as string;

/** A lobby of `n` players with this role list (and settings), dealt in theme `theme` when `deal` is true. */
export async function dealtGame(node: NodeGod, theme: Theme, n: number, roleList: string[], deal = true, patch: Record<string, unknown> = {}): Promise<string[]> {
  const ids = await seated(node, n, { roleList, ...patch });
  await node.send('changeTheme', { theme });
  if (deal) await node.send('deal');
  return ids;
}

/** The id of the first player holding `role`. */
export const holderOf = (node: NodeGod, role: string): string => {
  const p = gameOf(node).players.find((x) => x.role === role);
  if (!p) throw new Error(`no ${role}`);
  return p.id;
};

/** Holds the phone's role card (hover and press). */
export async function holdCard(page: Page): Promise<void> {
  await page.locator('[data-role-card]').hover();
  await page.mouse.down();
}
