// The phone after dealing: the hold-to-see card, the guide page, the roster and the night.
import type { Page } from '@playwright/test';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test, type NodeGod } from './fixtures.ts';
import { glossary, joinNew, phoneOf, playerOf, press, recordText, ROLE_NAMES, roles, seated, seenText, toLobby } from './s10-helpers.ts';

test.use({ room: 'game' });

const ORDER = ['godfather', 'drLecter', 'joker', 'bodyguard', 'simpleMafia', 'doctor', 'detective', 'professional', 'dieHard', 'mayor', 'psychiatrist', 'seller', 'sleepwalker', 'simpleCitizen'];

async function dealt(node: NodeGod): Promise<string[]> {
  const ids = await seated(node, 12);
  await node.send('deal');
  return ids;
}
const ownRole = (node: NodeGod, id: string) => roles[playerOf(node, id).role as string];
const face = (page: Page) => page.locator('[data-role-face]');

/** Removes the public rule text of the own role, then looks for any role name. */
function otherRoleNames(text: string, own: { name_fa: string; card_fa: string }): string[] {
  const rest = text.split(own.card_fa).join(' ').split(own.name_fa).join(' ');
  return ROLE_NAMES.filter((n) => n !== own.name_fa && rest.includes(n));
}

test('[UX4] the card shows the own role only while held, hides on release and by itself after 4 s @S10', async ({ godConsole, nodeGod, device, srv }) => {
  const node = await nodeGod(await godConsole());
  const ids = await dealt(node);
  const phone = await phoneOf(device, srv, ids[0]);
  const own = ownRole(node, ids[0]);
  await expect(phone.locator('[data-role-card]')).toContainText(t('player.card.hold'));
  await expect(face(phone)).toHaveCount(0);
  await press(phone, '[data-role-card]');
  await expect(face(phone)).toContainText(own.name_fa);
  await phone.mouse.up();
  await expect(face(phone)).toHaveCount(0);
  await press(phone, '[data-role-card]');
  await expect(face(phone)).toBeVisible();
  await phone.waitForTimeout(3000);
  await expect(face(phone)).toHaveCount(1);
  await expect(face(phone)).toHaveCount(0, { timeout: 2500 });
  await phone.mouse.up();
});

test('[UX11] with art the role card shows the role\'s emblem and its name @S13', async ({ godConsole, nodeGod, device, srv }) => {
  const node = await nodeGod(await godConsole());
  const ids = await dealt(node);
  const phone = await phoneOf(device, srv, ids[0]);
  await press(phone, '[data-role-card]');
  const emblem = face(phone).locator('.emblem--art');
  await expect(emblem).toHaveCount(1);
  await expect(emblem.locator('.emblem__mask')).toBeVisible();
  await expect(emblem).toContainText(ownRole(node, ids[0]).name_fa);
  await expect(face(phone).locator('.emblem--frame')).toHaveCount(0);
  await phone.mouse.up();
});

test("[SECRECY:player] after automatic dealing no phone page ever holds another player's role name @S10", async ({ godConsole, nodeGod, device, srv }) => {
  const node = await nodeGod(await godConsole());
  const ids = await dealt(node);
  const byRole = new Map(ids.map((id) => [playerOf(node, id).role as string, id]));
  const picked = [...byRole.values()].slice(0, 4);
  for (const id of picked) {
    const own = ownRole(node, id);
    const phone = await phoneOf(device, srv, id, recordText);
    await expect(phone.locator('[data-roster-row]')).toHaveCount(12);
    const atRest = (await phone.evaluate(() => document.body.innerHTML)) as string;
    for (const name of ROLE_NAMES) expect(atRest).not.toContain(name);
    await press(phone, '[data-role-card]');
    await expect(face(phone)).toBeVisible();
    expect(otherRoleNames((await phone.evaluate(() => document.body.textContent)) ?? '', own)).toEqual([]);
    await phone.mouse.up();
    expect(otherRoleNames(await seenText(phone), own)).toEqual([]);
    await phone.context().close();
  }
});

test('[SECRECY:player] with paper cards the phone shows no role until the introduction night ends @S10', async ({ godConsole, nodeGod, device, srv }) => {
  const node = await nodeGod(await godConsole());
  const ids = await seated(node, 12, { dealing: 'manual' });
  await node.send('deal');
  const phone = await phoneOf(device, srv, ids[0], recordText);
  await expect(phone.locator('[data-role-card]')).toContainText(t('player.card.paper'));
  await press(phone, '[data-role-card]');
  await expect(face(phone)).toHaveCount(0);
  await phone.mouse.up();
  await node.send('startNight');
  await expect(phone.locator('[data-screen="night"]')).toBeVisible();
  const list = node.view().game?.settings.roleList ?? [];
  for (const [i, id] of ids.entries()) await node.send('registerRole', { playerId: id, roleId: list[i] ?? 'simpleCitizen' });
  for (const name of ROLE_NAMES) expect(await seenText(phone)).not.toContain(name);
  const steps = node.view().game?.night?.steps.length ?? 0;
  for (let i = 0; i < steps; i++) await node.send('advanceStep');
  await node.send('startDay', { startSeat: 1 });
  await press(phone, '[data-role-card]');
  await expect(face(phone)).toContainText(ownRole(node, ids[0]).name_fa);
  await phone.mouse.up();
});

