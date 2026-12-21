// The end of the game on the laptop and the phones, and what no phone or laptop holds before it (S14).
import type { Page } from '@playwright/test';
import { cardName, roleName } from '../../src/client/shared/content.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test } from './fixtures.ts';
import { phoneOf, recordText, ROLE_NAMES, roles, seenText } from './s10-helpers.ts';
import { byRole, hold } from './s11-helpers.ts';
import { expectStage, roleNamesIn } from './s13-helpers.ts';
import { gameOf, longDay, SMALL, toDay, vote } from './s14-helpers.ts';

test.use({ room: 'game' });

test('[UX1] after «پایان بازی» the laptop plays the end scene of the winners and every page shows every role; each phone shows its own role and the winners @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(120_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDay(node, 8, SMALL, { cards: [] });
  const gf = byRole(node, 'godfather');
  const doc = byRole(node, 'doctor');
  const screen = await device('/screen');
  const [pg, pd] = await Promise.all([phoneOf(device, srv, gf), phoneOf(device, srv, doc)]);
  await vote(node, 'accusation', { [gf]: 'need' });
  await vote(node, 'elimination', { [gf]: 'need' });
  await expectStage(node, 'over');
  await expect(screen.locator('[data-screen="end"]')).toHaveCount(0);
  await hold(god, '[data-action="end-game"]', 1900);
  const end = screen.locator('[data-screen="end"]');
  await expect(end).toContainText(t('end.citizens'));
  await expect(end).toContainText(t('public.end.citizens'));
  const players = gameOf(node).players;
  for (const p of players) await expect(end.locator(`[data-end-player="${p.id}"]`)).toContainText(roleName(p.role as never));
  await expect(end.locator('[data-end-player][data-winner]')).toHaveCount(players.length - 1);
  const mine = async (page: Page, id: string, won: boolean) => {
    const screenEl = page.locator('[data-screen="end"]');
    await expect(screenEl).toBeVisible();
    await expect(screenEl.locator('[data-end-mine]')).toContainText(roleName(players.find((p) => p.id === id)?.role as never));
    await expect(screenEl.locator('[data-end-result]')).toContainText(won ? 'بردی! دمت گرم.' : t('player.end.lost'));
    await expect(screenEl).toContainText(t('end.citizens'));
    for (const p of players) await expect(screenEl.locator(`[data-end-player="${p.id}"]`)).toContainText(roleName(p.role as never));
  };
  await mine(pd, doc, true);
  await mine(pg, gf, false);
});

test('[SECRECY:player] from dealing to before the end no phone\'s DOM holds a role name other than its own and the public ones, nor a card it did not draw before publishing @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(180_000);
  const node = await nodeGod(await godConsole());
  let phones: Page[] = [];
  let ids: string[] = [];
  await longDay(
    node,
    async () => undefined,
    async (all) => {
      ids = all.slice(0, 3);
      phones = await Promise.all(ids.map((id) => phoneOf(device, srv, id, recordText)));
    },
  );
  await expect(phones[0].locator('.b-phase')).toHaveText(t('phase.day', { n: 2 }));
  const drawn = gameOf(node).lastMoves;
  expect(drawn.length).toBeGreaterThan(0);
  for (let i = 0; i < phones.length; i++) {
    await phones[i].waitForTimeout(300);
    const own = roles[gameOf(node).players.find((p) => p.id === ids[i])?.role as string];
    const text = (await seenText(phones[i])).split(own.card_fa).join(' ').split(own.name_fa).join(' ');
    expect(ROLE_NAMES.filter((n) => n !== own.name_fa && text.includes(n)), `roles on phone ${i}`).toEqual([]);
    const mineCards = drawn.filter((m) => m.playerId === ids[i]).map((m) => m.card);
    for (const m of drawn) {
      if (mineCards.includes(m.card)) continue;
      expect(text, `card on phone ${i}`).not.toContain(cardName(m.card));
    }
  }
});

test('[SECRECY:public] from dealing to before the end the laptop\'s DOM holds no role name except public ones, no closed-vote count and no unpublished card @S14', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(180_000);
  const node = await nodeGod(await godConsole());
  const screen = await device('/screen', recordText);
  await expect(screen.locator('[data-view]')).toBeVisible();
  let unpublished = '';
  let before = '';
  await longDay(node, async () => {
    before = await seenText(screen);
    unpublished = cardName(gameOf(node).lastMoves.at(-1)?.card as never);
  });
  await screen.waitForTimeout(500);
  const text = await seenText(screen);
  expect(text).toContain(t('public.stage.lottery'));
  expect(roleNamesIn(text)).toEqual([]);
  expect(before).not.toContain(unpublished);
  // The Dizziness card is never published in this game: it is never on the laptop.
  expect(text).not.toContain(cardName('dizziness'));
  expect(text).not.toContain(t('public.tally.title'));
  expect(text).not.toContain('گیج');
});

test('[R34] a game ended right after the night call still shows the end scene with every role on the laptop and the phones @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(120_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: [] });
  const gf = byRole(node, 'godfather');
  const screen = await device('/screen');
  const phone = await phoneOf(device, srv, byRole(node, 'doctor'));
  await vote(node, 'accusation', { [gf]: 'need' });
  await vote(node, 'elimination', { [gf]: 'need' });
  await node.send('callNight');
  await expect(screen.locator('[data-screen="night"]')).toBeVisible();
  await expect(phone.locator('[data-screen="night"]')).toBeVisible();
  await node.send('endGame');
  const players = gameOf(node).players;
  await expect(screen.locator('[data-screen="end"]')).toContainText(t('end.citizens'));
  await expect(phone.locator('[data-screen="end"]')).toContainText(t('end.citizens'));
  for (const p of players) {
    await expect(screen.locator(`[data-end-player="${p.id}"]`)).toContainText(roleName(p.role as never));
    await expect(phone.locator(`[data-end-player="${p.id}"]`)).toContainText(roleName(p.role as never));
  }
});
