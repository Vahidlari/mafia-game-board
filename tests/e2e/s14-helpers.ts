// Helpers for the day, card and end tests on the phones and the laptop (S14).
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { morningItems, speakingOrder, todaysDraw } from '../../src/engine/index.ts';
import { expect, type NodeGod } from './fixtures.ts';
import { byRole, gameOf, walk } from './s11-helpers.ts';
import { livingWithout, toDay, vote } from './s13-helpers.ts';

export { byRole, gameOf, livingWithout, toDay, vote };

/** One Godfather, one Doctor, one Detective and Simple citizens: a day where one vote can end the game. */
export const SMALL = ['godfather', 'doctor', 'detective'];

export const cards = JSON.parse(readFileSync('content/cards.json', 'utf8')) as Record<string, { name_fa: string; effect_fa: string; todo_fa: string; publish_fa: string }>;

export const firstSpeaker = (node: NodeGod): string => speakingOrder(gameOf(node))[0];

/** Every morning item published, as God does before the day. */
export async function publishAll(node: NodeGod): Promise<void> {
  for (const entry of morningItems(gameOf(node))) await node.send('publishMorningItem', { item: entry.item });
}

/** The three-hand-spread of the ring's end time over pages, in milliseconds. */
export const spread = (estimates: number[]): number => Math.max(...estimates) - Math.min(...estimates);

export const ringOf = (page: Page) => page.locator('[data-ring]');

/** The stroke colour of the ring's bar, as the browser computes it. */
export const barColour = (page: Page): Promise<string> =>
  page.locator('[data-ring] .b-ring__bar').evaluate((el) => getComputedStyle(el).stroke);

export const TURQUOISE = 'rgb(54, 194, 183)';
export const SAFFRON = 'rgb(243, 165, 66)';

/** Votes a Simple citizen (the k-th living one) out by the two votes and returns him. */
export async function voteOutSimple(node: NodeGod, k = 0, roleList: string[] = SMALL): Promise<string> {
  const id = livingWithout(node, roleList, k);
  await vote(node, 'accusation', { [id]: 'need' });
  await vote(node, 'elimination', { [id]: 'need' });
  return id;
}

export const doctorOf = (node: NodeGod) => byRole(node, 'doctor');
export { expect };

/**
 * Both cards in the deck. Day 1 puts a Simple citizen out and he draws; night 1 follows; day 2 runs the accusation, the
 * Mayor's pass, a tie and the paper lottery, and the second card is drawn. `check` runs while a Beautiful Mind choice is
 * entered and not yet published.
 */
export async function longDay(node: NodeGod, check: () => Promise<void>, beforeDeal?: (ids: string[]) => Promise<void>): Promise<void> {
  const roleList = ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective', 'mayor'];
  await toDay(node, 10, roleList, { cards: ['dizziness', 'beautifulMind'] }, 1, beforeDeal);
  const guess = async () => {
    const draft = todaysDraw(gameOf(node));
    if (draft?.card !== 'beautifulMind') return;
    await node.send('setCardChoice', { choice: { target: byRole(node, 'godfather'), role: 'doctor' } });
    await check();
    await node.send('publishCard');
  };
  const out = livingWithout(node, roleList, 0);
  await vote(node, 'accusation', { [out]: 'need' });
  await vote(node, 'elimination', { [out]: 'need' });
  await node.send('drawCard', { playerId: out });
  await guess();
  await node.send('callNight');
  const dizzy = livingWithout(node, roleList, 1);
  await walk(node, gameOf(node).night?.steps[0]?.kind === 'card' ? { card: dizzy } : {});
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: 1 });
  const [A, B] = [livingWithout(node, roleList, 0), livingWithout(node, roleList, 1)];
  await node.send('startSpeaker', { playerId: speakingOrder(gameOf(node))[0] });
  await vote(node, 'accusation', { [A]: 'need', [B]: 'need' });
  await node.send('callMayor', { choice: 'pass' });
  await node.send('openVote', { kind: 'elimination' });
  await node.send('setVoteCounts', { counts: { [A]: 3, [B]: 3 } });
  await node.send('applyVote');
  await node.send('pickLottery', { playerId: B });
  await node.send('drawCard', { playerId: B });
  await guess();
}
