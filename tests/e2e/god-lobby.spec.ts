// The God console before dealing: pairing, create, lobby, setup, seating.
import { t } from '../../src/client/shared/i18n.ts';
import { expect, fullHeight, test } from './fixtures.ts';

test.use({ room: 'game' });

test('[UX13] God pairs, the create screen pre-selects B with A and C greyed, and the public page takes theme b @S9', async ({ device, godConsole, nodeGod }) => {
  const god = await godConsole();
  await expect(god.locator('[data-screen="create"]')).toBeVisible();
  await expect(god.locator('[data-theme-choice="b"]')).toHaveAttribute('aria-pressed', 'true');
  // S15 built theme A and S16 built C: all three are enabled.
  await expect(god.locator('[data-theme-choice="a"]')).toBeEnabled();
  await expect(god.locator('[data-theme-choice="c"]')).toBeEnabled();
  await expect(god.locator('[data-theme-choice="c"]')).not.toContainText(t('theme.comingSoon'));
  const screen = await device('/screen');
  await god.locator('[data-action="create"]').click();
  await expect(god.locator('[data-screen="lobby"]')).toBeVisible();
  await expect(screen.locator('[data-view="game"]')).toBeVisible();
  await expect(screen.locator('html')).toHaveAttribute('data-theme', 'b');
  // B is also the default, so follow the game to another theme and back: the page really takes the game's theme.
  const node = await nodeGod(god);
  await node.send('changeTheme', { theme: 'c' });
  await expect(screen.locator('html')).toHaveAttribute('data-theme', 'c');
  await node.send('changeTheme', { theme: 'b' });
  await expect(screen.locator('html')).toHaveAttribute('data-theme', 'b');
});

test('[UX8] four phones join and God adds two phoneless players, one saved and one new; the lobby shows who has a phone @S9', async ({ godConsole, nodeGod, phone }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await node.send('createGame', { theme: 'b' });
  // A saved profile that is not in the game: added once, then removed.
  await node.send('addPlayer', { newProfile: { name: 'بهرام', avatar: null } });
  await node.send('removePlayer', { playerId: node.view().game?.players[0].id });
  for (const name of ['سارا', 'علی', 'مریم', 'رضا']) await phone(name);

  await god.locator('.add-player').click();
  await god.locator('[data-sheet="add"] [data-profile]', { hasText: 'بهرام' }).click();
  await expect(god.locator('[data-player]')).toHaveCount(5);
  await god.locator('.add-player').click();
  await god.locator('input#new-name').fill('Sara B');
  await god.locator('.add-go').click();

  await expect(god.locator('[data-player]')).toHaveCount(6);
  await expect(god.locator('[data-player][data-phone="yes"]')).toHaveCount(4);
  await expect(god.locator('[data-player][data-phone="no"]')).toHaveCount(2);
  await expect(god.locator('[data-player][data-phone="yes"]').first()).toContainText(t('god.lobby.hasPhone'));
  await expect(god.locator('[data-player][data-phone="no"]').first()).toContainText(t('god.lobby.noPhone'));
});

test("[UX8] God replaces a player's photo with a JPEG made on a canvas and removes it again @S9", async ({ godConsole, nodeGod, srv }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await node.send('createGame', { theme: 'b' });
  await node.addPlayers(1);
  const png = await god.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 1400;
    c.height = 900;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = '#36c2b7';
    g.fillRect(0, 0, 1400, 900);
    g.fillStyle = '#dcbb67';
    g.fillRect(300, 200, 700, 500);
    return c.toDataURL('image/png').split(',')[1];
  });
  await god.locator('[data-player]').click();
  await god.locator('[data-sheet="player"] input[type=file]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  const img = god.locator('[data-player] img');
  await expect(img).toHaveAttribute('src', /^\/avatars\/.+\.jpg$/);
  const res = await god.request.get(`${srv.url}${await img.getAttribute('src')}`);
  expect(res.headers()['content-type']).toBe('image/jpeg');
  expect(await img.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBe(512);

  await god.locator('[data-sheet="player"] .photo-remove').click();
  await expect(god.locator('[data-player] img')).toHaveCount(0);
});

test("[UX8] God releases a claim and the phone's player shows as without a phone @S9", async ({ godConsole, nodeGod, phone }) => {
  const god = await godConsole();
  await (await nodeGod(god)).send('createGame', { theme: 'b' });
  await phone('سارا');
  await expect(god.locator('[data-player][data-phone="yes"]')).toHaveCount(1);
  await god.locator('[data-player]').click();
  await god.locator('[data-sheet="player"] .release').click();
  await expect(god.locator('[data-player][data-phone="no"]')).toHaveCount(1);
});

