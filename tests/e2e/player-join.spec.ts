// The phone before dealing: join, claim, photo, the remembered profile and a closed game.
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test } from './fixtures.ts';
import { bigPng, joinNew, toLobby } from './s10-helpers.ts';

test.use({ room: 'game' });

test('[UX8] a new player joins with a name and lands in the lobby; the public screen shows the avatar @S10', async ({ godConsole, nodeGod, device }) => {
  const node = await nodeGod(await godConsole());
  await node.send('createGame', { theme: 'b' });
  const screen = await device('/screen');
  const phone = await device('/');
  await expect(phone.locator('[data-screen="join"]')).toContainText(t('player.join.hint'));
  await joinNew(phone, 'سارا');
  await toLobby(phone);
  await expect(phone.locator('[data-screen="lobby"]')).toContainText(t('player.lobby.wait'));
  await expect(phone.locator('[data-arrival]')).toHaveCount(1);
  const arrival = screen.locator('[data-arrival]', { hasText: 'سارا' });
  await expect(arrival.locator('.avatar')).toBeVisible();
  await expect(screen.locator('[data-screen="lobby"]')).toContainText(t('public.lobby.count', { n: 1 }));
});

test('[UX9] a duplicate name is refused with «این نام گرفته شده» and the sheet stays open @S10', async ({ godConsole, nodeGod, device }) => {
  const node = await nodeGod(await godConsole());
  await node.send('createGame', { theme: 'b' });
  await node.send('addPlayer', { newProfile: { name: 'سارا', avatar: null } });
  const phone = await device('/');
  await joinNew(phone, 'سارا');
  const sheet = phone.locator('[data-sheet="new"]');
  await expect(sheet.locator('.join-refusal')).toHaveText(t('refusal.nameTaken'));
  await expect(sheet).toBeVisible();
});

test("[UX8] a new player's photo is shrunk on a canvas to at most 512 px and shows on the phone and the public screen @S10", async ({ godConsole, nodeGod, device, srv }) => {
  const node = await nodeGod(await godConsole());
  await node.send('createGame', { theme: 'b' });
  const screen = await device('/screen');
  const phone = await device('/');
  await phone.locator('[data-action="new-player"]').click();
  await phone.locator('[data-sheet="new"] input[type=file]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: await bigPng(phone) });
  await expect(phone.locator('[data-sheet="new"] .b-photo img')).toBeVisible();
  await phone.locator('input#new-player-name').fill('سارا');
  await phone.locator('[data-action="go"]').click();
  await toLobby(phone);
  const img = phone.locator('[data-arrival] img');
  await expect(img).toHaveAttribute('src', /^\/avatars\/.+\.jpg$/);
  const src = (await img.getAttribute('src')) as string;
  const res = await phone.request.get(`${srv.url}${src}`);
  expect(res.headers()['content-type']).toBe('image/jpeg');
  const size = await img.evaluate((i: HTMLImageElement) => i.decode().then(() => [i.naturalWidth, i.naturalHeight]));
  expect(Math.max(...size)).toBe(512);
  await expect(screen.locator('[data-arrival] img')).toHaveAttribute('src', src);
});

test('[UX8] a profile claimed by one phone is greyed on a second phone and cannot be tapped @S10', async ({ godConsole, nodeGod, device }) => {
  const node = await nodeGod(await godConsole());
  await node.send('createGame', { theme: 'b' });
  await node.send('addPlayer', { newProfile: { name: 'سارا', avatar: null } });
  const first = await device('/');
  const second = await device('/');
  const tile = (p: typeof first) => p.locator('[data-profile]', { hasText: 'سارا' });
  await expect(tile(second)).toBeEnabled();
  await tile(first).click();
  await toLobby(first);
  await expect(tile(second)).toBeDisabled();
  await expect(tile(second)).toContainText(t('player.join.taken'));
});

test('[UX8] the phone offers its last profile first in the next game @S10', async ({ godConsole, nodeGod, device }) => {
  const node = await nodeGod(await godConsole());
  await node.send('createGame', { theme: 'b' });
  for (const name of ['علی', 'مریم']) await node.send('addPlayer', { newProfile: { name, avatar: null } });
  const phone = await device('/');
  await joinNew(phone, 'سارا');
  await toLobby(phone);
  await node.send('closeGame');
  await node.send('createGame', { theme: 'b' });
  const first = phone.locator('[data-profile]').first();
  await expect(first).toContainText('سارا');
  await expect(first).toContainText(t('player.join.last'));
  // A claimed profile is remembered too.
  await phone.locator('[data-profile]', { hasText: 'مریم' }).click();
  await toLobby(phone);
  await node.send('closeGame');
  await node.send('createGame', { theme: 'b' });
  await expect(phone.locator('[data-profile]').first()).toContainText('مریم');
});

test('[UX8] after God closes the game the phone shows the closed line and the join view @S10', async ({ godConsole, nodeGod, device }) => {
  const node = await nodeGod(await godConsole());
  const phone = await device('/');
  await expect(phone.locator('[data-screen="join"]')).toContainText(t('player.join.none'));
  await node.send('createGame', { theme: 'b' });
  await joinNew(phone, 'سارا');
  await toLobby(phone);
  await node.send('closeGame');
  await expect(phone.locator('[data-screen="join"]')).toContainText(t('player.join.closed'));
  await node.send('createGame', { theme: 'b' });
  await expect(phone.locator('[data-screen="join"]')).toContainText(t('player.join.hint'));
  await expect(phone.locator('[data-screen="join"]')).not.toContainText(t('player.join.closed'));
});