test('[UX8] reloading the player page returns to the same screen, the reference page included, without rejoining @S10', async ({ godConsole, nodeGod, device }) => {
  const node = await nodeGod(await godConsole());
  const ids = await seated(node, 11);
  const phone = await device('/');
  await joinNew(phone, 'مهتاب');
  await toLobby(phone);
  await phone.reload();
  await toLobby(phone);
  const me = node.view().game?.players.at(-1)?.id as string;
  await node.send('setSeats', { order: [...ids, me] });
  await node.send('confirmSetup');
  await node.send('deal');
  await expect(phone.locator('[data-screen="home"]')).toBeVisible();
  await phone.reload();
  await expect(phone.locator('[data-screen="home"]')).toBeVisible();
  await phone.locator('[data-action="reference"]').click();
  await expect(phone.locator('[data-screen="reference"]')).toBeVisible();
  expect(new URL(phone.url()).hash).toBe('#ref');
  await phone.reload();
  await expect(phone.locator('[data-screen="reference"]')).toBeVisible();
  await phone.locator('[data-action="back"]').click();
  await expect(phone.locator('[data-screen="home"]')).toBeVisible();
  expect(new URL(phone.url()).hash).toBe('');
  expect(node.view().game?.players).toHaveLength(12);
});

test("[UX4] the reference page shows the own role's text, all 14 roles and the glossary @S10", async ({ godConsole, nodeGod, device, srv }) => {
  const node = await nodeGod(await godConsole());
  const ids = await dealt(node);
  const phone = await phoneOf(device, srv, ids[0]);
  const own = ownRole(node, ids[0]);
  await phone.locator('[data-action="reference"]').click();
  const mine = phone.locator('[data-own-role]');
  for (const line of [own.name_fa, own.card_fa, ...own.reference_fa, own.example_fa, t('player.ref.limits'), t('player.ref.example')]) {
    await expect(mine).toContainText(line);
  }
  await expect(phone.locator('[data-ref-role]')).toHaveText(ORDER.map((id) => new RegExp(roles[id].name_fa)));
  await expect(phone.locator('[data-ref-term]')).toHaveCount(Object.keys(glossary).length);
  await expect(phone.locator('[data-ref-term]').first()).toContainText(Object.values(glossary)[0].definition_fa);
  // Night closes the page by itself.
  await node.send('startNight');
  await expect(phone.locator('[data-screen="night"]')).toBeVisible();
  expect(new URL(phone.url()).hash).toBe('');
});

test('[UX4] the roster is in seat order, marks who is out and shows only public roles @S10', async ({ godConsole, nodeGod, device, srv }) => {
  const node = await nodeGod(await godConsole());
  const ids = await seated(node, 12);
  await node.send('setSeats', { order: [...ids].reverse() });
  await node.send('deal');
  const phone = await phoneOf(device, srv, ids[0]);
  const rows = phone.locator('[data-roster-row]');
  await expect(rows.locator('bdi')).toHaveText([...ids].reverse().map((id) => playerOf(node, id).name));
  await node.send('startNight');
  const steps = node.view().game?.night?.steps.length ?? 0;
  for (let i = 0; i < steps; i++) await node.send('advanceStep');
  await node.send('startDay', { startSeat: 1 });
  const mafia = node.view().game?.players.filter((p) => ['godfather', 'drLecter', 'simpleMafia'].includes(p.role as string)) ?? [];
  await node.send('eliminate', { playerId: mafia[0].id, cause: 'other' });
  const gone = phone.locator(`[data-roster-row="${mafia[0].id}"]`);
  await expect(gone).toHaveAttribute('data-alive', 'no');
  await expect(gone).toContainText(t('player.roster.out'));
  await expect(phone.locator('[data-roster-row][data-alive="no"]')).toHaveCount(1);
  const roster = () => phone.locator('.b-roster').innerText();
  for (const name of ROLE_NAMES) expect(await roster()).not.toContain(name);
  for (const p of mafia.slice(1)) await node.send('eliminate', { playerId: p.id, cause: 'other' });
  await node.send('endGame');
  // After the end every role is public (R34).
  await expect(gone).toContainText(roles[mafia[0].role as string].name_fa);
});

test('[UX4] at night the phone shows only the dark screen @S10', async ({ godConsole, nodeGod, device, srv }) => {
  const node = await nodeGod(await godConsole());
  const ids = await dealt(node);
  const phone = await phoneOf(device, srv, ids[0]);
  await expect(phone.locator('[data-screen="home"]')).toBeVisible();
  await node.send('startNight');
  await expect(phone.locator('[data-screen="night"]')).toBeVisible();
  // S14 decision 2 (S19 decision 3): the dim number of the night is the only text on the dark screen.
  expect((await phone.evaluate(() => document.body.innerText)).trim()).toBe(t('phase.introNight'));
  await expect(phone.locator('button, input, img')).toHaveCount(0);
});
