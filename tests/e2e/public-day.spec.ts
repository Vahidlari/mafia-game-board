// The laptop through the day (S14): tallies, the midday sleep, the lottery, the last-move card and the roles God
// publishes.
import { todaysDraw } from '../../src/engine/index.ts';
import { cardName, cardTodo, roleName } from '../../src/client/shared/content.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test } from './fixtures.ts';
import { phoneOf, recordText, seenText } from './s10-helpers.ts';
import { nameOf, walk } from './s11-helpers.ts';
import { cards, doctorOf, gameOf, firstSpeaker, livingWithout, SMALL, toDay, vote, voteOutSimple } from './s14-helpers.ts';
import { expectStage } from './s13-helpers.ts';
import type { Page } from '@playwright/test';

test.use({ room: 'game' });

const card = (node: Parameters<typeof gameOf>[0]) => todaysDraw(gameOf(node));
const shown = (screen: Page) => screen.locator('[data-published-card]');

test('[R24] an open accusation tally reaches the laptop only after God posts it; a closed vote never shows counts, only its outcome @S14', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: [], timersSec: { long: 60, challenge: 30, defense: 60 } });
  const A = livingWithout(node, SMALL, 0);
  const B = livingWithout(node, SMALL, 1);
  const screen = await device('/screen', recordText);
  await node.send('openVote', { kind: 'accusation' });
  await node.send('setVoteCounts', { counts: { [A]: 5, [B]: 6 } });
  await expect(screen.locator('[data-vote-banner][data-visibility="open"]')).toContainText(t('public.vote.open'));
  await expect(screen.locator('[data-tally]')).toHaveCount(0);
  await node.send('postTally');
  await expect(screen.locator(`[data-tally-of="${A}"]`)).toContainText(t('public.tally.votes', { n: 5 }));
  await expect(screen.locator(`[data-tally-of="${B}"]`)).toContainText(t('public.tally.votes', { n: 6 }));
  await node.send('applyVote');
  await expect(screen.locator('[data-outcome][data-kind="defense"]')).toContainText(nameOf(node, A));
  await expect(screen.locator('[data-outcome][data-kind="defense"]')).toContainText(t('public.outcome.defenseMany'));
  await node.send('openVote', { kind: 'elimination' });
  await node.send('setVoteCounts', { counts: { [A]: 4, [B]: 0 } });
  await expect(screen.locator('[data-vote-banner][data-visibility="closed"]')).toContainText(t('public.vote.closed'));
  await expect(screen.locator('[data-tally]')).toHaveCount(0);
  await expect(node.send('postTally')).rejects.toThrow();
  expect(await screen.locator('body').textContent()).not.toContain(t('public.tally.votes', { n: 4 }));
  await node.send('applyVote');
  await expect(screen.locator('[data-outcome]')).toContainText(nameOf(node, A));
  await expect(screen.locator('[data-tally]')).toHaveCount(0);
  const text = await seenText(screen);
  expect(text).not.toContain(t('public.tally.votes', { n: 4 }));
});

test('[R27] with two in defense the laptop shows the midday scene after the last defense and during the closed vote; it ends with the outcome @S14', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: [], timersSec: { long: 60, challenge: 30, defense: 2 } });
  const [A, B] = [livingWithout(node, SMALL, 0), livingWithout(node, SMALL, 1)];
  const screen = await device('/screen');
  await vote(node, 'accusation', { [A]: 'need', [B]: 'need' });
  await expectStage(node, 'defense');
  await expect(screen.locator('[data-screen="midday"]')).toHaveCount(0);
  await node.send('startSpeaker', { playerId: A });
  await expect(screen.locator('[data-ring][data-remaining-ms]')).toBeVisible();
  await expect(screen.locator('[data-screen="midday"]')).toHaveCount(0);
  await expect(screen.locator('[data-queue]')).toContainText(nameOf(node, B));
  await expect(screen.locator('[data-ring][data-remaining-ms]')).toHaveCount(0, { timeout: 6000 });
  await node.send('startSpeaker', { playerId: B });
  await expect(screen.locator('[data-ring][data-remaining-ms]')).toBeVisible();
  await expect(screen.locator('[data-screen="midday"]')).toHaveCount(0);
  await expect(screen.locator('[data-screen="midday"]')).toBeVisible({ timeout: 6000 });
  await expect(screen.locator('[data-screen="midday"]')).toContainText(t('public.midday.title'));
  await expect(screen.locator('[data-screen="midday"]')).toContainText(t('public.midday.line'));
  await node.send('openVote', { kind: 'elimination' });
  await node.send('setVoteCounts', { counts: { [A]: 4, [B]: 0 } });
  await expect(screen.locator('[data-screen="midday"]')).toBeVisible();
  await node.send('applyVote');
  await expect(screen.locator('[data-screen="midday"]')).toHaveCount(0);
  await expect(screen.locator('[data-outcome][data-kind="eliminated"]')).toContainText(t('public.outcome.eliminated'));
});

