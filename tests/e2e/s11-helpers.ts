// Helpers shared by the night and morning tests (S11).
import type { Page } from '@playwright/test';
import type { GodView } from '../../src/views/index.ts';
import { expect, type NodeGod } from './fixtures.ts';
import { seated } from './s10-helpers.ts';

/** Seat order is p order; dealing is automatic and random, so tests find players by role in God's view. */
export const TWELVE = ['godfather', 'drLecter', 'joker', 'simpleMafia', 'doctor', 'detective', 'professional', 'dieHard', 'psychiatrist', 'seller'];

export const gameOf = (node: NodeGod) => {
  const g = (node.view() as GodView).game;
  if (!g) throw new Error('no game');
  return g;
};

/** The k-th (from 0) player holding a role. */
export function byRole(node: NodeGod, role: string, k = 0): string {
  const hits = gameOf(node).players.filter((p) => p.role === role);
  if (!hits[k]) throw new Error(`no ${role} #${k}`);
  return hits[k].id;
}

export const nameOf = (node: NodeGod, id: string) => gameOf(node).players.find((p) => p.id === id)?.name as string;

/** Night 1 (a full first night), step 0, automatic dealing. */
export async function firstNight(node: NodeGod, roleList: string[] = TWELVE, n = 12, patch: Record<string, unknown> = {}): Promise<string[]> {
  const ids = await seated(node, n, { roleList, firstNight: 'full', ...patch });
  await node.send('deal');
  await node.send('startNight');
  return ids;
}

/** The script slot of the current step: a role id, `mafia`, `card`, `introMafia` or `introRole`. */
export function slotNow(node: NodeGod): string | null {
  const night = gameOf(node).night;
  const s = night?.steps[night.cursor];
  if (!s) return null;
  return s.kind === 'role' ? s.roleId : s.kind;
}

export type Inputs = Record<string, string | 'use' | null>;

/** Walks the started night over the Node God, setting the given inputs; stops on `until` if given. */
export async function walk(node: NodeGod, inputs: Inputs = {}, until?: string): Promise<void> {
  for (;;) {
    const slot = slotNow(node);
    if (slot === null || slot === until) return;
    const x = inputs[slot];
    if (x !== undefined) {
      const step = `${gameOf(node).night?.cursor}:${slot}`;
      await node.send('setNightInput', { step, choice: x === 'use' ? { target: null, option: 'use' } : { target: x } });
    }
    await node.send('advanceStep');
  }
}

export const stepBox = (page: Page) => page.locator('[data-screen="night-step"]');

/** Waits until the console shows the step of this slot. */
export async function onStep(page: Page, slot: string): Promise<void> {
  await expect(stepBox(page)).toHaveAttribute('data-step', new RegExp(`:${slot}$`));
}

export const next = (page: Page) => page.locator('[data-action="next"]').click();

/** On the step of `slot`: taps the target (or option) and then Next. */
export async function playStep(page: Page, slot: string, target?: string | 'use' | 'none'): Promise<void> {
  await onStep(page, slot);
  if (target === 'use') await page.locator('[data-option="use"]').click();
  else if (target) await page.locator(`[data-tile="${target}"]`).click();
  const step = (await stepBox(page).getAttribute('data-step')) as string;
  await next(page);
  await expect(page.locator(`[data-screen="night-step"][data-step="${step}"]`)).toHaveCount(0);
}

/** Records the view frames a page receives on its socket. */
export function recordViews(page: Page, into: string[]): void {
  page.on('websocket', (ws) =>
    ws.on('framereceived', (f) => {
      const text = String(f.payload);
      if ((JSON.parse(text) as { frame?: string }).frame === 'view') into.push(text);
    }),
  );
}

export async function hold(page: Page, selector: string, ms: number): Promise<void> {
  await page.locator(selector).hover();
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}

/** Elements whose text, background or border colour is pure white. */
export const whiteElements = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const white = 'rgb(255, 255, 255)';
    const out: string[] = [];
    for (const el of [document.documentElement, document.body, ...document.body.querySelectorAll('*')]) {
      const s = getComputedStyle(el);
      const bad = [s.color, s.backgroundColor, s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor];
      if (bad.includes(white)) out.push(`${el.tagName} ${el.getAttribute('class') ?? ''}`);
    }
    return out;
  });
