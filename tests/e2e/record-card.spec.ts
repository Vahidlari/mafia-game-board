// S25: with paper cards God records the last-move card the player took at the table; with automatic dealing the app
// draws, as before.
import type { Page } from '@playwright/test';
import { CARD_IDS } from '../../src/engine/index.ts';
import { cardName } from '../../src/client/shared/content.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test } from './fixtures.ts';
import { phoneOf, recordText, seenText } from './s10-helpers.ts';
import { gameOf, hold, nameOf } from './s11-helpers.ts';
import { toDay, livingWithout } from './s13-helpers.ts';
import { drawOf, offered, quietNight, SMALL, toDayManual, voteOut } from './s25-helpers.ts';

test.use({ room: 'game' });

const pick = (god: Page, id: string) => god.locator(`[data-card-pick="${id}"]`);
const ALL_NAMES = CARD_IDS.map((id) => cardName(id));

test('[R16] manual dealing: God sees only the cards switched on, with art and name, and no draw button; one tap records the card and it shows on the drawer\'s phone while the laptop and another phone show nothing @S25', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await toDayManual(node, 8, SMALL, { cards: ['finalShot', 'redCarpet', 'greenPath', 'insomnia'] });
  const [other, out] = [ids[6], ids[7]];
  const drawerPhone = await phoneOf(device, srv, out);
  const otherPhone = await phoneOf(device, srv, other, recordText);
  const screen = await device('/screen', recordText);
  await expect(screen.locator('[data-view]')).toBeVisible();
  await expect(otherPhone.locator('[data-screen="home"]')).toBeVisible();
  await voteOut(node, out);
  await expect(god.locator('[data-card-picker]')).toBeVisible();
  expect(await offered(god)).toEqual(['greenPath', 'redCarpet', 'insomnia', 'finalShot']);
  await expect(god.locator('.card-panel')).toContainText(t('god.card.record', { name: nameOf(node, out) }));
  for (const id of ['greenPath', 'redCarpet', 'insomnia', 'finalShot'] as const) {
    await expect(pick(god, id)).toHaveText(cardName(id));
    await expect(pick(god, id).locator('.card-art__mask')).toBeVisible();
  }
  await expect(god.locator('[data-action="draw-card"]')).toHaveCount(0);
  await expect(god.locator('[data-action="publish-card"]')).toHaveCount(0);
  await expect(god.locator('[data-action="night"]')).toHaveCount(0);
  await pick(god, 'redCarpet').click();
  await expect.poll(() => drawOf(node)).toEqual({ day: 1, playerId: out, card: 'redCarpet', published: false });
  await expect(god.locator('[data-card-panel][data-card="redCarpet"]')).toBeVisible();
  await expect(god.locator('[data-card-picker]')).toHaveCount(0);
  await expect(drawerPhone.locator('[data-last-move]')).toContainText(cardName('redCarpet'));
  await otherPhone.waitForTimeout(400);
  await expect(otherPhone.locator('[data-last-move]')).toHaveCount(0);
  for (const page of [otherPhone, screen]) {
    const text = await seenText(page);
    for (const name of ALL_NAMES) expect(text).not.toContain(name);
  }
});