test('[F1] eight players with four mafia show the refusal and confirm is disabled @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await node.send('createGame', { theme: 'b' });
  await node.addPlayers(8);
  await god.locator('[data-tab="setup"]').click();
  await expect(god.locator('[data-chip="refusal"][data-key="mafiaNotFewer"]')).toHaveText(t('refusal.mafiaNotFewer', { mafia: 4, citizens: 4 }));
  await expect(god.locator('[data-action="confirm"]')).toBeDisabled();
  // On a full-height phone the chips leave the citizen roles in view.
  await fullHeight(god);
  await god.locator('[data-tab="setup"]').click();
  await expect(god.locator('[data-role="doctor"]')).toBeInViewport({ ratio: 1 });
});

test('[F1] twelve players with two mafia confirm with the mafia warning visible @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await node.send('createGame', { theme: 'b' });
  await node.addPlayers(12);
  await god.locator('[data-tab="setup"]').click();
  const minus = god.locator('[data-role="simpleMafia"] [data-step="-1"]');
  await minus.click();
  await expect(god.locator('[data-role="simpleMafia"]')).toContainText('۱');
  await minus.click();
  const warning = god.locator('[data-chip="warning"][data-key="mafiaSuggestion"]');
  await expect(warning).toHaveText(t('warning.mafiaSuggestion', { players: 12, suggested: 4 }));
  await god.locator('[data-action="confirm"]').click();
  await expect(god.locator('.confirmed')).toHaveText(t('god.setup.confirmed'));
  await expect(warning).toBeVisible();
});

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

test('[UX3] tapping C, A, F, B, E, D gives seats 1 to 6 in that order; undo last removes D @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await node.send('createGame', { theme: 'b' });
  for (const name of LETTERS) await node.send('addPlayer', { newProfile: { name, avatar: null } });
  await god.locator('[data-tab="seats"]').click();
  const order = ['C', 'A', 'F', 'B', 'E', 'D'];
  for (const [i, name] of order.entries()) {
    await god.locator('[data-unseated]', { hasText: name }).click();
    await expect(god.locator(`[data-seat="${i + 1}"]`)).toContainText(name);
  }
  await expect(god.locator('[data-seat] bdi')).toHaveText(order);
  await god.locator('.undo-last').click();
  await expect(god.locator('[data-seat] bdi')).toHaveText(order.slice(0, 5));
  await expect(god.locator('[data-unseated]')).toHaveText([/D/]);
});

test('[UX3] moving B from seat 4 to seat 2 shifts the seats in between @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await node.send('createGame', { theme: 'b' });
  for (const name of LETTERS) await node.send('addPlayer', { newProfile: { name, avatar: null } });
  const ids = node.view().game?.players.map((p) => p.id) ?? [];
  const at = (name: string) => ids[LETTERS.indexOf(name)];
  await node.send('setSeats', { order: ['A', 'C', 'D', 'B', 'E', 'F'].map(at) });
  await god.locator('[data-tab="seats"]').click();
  await god.locator('[data-seat="4"]').click();
  await expect(god.locator('.move-hint')).toContainText('B');
  await god.locator('[data-seat="2"]').click();
  await expect(god.locator('[data-seat] bdi')).toHaveText(['A', 'B', 'C', 'D', 'E', 'F']);
});

test('[F1] the deal button shows why it waits, then deals automatically @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await node.send('createGame', { theme: 'b' });
  const ids = await node.addPlayers(8);
  await node.send('changeSettings', { patch: { roleList: ['godfather', 'simpleMafia', 'doctor', 'detective'] } });
  const deal = god.locator('[data-action="deal"]');
  await expect(deal).toBeDisabled();
  await expect(god.locator('.why')).toHaveText(t('refusal.setupNotConfirmed'));
  await god.locator('[data-tab="setup"]').click();
  await god.locator('[data-action="confirm"]').click();
  await god.locator('[data-tab="seats"]').click();
  await expect(deal).toBeDisabled();
  await expect(god.locator('.why')).toHaveText(t('refusal.seatsIncomplete', { seated: 0, total: 8 }));
  await node.send('setSeats', { order: ids });
  await expect(deal).toBeEnabled();
  await deal.click();
  await expect(god.locator('[data-screen="dealt"]')).toBeVisible();
  await expect(god.locator('[data-screen="dealt"]')).toContainText(t('god.dealt.auto'));
  expect(node.view().game?.players.every((p) => !!p.role)).toBe(true);
});

test('[UX7] a second God device asks and the first allows it from the game console @S9', async ({ device, godConsole }) => {
  const first = await godConsole();
  const second = await device('/god');
  await second.locator('.pair-ask button').click();
  await expect(first.locator('.request')).toContainText(t('pair.requestTitle'));
  await first.locator('.btn--allow').click();
  await expect(second.locator('[data-screen="create"]')).toBeVisible();
  await expect(first.locator('.request')).toHaveCount(0);
});