test('[R23] the laptop shows one face-down card per tied player, flips each called number, and exactly one is red @S14', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: [] });
  const [A, B] = [livingWithout(node, SMALL, 0), livingWithout(node, SMALL, 1)];
  const screen = await device('/screen');
  await vote(node, 'accusation', { [A]: 'need', [B]: 'need' });
  await vote(node, 'elimination', { [A]: 3, [B]: 3 });
  await expectStage(node, 'lottery');
  await expect(screen.locator('[data-lottery]')).toContainText(t('public.lottery.title'));
  await expect(screen.locator('[data-lottery] [data-card]')).toHaveCount(2);
  await expect(screen.locator('[data-lottery] [data-red], [data-lottery] [data-safe]')).toHaveCount(0);
  await node.send('shuffleLottery');
  await expect(screen.locator('[data-lottery] [data-card]')).toHaveCount(2);
  expect(await screen.locator('body').evaluate((b) => b.innerHTML)).not.toContain('redIndex');
  await node.send('pickLottery', { playerId: A, card: 1 });
  await expect(screen.locator('[data-lottery] [data-card="1"]:is([data-red], [data-safe])')).toHaveCount(1);
  if (gameOf(node).published.lottery?.picks.every((p) => !p.red)) {
    await expect(screen.locator('[data-lottery] [data-card="2"]:is([data-red], [data-safe])')).toHaveCount(0);
    await node.send('pickLottery', { playerId: B, card: 2 });
    await expect(screen.locator('[data-lottery] [data-card="2"]:is([data-red], [data-safe])')).toHaveCount(1);
  }
  await expect(screen.locator('[data-lottery] [data-red]')).toHaveCount(1);
  await expect(screen.locator('[data-lottery]')).toContainText(t('public.lottery.out'));
});

test('[R16] only the drawer\'s phone shows the card before God publishes it; after publishing the laptop shows its name and text; other phones never show it @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: ['greenPath'] });
  const D = livingWithout(node, SMALL, 0);
  const E = livingWithout(node, SMALL, 1);
  const [pd, pe] = [await phoneOf(device, srv, D, recordText), await phoneOf(device, srv, E, recordText)];
  const screen = await device('/screen', recordText);
  await voteOutSimple(node, 0);
  await node.send('drawCard', { playerId: D });
  await expect(pd.locator('[data-last-move]')).toContainText(cardName('greenPath'));
  await expect(pd.locator('[data-last-move]')).toContainText(cardTodo('greenPath'));
  await expect(pd.locator('[data-last-move]')).toContainText(t('player.lastMove.secret'));
  await expect(pd.locator('[data-last-move]')).not.toHaveAttribute('data-published', '');
  await node.send('setCardChoice', { choice: { target: doctorOf(node) } });
  await pe.waitForTimeout(400);
  await expect(shown(screen)).toHaveCount(0);
  expect(await seenText(screen)).not.toContain(cardName('greenPath'));
  expect(await seenText(pe)).not.toContain(cardName('greenPath'));
  await node.send('publishCard');
  await expect(shown(screen)).toContainText(cardName('greenPath'));
  // The name is the panel's heading, so the line below it is the public text without its leading "name:".
  const prefix = `${cardName('greenPath')}:`;
  expect(cards.greenPath.publish_fa.startsWith(prefix)).toBe(true);
  await expect(shown(screen).locator('strong')).toHaveText(cardName('greenPath'));
  await expect(shown(screen).locator('[data-published-text]')).toHaveText(cards.greenPath.publish_fa.slice(prefix.length).trim());
  await expect(pd.locator('[data-last-move]')).toHaveAttribute('data-published', '');
  await expect(pd.locator('[data-last-move]')).toContainText(t('player.lastMove.published'));
  expect(await seenText(pe)).not.toContain(cardName('greenPath'));
  expect(await seenText(pe)).not.toContain(cardTodo('greenPath'));
});