test('[UX15] a wrong tap is undone by holding undo: the cards are offered again, the drawer\'s phone drops the card, and another card can be recorded, chosen and published @S25', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await toDayManual(node, 8, SMALL);
  const out = ids[7];
  const phone = await phoneOf(device, srv, out);
  await voteOut(node, out);
  await pick(god, 'insomnia').click();
  await expect(phone.locator('[data-last-move]')).toContainText(cardName('insomnia'));
  // A short press does nothing; the hold takes the card back.
  await hold(god, '.undo-toast .undo-btn', 300);
  expect(drawOf(node)?.card).toBe('insomnia');
  await hold(god, '.undo-toast .undo-btn', 1800);
  await expect.poll(() => drawOf(node)).toBeUndefined();
  await expect(god.locator('[data-card-picker]')).toBeVisible();
  expect(await offered(god)).toEqual([...CARD_IDS]);
  await expect(phone.locator('[data-last-move]')).toHaveCount(0);
  // A wrong card whose player was already picked: after the undo the next card starts with nobody selected.
  await pick(god, 'redCarpet').click();
  await god.locator(`[data-card-target="${ids[5]}"]`).click();
  await expect.poll(() => drawOf(node)?.choice).toEqual({ target: ids[5] });
  await node.send('undo');
  await node.send('undo');
  await expect(god.locator('[data-card-picker]')).toBeVisible();
  await pick(god, 'greenPath').click();
  await expect(god.locator('[data-card-panel][data-card="greenPath"]')).toBeVisible();
  await expect(god.locator('[data-card-target][aria-pressed="true"]')).toHaveCount(0);
  await expect(phone.locator('[data-last-move]')).toContainText(cardName('greenPath'));
  await expect(god.locator('[data-action="publish-card"]')).toBeDisabled();
  await god.locator(`[data-card-target="${ids[6]}"]`).click();
  await expect.poll(() => drawOf(node)?.choice).toEqual({ target: ids[6] });
  await god.locator('[data-action="publish-card"]').click();
  await expect.poll(() => drawOf(node)?.published).toBe(true);
  await expect(god.locator('[data-card-done]')).toBeVisible();
  await expect(god.locator('[data-action="night"]')).toBeVisible();
  expect(gameOf(node).drawn).toEqual(['greenPath']);
});

test('[R16] manual dealing on day 2: the card recorded on day 1 is not offered; when no card is left God sees «کارتی توی دسته نمونده» and can call the night @S25', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await toDayManual(node, 8, SMALL, { cards: ['greenPath', 'redCarpet'] });
  await voteOut(node, ids[7]);
  await expect(god.locator('[data-card-picker]')).toBeVisible();
  expect(await offered(god)).toEqual(['greenPath', 'redCarpet']);
  await pick(god, 'redCarpet').click();
  // Both cards change a later vote (into defense, or out of it), so they go to someone these votes never name.
  await god.locator(`[data-card-target="${ids[4]}"]`).click();
  await expect.poll(() => drawOf(node)?.choice).toEqual({ target: ids[4] });
  await god.locator('[data-action="publish-card"]').click();
  await expect.poll(() => drawOf(node)?.published).toBe(true);
  await node.send('callNight');
  await quietNight(node);
  await voteOut(node, ids[6]);
  await expect(god.locator('[data-card-picker]')).toBeVisible();
  expect(await offered(god)).toEqual(['greenPath']);
  await pick(god, 'greenPath').click();
  await god.locator(`[data-card-target="${ids[4]}"]`).click();
  await expect.poll(() => drawOf(node)?.choice).toEqual({ target: ids[4] });
  await god.locator('[data-action="publish-card"]').click();
  await expect.poll(() => drawOf(node)?.published).toBe(true);
  await node.send('callNight');
  await quietNight(node);
  await voteOut(node, ids[5]);
  await expect(god.locator('.card-panel')).toContainText('کارتی توی دسته نمونده');
  await expect(god.locator('[data-card-picker]')).toHaveCount(0);
  await expect(god.locator('[data-action="draw-card"]')).toHaveCount(0);
  await god.locator('[data-action="night"]').click();
  await expect.poll(() => gameOf(node).phase).toBe('night');
});

test('[R16] automatic dealing: God sees the draw button and no card list, and the app draws @S25', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDay(node, 8, SMALL);
  const out = livingWithout(node, SMALL);
  await voteOut(node, out);
  await expect(god.locator('[data-action="draw-card"]')).toBeVisible();
  await expect(god.locator('[data-card-picker]')).toHaveCount(0);
  const next = gameOf(node).deck[0];
  await god.locator('[data-action="draw-card"]').click();
  await expect.poll(() => drawOf(node)?.card).toBe(next);
  await expect(god.locator(`[data-card-panel][data-card="${next}"]`)).toBeVisible();
});
