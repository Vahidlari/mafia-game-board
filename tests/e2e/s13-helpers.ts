// Helpers shared by the day tests (S13): games brought to a day over the Node God, then driven by real commands.
import type { Page } from '@playwright/test';
import { dayTiles, thresholds, type Game } from '../../src/engine/index.ts';
import { expect, type NodeGod } from './fixtures.ts';
import { ROLE_NAMES, roles, seated } from './s10-helpers.ts';
import { byRole, gameOf, nameOf, TWELVE, walk } from './s11-helpers.ts';

export { byRole, gameOf, nameOf, TWELVE };

export const dayOf = (node: NodeGod) => {
  const day = gameOf(node).day;
  if (!day) throw new Error('no day');
  return day;
};

/** A seated, dealt game that has walked its introduction night and started day 1 from `startSeat`. */
export async function toDay(
  node: NodeGod,
  n: number,
  roleList: string[],
  patch: Record<string, unknown> = {},
  startSeat = 1,
  beforeDeal?: (ids: string[]) => Promise<void>,
): Promise<string[]> {
  const ids = await seated(node, n, { roleList, ...patch });
  if (beforeDeal) await beforeDeal(ids);
  await node.send('deal');
  await node.send('startNight');
  for (;;) {
    const night = gameOf(node).night;
    if (!night || night.cursor >= night.steps.length) break;
    await node.send('advanceStep');
  }
  await node.send('startDay', { startSeat });
  return ids;
}

/** The nth living player (from 0) in seat order who does not hold one of these roles. */
export function livingWithout(node: NodeGod, roleIds: string[], n = 0): string {
  const g = gameOf(node);
  const list = g.seats.filter((id) => {
    const p = g.players.find((x) => x.id === id);
    return p?.alive && !roleIds.includes(p.role ?? '');
  });
  return list[n];
}

const needed = (node: NodeGod, kind: 'accusation' | 'elimination') => thresholds(gameOf(node))[kind];

/** Opens a vote, enters the counts and applies it. `counts` maps a player to a count, or to `'need'` for the threshold. */
export async function vote(node: NodeGod, kind: 'accusation' | 'elimination', counts: Record<string, number | 'need'>, apply = true): Promise<void> {
  await node.send('openVote', { kind });
  const n = needed(node, kind);
  await node.send('setVoteCounts', { counts: Object.fromEntries(Object.entries(counts).map(([id, c]) => [id, c === 'need' ? n : c])) });
  if (apply) await node.send('applyVote');
}

/** Every living player has spoken or been skipped: not needed by the engine, so this only names the order. */
export const order = (node: NodeGod): string[] => dayTiles(gameOf(node)).map((t) => t.playerId);

export const textOf = (page: Page) => page.evaluate(() => document.body.textContent ?? '');

/** The role names found in the page text (a role word inside another sentence counts). */
export const roleNamesIn = (text: string, allowed: string[] = []): string[] => ROLE_NAMES.filter((n) => !allowed.includes(n) && text.includes(n));

export const roleNameOf = (role: string) => roles[role].name_fa;

/** Press and hold an element without letting go; the caller releases with `page.mouse.up()`. */
export async function pressHold(page: Page, selector: string): Promise<void> {
  await page.locator(selector).hover();
  await page.mouse.down();
}

/** The remaining milliseconds the clock on the page shows. */
export const clockMs = (page: Page, selector = '[data-clock]'): Promise<number> =>
  page.locator(selector).evaluate((el) => Number((el as HTMLElement).dataset.remainingMs ?? 'NaN'));

/**
 * Day 2 of a game with the Dizziness card: day 1 puts a Simple citizen out, he draws the card, night 1 makes
 * another Simple citizen dizzy, day 2 starts. Returns the dizzy player and the Mayor.
 */
export async function dizzyDayTwo(node: NodeGod, n = 10): Promise<{ ids: string[]; dizzy: string; mayor: string }> {
  const ids = await toDay(node, n, ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective', 'mayor'], { cards: ['dizziness'] });
  const out = livingWithout(node, ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective', 'mayor'], 0);
  const dizzy = livingWithout(node, ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective', 'mayor'], 1);
  await vote(node, 'accusation', { [out]: 'need' });
  await vote(node, 'elimination', { [out]: 'need' });
  await node.send('drawCard', { playerId: out });
  await node.send('callNight');
  await walk(node, { card: dizzy });
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: 1 });
  return { ids, dizzy, mayor: byRole(node, 'mayor') };
}

export const stageOf = (node: NodeGod) => gameOf(node).day?.stage;

export async function expectStage(node: NodeGod, stage: string): Promise<void> {
  await expect.poll(() => stageOf(node)).toBe(stage);
}

export type Dead = (g: Game) => string[];
export const deadIds = (g: Game): string[] => g.players.filter((p) => !p.alive).map((p) => p.id);
