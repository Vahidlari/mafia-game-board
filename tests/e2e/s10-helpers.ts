// Helpers shared by the player and public tests (S10).
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, type NodeGod, type Srv } from './fixtures.ts';

export const roles = JSON.parse(readFileSync('content/roles.json', 'utf8')) as Record<
  string,
  { name_fa: string; card_fa: string; reference_fa: string[]; example_fa: string }
>;
export const ROLE_NAMES = Object.values(roles).map((r) => r.name_fa);
export const glossary = JSON.parse(readFileSync('content/glossary.json', 'utf8')) as Record<string, { term_fa: string; definition_fa: string }>;

export type Device = (path: string, init?: (page: Page) => Promise<void>) => Promise<Page>;

/** A seated and confirmed lobby of `n` phoneless players. */
export async function seated(node: NodeGod, n: number, patch: Record<string, unknown> = {}): Promise<string[]> {
  await node.send('createGame', { theme: 'b' });
  const ids = await node.addPlayers(n);
  if (Object.keys(patch).length) await node.send('changeSettings', { patch });
  await node.send('setSeats', { order: ids });
  await node.send('confirmSetup');
  return ids;
}

export const playerOf = (node: NodeGod, id: string) => {
  const p = node.view().game?.players.find((x) => x.id === id);
  if (!p) throw new Error(`no player ${id}`);
  return p;
};

/** A phone page that already holds this player's token. */
export async function phoneOf(device: Device, srv: Srv, playerId: string, init?: (page: Page) => Promise<void>): Promise<Page> {
  const token = srv.server.issuePlayerToken(playerId);
  return device('/', async (page) => {
    await page.addInitScript((x) => localStorage.setItem('mafia.token.player', x), token);
    if (init) await init(page);
  });
}

/** Records every text the page ever holds. */
export async function recordText(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { seen: string[] }).seen = seen;
    new MutationObserver(() => seen.push(document.body?.textContent ?? '')).observe(document, { subtree: true, childList: true, characterData: true });
  });
}
export const seenText = (page: Page) => page.evaluate(() => (window as unknown as { seen: string[] }).seen.join('\n'));

/** Collects every frame the page sends on its socket. */
export function recordFrames(page: Page, into: string[]): void {
  page.on('websocket', (ws) => ws.on('framesent', (f) => into.push(String(f.payload))));
}

export async function press(page: Page, selector: string): Promise<void> {
  await page.locator(selector).hover();
  await page.mouse.down();
}

/** Joins as a new player through the phone's own screens. */
export async function joinNew(page: Page, name: string): Promise<void> {
  await page.locator('[data-action="new-player"]').click();
  await page.locator('input#new-player-name').fill(name);
  await page.locator('[data-action="go"]').click();
}

export async function toLobby(page: Page): Promise<void> {
  await expect(page.locator('[data-screen="lobby"]')).toBeVisible();
}

/** A 1400x900 PNG made on a canvas in the page. */
export const bigPng = async (page: Page): Promise<Buffer> =>
  Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 1400;
      c.height = 900;
      const g = c.getContext('2d') as CanvasRenderingContext2D;
      g.fillStyle = '#36c2b7';
      g.fillRect(0, 0, 1400, 900);
      g.fillStyle = '#dcbb67';
      g.fillRect(300, 200, 700, 500);
      return c.toDataURL('image/png').split(',')[1];
    }),
    'base64',
  );