test('[R16] the laptop shows a published card only on its day: not before God publishes it, gone at night, in the next morning and the next day; a new draw stays hidden until God publishes it @S14', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(120_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: ['greenPath', 'redCarpet'] });
  const screen = await device('/screen');
  await expect(screen.locator('[data-screen="board"]')).toBeVisible();
  const D1 = await voteOutSimple(node, 0);
  await node.send('drawCard', { playerId: D1 });
  const first = card(node)?.card as 'greenPath' | 'redCarpet';
  await expect(shown(screen)).toHaveCount(0);
  await node.send('setCardChoice', { choice: { target: doctorOf(node) } });
  await screen.waitForTimeout(300);
  await expect(shown(screen)).toHaveCount(0);
  await node.send('publishCard');
  await expect(shown(screen)).toContainText(cardName(first));
  await node.send('callNight');
  await expect(screen.locator('[data-screen="night"]')).toBeVisible();
  await expect(shown(screen)).toHaveCount(0);
  await walk(node);
  await node.send('confirmNight');
  await expect(screen.locator('[data-screen="morning"]')).toBeVisible();
  await expect(shown(screen)).toHaveCount(0);
  await node.send('startDay', { startSeat: 1 });
  await expect(screen.locator('[data-screen="board"]')).toBeVisible();
  await expect(shown(screen)).toHaveCount(0);
  const D2 = await voteOutSimple(node, 0);
  await node.send('drawCard', { playerId: D2 });
  const second = card(node)?.card as 'greenPath' | 'redCarpet';
  expect(second).not.toBe(first);
  await node.send('setCardChoice', { choice: { target: doctorOf(node) } });
  await screen.waitForTimeout(300);
  await expect(shown(screen)).toHaveCount(0);
  await node.send('publishCard');
  await expect(shown(screen)).toContainText(cardName(second));
});

test('[R20] after a right Beautiful Mind guess the named player\'s role is a tag on every phone and the laptop @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: ['beautifulMind'] });
  const doc = doctorOf(node);
  const E = livingWithout(node, SMALL, 1);
  const phone = await phoneOf(device, srv, E);
  const screen = await device('/screen');
  const D = await voteOutSimple(node, 0);
  await node.send('drawCard', { playerId: D });
  await node.send('setCardChoice', { choice: { target: doc, role: 'doctor' } });
  await expect(phone.locator('[data-screen="home"]')).toBeVisible();
  await expect(phone.locator(`[data-roster-row="${doc}"] .b-tag`)).toHaveCount(0);
  await expect(screen.locator(`[data-player="${doc}"] .b-tag`)).toHaveCount(0);
  await node.send('publishCard');
  await expect(phone.locator(`[data-roster-row="${doc}"] .b-tag`)).toContainText(roleName('doctor'));
  await expect(screen.locator(`[data-player="${doc}"] .b-tag`)).toContainText(roleName('doctor'));
});

test('[UX8] a phoneless player\'s timer is on the laptop with his name and seat @S14', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: [] });
  const A = firstSpeaker(node);
  const screen = await device('/screen');
  await node.send('startSpeaker', { playerId: A });
  const ring = screen.locator('[data-ring][data-remaining-ms]');
  await expect(ring).toBeVisible();
  await expect(ring.locator('[data-ring-who]')).toHaveText(nameOf(node, A));
  const seat = gameOf(node).players.find((p) => p.id === A)?.seat as number;
  await expect(ring.locator('[data-ring-seat]')).toContainText(t('player.seat', { n: seat }));
  await expect(screen.locator('[data-screen="board"] [data-stage-line]')).toContainText(t('public.stage.speaking'));
});
