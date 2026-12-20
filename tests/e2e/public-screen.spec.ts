// The laptop screen, and the rule that neither it nor a phone ever sends a game command.
import { toFaDigits } from '../../src/client/shared/format.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test } from './fixtures.ts';
import { joinNew, press, recordFrames, recordText, ROLE_NAMES, seenText, toLobby } from './s10-helpers.ts';

test.use({ room: 'game' });

test('[UX4] the player and public pages send no command frame from join to close @S10', async ({ godConsole, nodeGod, device }) => {
  const node = await nodeGod(await godConsole());
  await node.send('createGame', { theme: 'b' });
  const ids = await node.addPlayers(11);
  const sent: string[] = [];
  const record = async (page: Parameters<typeof recordFrames>[0]) => recordFrames(page, sent);
  const screen = await device('/screen', record);
  const phone = await device('/', record);
  await joinNew(phone, 'مهتاب');
  await toLobby(phone);
  const me = node.view().game?.players.at(-1)?.id as string;
  await node.send('setSeats', { order: [...ids, me] });
  await node.send('confirmSetup');
  await node.send('deal');
  await press(phone, '[data-role-card]');
  await phone.mouse.up();
  await phone.locator('[data-action="reference"]').click();
  await phone.locator('[data-action="back"]').click();
  await node.send('startNight');
  await expect(screen.locator('[data-screen="night"]')).toBeVisible();
  await node.send('closeGame');
  await expect(screen.locator('[data-screen="waiting"]')).toBeVisible();
  expect(sent.some((f) => f.includes('"frame":"join"'))).toBe(true);
  expect(sent.filter((f) => f.includes('"frame":"command"'))).toEqual([]);
});

test('[UX9] the public lobby shows the QR SVG and the address in an LTR box with Latin digits, and no PIN @S10', async ({ godConsole, nodeGod, device, srv }) => {
  const node = await nodeGod(await godConsole());
  await node.send('createGame', { theme: 'b' });
  const screen = await device('/screen');
  await expect(screen.locator('[data-screen="lobby"]')).toContainText(t('public.lobby.empty'));
  await expect(screen.locator('.public-qr svg')).toBeVisible();
  const address = screen.locator('[data-latin="address"]');
  await expect(address).toHaveAttribute('dir', 'ltr');
  await expect(address).toHaveText(new RegExp(`^http://127\\.0\\.0\\.1:${srv.port}`));
  const text = await screen.evaluate(() => document.body.textContent ?? '');
  expect(text).not.toContain(srv.code());
  expect(text).not.toContain(toFaDigits(srv.code()));
});

test('[SECRECY:public] through no game, lobby, deal, night and close, the public page holds no role name and no PIN @S10', async ({ godConsole, nodeGod, device, srv }) => {
  const screen = await device('/screen', recordText);
  await expect(screen.locator('[data-screen="waiting"]')).toContainText(t('public.none'));
  const pin = srv.code();
  const node = await nodeGod(await godConsole());
  await node.send('createGame', { theme: 'b' });
  const ids = await node.addPlayers(12);
  await expect(screen.locator('[data-arrival]')).toHaveCount(12);
  await node.send('setSeats', { order: ids });
  await node.send('confirmSetup');
  await node.send('deal');
  await expect(screen.locator('[data-screen="board"]')).toContainText(t('public.dealt'));
  await expect(screen.locator('[data-seat]')).toHaveCount(12);
  await node.send('startNight');
  await expect(screen.locator('[data-screen="night"]')).toBeVisible();
  await node.send('closeGame');
  await expect(screen.locator('[data-screen="waiting"]')).toBeVisible();
  const seen = await seenText(screen);
  for (const name of ROLE_NAMES) expect(seen).not.toContain(name);
  expect(seen).not.toContain(pin);
  expect(seen).not.toContain(toFaDigits(pin));
});
