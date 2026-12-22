// Helpers for the night-shot tests (S26): a first night, and one whose players all have 12-character names.
import type { Page } from '@playwright/test';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, type NodeGod } from './fixtures.ts';
import { byRole, gameOf, nameOf, onStep, TWELVE, walk } from './s11-helpers.ts';

/** The longest names the app accepts: Persian, wide Latin and wide Persian letters. */
export const LONG_NAMES = [
  'WWWWWWWWWWWW',
  'سسسسسسسسسسسس',
  'محمدرضاپوریا',
  ...[...'بتجدرزشصطعف'].slice(0, 9).map((c) => `محمدرضاپوری${c}`),
];

/** The roles by seat: the first three players (the widest names) are citizens, so the mafia can shoot them. */
export const SEAT_ROLES = ['doctor', 'detective', 'professional', ...TWELVE.filter((r) => !['doctor', 'detective', 'professional'].includes(r))];

/** Night 1 of twelve players with these names (paper cards, so the seats' roles are fixed), on the mafia step. */
export async function namedNight(node: NodeGod, names: string[], theme: 'a' | 'b' | 'c', patch: Record<string, unknown> = {}): Promise<string[]> {
  await node.send('createGame', { theme });
  for (const name of names) await node.send('addPlayer', { newProfile: { name, avatar: null } });
  const ids = gameOf(node).players.map((p) => p.id);
  await node.send('changeSettings', { patch: { roleList: TWELVE, dealing: 'manual', firstNight: 'full', ...patch } });
  await node.send('setSeats', { order: ids });
  await node.send('confirmSetup');
  await node.send('deal');
  await node.send('startNight');
  for (const [i, roleId] of SEAT_ROLES.entries()) await node.send('registerRole', { playerId: ids[i], roleId });
  await walk(node, {}, 'mafia');
  return ids;
}

/** Ends a `namedNight` game: the night is closed, the four mafia-side seats are put out by God, End game. */
export async function endByMafiaOut(node: NodeGod, ids: string[]): Promise<void> {
  await walk(node);
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: 1 });
  for (const [i, role] of SEAT_ROLES.entries()) {
    if (['godfather', 'drLecter', 'joker', 'simpleMafia'].includes(role)) await node.send('eliminate', { playerId: ids[i], cause: 'other' });
  }
  await node.send('endGame');
}

/** Two Simple citizens: the shot kills either of them. */
export const citizens = (node: NodeGod) => [byRole(node, 'simpleCitizen', 0), byRole(node, 'simpleCitizen', 1)];

export const button = (page: Page) => page.locator('[data-action="next"]');
export const tile = (page: Page, id: string) => page.locator(`[data-tile="${id}"]`);

export const shotText = (node: NodeGod, id: string) => t('god.night.confirmShot', { name: nameOf(node, id) });

/** Still on the mafia step (step 0) after more than the 1.2 s of fast mode. */
export async function staysOnMafia(page: Page, node: NodeGod): Promise<void> {
  await page.waitForTimeout(2000);
  await onStep(page, 'mafia');
  expect(gameOf(node).night?.cursor).toBe(0);
}
