// The laptop and the phones through the night and the morning (S11): only what God published.
import { expect, test } from './fixtures.ts';
import { phoneOf, recordFrames, recordText, ROLE_NAMES, roles, seated, seenText } from './s10-helpers.ts';
import { byRole, firstNight, gameOf, nameOf, recordViews, TWELVE, walk } from './s11-helpers.ts';

test.use({ room: 'game' });

test('[SECRECY:public] nobody shows as dead on the public page until God publishes «dead»; the inquiry list shows roles and no names @S11', async ({ godConsole, nodeGod, device }) => {
  const screen = await device('/screen', recordText);
  const node = await nodeGod(await godConsole());
  await firstNight(node);
  const victim = byRole(node, 'doctor');
  await walk(node, { mafia: victim, dieHard: 'use' });
  await node.send('confirmNight');
  await expect(screen.locator('[data-screen="morning"]')).toBeVisible();
  const out = screen.locator('[data-seat][data-alive="no"]');
  const dead = screen.locator('[data-item="dead"]');
  await expect(screen.locator('[data-seat]')).toHaveCount(12);
  await expect(out).toHaveCount(0);
  await expect(dead).toHaveCount(0);
  await node.send('publishMorningItem', { item: 'end' });
  await expect(screen.locator('[data-item="end"]')).toBeVisible();
  await expect(out).toHaveCount(0);
  await expect(dead).toHaveCount(0);
  await node.send('publishMorningItem', { item: 'dead' });
  await expect(dead).toContainText(nameOf(node, victim));
  await expect(out).toHaveCount(1);
  const before = await seenText(screen);
  for (const name of ROLE_NAMES) expect(before).not.toContain(name);
  await node.send('publishMorningItem', { item: 'inquiry' });
  const inquiry = screen.locator('[data-item="inquiry"]');
  await expect(inquiry).toContainText(roles.doctor.name_fa);
  const text = (await inquiry.textContent()) ?? '';
  for (const p of gameOf(node).players) expect(text).not.toContain(p.name);
});

test('[SECRECY:player] no player page receives a view frame during the night steps; at morning the phone shows the roster and no role name @S11', async ({ godConsole, nodeGod, device, srv }) => {
  const node = await nodeGod(await godConsole());
  const ids = await seated(node, 12, { roleList: TWELVE, firstNight: 'full' });
  await node.send('deal');
  const frames: string[] = [];
  const phone = await phoneOf(device, srv, ids[0], async (page) => recordViews(page, frames));
  await node.send('startNight');
  await expect(phone.locator('[data-screen="night"]')).toBeVisible();
  const atNight = frames.length;
  expect(atNight).toBeGreaterThan(0);
  await walk(node, { mafia: byRole(node, 'doctor'), psychiatrist: byRole(node, 'joker'), dieHard: 'use' });
  await phone.waitForTimeout(500);
  expect(frames.length).toBe(atNight);
  await node.send('confirmNight');
  await expect(phone.locator('.b-roster')).toBeVisible();
  const text = await phone.evaluate(() => document.body.innerText);
  for (const name of ROLE_NAMES) expect(text).not.toContain(name);
});

test('[UX4] the player and public pages send no command frame through night and morning @S11', async ({ godConsole, nodeGod, device, srv }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node);
  const sent: string[] = [];
  const record = async (page: Parameters<typeof recordFrames>[0]) => recordFrames(page, sent);
  const screen = await device('/screen', record);
  const phone = await phoneOf(device, srv, byRole(node, 'joker'), record);
  await walk(node, { mafia: byRole(node, 'doctor') });
  await node.send('confirmNight');
  for (const item of ['end', 'dead']) await node.send('publishMorningItem', { item });
  await expect(screen.locator('[data-item="dead"]')).toBeVisible();
  await phone.locator('.b-roster').click();
  await screen.locator('[data-item="dead"]').click();
  await node.send('startDay', { startSeat: 1 });
  await expect(screen.locator('[data-screen="board"]')).toBeVisible();
  expect(sent.length).toBeGreaterThan(0);
  expect(sent.filter((f) => f.includes('"frame":"command"'))).toEqual([]);
});
