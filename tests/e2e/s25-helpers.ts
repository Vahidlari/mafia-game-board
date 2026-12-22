// Helpers for the paper last-move cards (S25): a game dealt with paper cards and brought to a day, and God's card list.
import type { Page } from '@playwright/test';
import { todaysDraw } from '../../src/engine/index.ts';
import type { NodeGod } from './fixtures.ts';
import { seated } from './s10-helpers.ts';
import { gameOf, walk } from './s11-helpers.ts';
import { vote } from './s13-helpers.ts';

export const SMALL = ['godfather', 'doctor', 'detective'];

/**
 * A game dealt with paper cards: `roleList[i]` registered on seat i + 1, everyone else a Simple citizen, the
 * introduction night walked and day 1 started from seat 1. Returns the ids in seat order.
 */
export async function toDayManual(node: NodeGod, n: number, roleList: string[], patch: Record<string, unknown> = {}): Promise<string[]> {
  const ids = await seated(node, n, { roleList, dealing: 'manual', ...patch });
  await node.send('deal');
  await node.send('startNight');
  for (const [i, roleId] of roleList.entries()) await node.send('registerRole', { playerId: ids[i], roleId });
  await walk(node);
  await node.send('startDay', { startSeat: 1 });
  return ids;
}

/** The day's votes put this player out. */
export async function voteOut(node: NodeGod, id: string): Promise<void> {
  await vote(node, 'accusation', { [id]: 'need' });
  await vote(node, 'elimination', { [id]: 'need' });
}

/** The night without any input, and the next day. */
export async function quietNight(node: NodeGod): Promise<void> {
  await walk(node);
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: 1 });
}

export const drawOf = (node: NodeGod) => todaysDraw(gameOf(node));

/** The card ids God is offered, in the order shown. */
export const offered = (god: Page): Promise<(string | null)[]> =>
  god.locator('[data-card-picker] [data-card-pick]').evaluateAll((els) => els.map((e) => e.getAttribute('data-card-pick')));
