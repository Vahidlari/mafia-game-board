// Removing and deleting players (S27): the saved profile's «edit and delete» button, «delete for good» in a lobby
// player's sheet, the one-tap «remove from this game», and what stays as it was.
import type { Page } from '@playwright/test';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test, type NodeGod } from './fixtures.ts';
import { joinNew, toLobby } from './s10-helpers.ts';
import { hold } from './s11-helpers.ts';
import { endedBy, test as ended } from './s17-helpers.ts';

test.use({ room: 'game' });

const SARA = 'سارا';
const ALI = 'علی';

const tile = (god: Page, name: string) => god.locator('[data-player]', { hasText: name });
const profile = (page: Page, name: string) => page.locator('[data-profile]', { hasText: name });
const saved = (node: NodeGod) => node.view().profiles.map((p) => p.name);
const inGame = (node: NodeGod) => node.view().game?.players.map((p) => p.name) ?? [];
const closeSheet = (god: Page) => god.locator('.sheet__cancel').click();
const DELETE_PLAYER = '[data-sheet="player"] [data-action="delete-player"]';
const DELETE_PROFILE = '[data-sheet="add"] [data-action="delete-profile"]';

/** A lobby with these phoneless players. */
async function lobby(node: NodeGod, names: string[]): Promise<void> {
  await node.send('createGame', { theme: 'b' });
  for (const name of names) await node.send('addPlayer', { newProfile: { name, avatar: null } });
}

test('[UX17] each saved profile in the add-player sheet has a button that says edit and delete; a short press on delete keeps the profile, the hold deletes it from the sheet and from a phone\'s join list @S27', async ({ godConsole, nodeGod, device }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await lobby(node, [SARA, ALI]);
  for (const p of node.view().game?.players ?? []) await node.send('removePlayer', { playerId: p.id });
  const phone = await device('/');
  await expect(profile(phone, SARA)).toBeVisible();

  await god.locator('.add-player').click();
  const sheet = god.locator('[data-sheet="add"]');
  await expect(sheet.locator('.profile__edit')).toHaveText([t('god.profile.edit'), t('god.profile.edit')]);
  await sheet.locator('li', { hasText: SARA }).locator('.profile__edit').click();
  await hold(god, DELETE_PROFILE, 300);
  await expect(sheet.locator('[data-profile]', { hasText: SARA })).toBeVisible();
  expect(saved(node)).toContain(SARA);

  await hold(god, DELETE_PROFILE, 1900);
  await expect(sheet.locator('[data-profile]')).toHaveText([new RegExp(ALI)]);
  await expect(profile(phone, SARA)).toHaveCount(0);
  await expect(profile(phone, ALI)).toBeVisible();
  expect(saved(node)).toEqual([ALI]);
});

test('[UX17] in the lobby one held action removes a joined player and deletes the profile: the public screen, God\'s list, the add-player sheet, another phone\'s join list and his own phone no longer show him; a short press changes nothing @S27', async ({ godConsole, nodeGod, device }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await lobby(node, [ALI]);
  const screen = await device('/screen');
  const own = await device('/');
  await joinNew(own, SARA);
  await toLobby(own);
  const other = await device('/');
  await expect(profile(other, SARA)).toBeVisible();
  await expect(screen.locator('[data-arrival]', { hasText: SARA })).toBeVisible();

  await tile(god, SARA).click();
  await expect(god.locator(DELETE_PLAYER)).toHaveText(t('god.player.delete'));
  await expect(god.locator('[data-sheet="player"]')).toContainText(t('god.player.deleteHold'));
  await hold(god, DELETE_PLAYER, 300);
  await expect(god.locator(DELETE_PLAYER)).toBeVisible();
  expect(inGame(node)).toEqual([ALI, SARA]);
  expect(saved(node)).toContain(SARA);

  await hold(god, DELETE_PLAYER, 1900);
  await expect(god.locator('[data-sheet="player"]')).toHaveCount(0);
  await expect(tile(god, SARA)).toHaveCount(0);
  await expect(tile(god, ALI)).toBeVisible();
  await expect(screen.locator('[data-arrival]', { hasText: SARA })).toHaveCount(0);
  await expect(screen.locator('[data-arrival]', { hasText: ALI })).toBeVisible();
  await expect(own.locator('[data-screen="join"]')).toBeVisible();
  for (const phone of [own, other]) {
    await expect(profile(phone, ALI)).toBeVisible();
    await expect(profile(phone, SARA)).toHaveCount(0);
  }
  await god.locator('.add-player').click();
  await expect(god.locator('[data-sheet="add"]')).toBeVisible();
  await expect(profile(god, SARA)).toHaveCount(0);
  expect(saved(node)).toEqual([ALI]);
});

test('[UX17] remove from this game takes one tap, leaves the public screen, keeps the saved profile and can be undone from the toast @S27', async ({ godConsole, nodeGod, device }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await lobby(node, [ALI, SARA]);
  const screen = await device('/screen');
  await expect(screen.locator('[data-arrival]', { hasText: SARA })).toBeVisible();

  await tile(god, SARA).click();
  const remove = god.locator('[data-sheet="player"] .remove');
  await expect(remove).toHaveText(t('god.player.remove'));
  await expect(remove).not.toHaveClass(/btn--reject/);
  await expect(god.locator(DELETE_PLAYER)).toHaveClass(/btn--reject/);
  await remove.click();
  await expect(tile(god, SARA)).toHaveCount(0);
  await expect(screen.locator('[data-arrival]', { hasText: SARA })).toHaveCount(0);
  await expect(screen.locator('[data-arrival]', { hasText: ALI })).toBeVisible();
  expect(saved(node)).toContain(SARA);
  await god.locator('.add-player').click();
  await expect(profile(god, SARA)).toBeVisible();
  await closeSheet(god);

  await god.locator('.undo-toast .undo-btn').click();
  await expect(tile(god, SARA)).toBeVisible();
  await expect(screen.locator('[data-arrival]', { hasText: SARA })).toBeVisible();
});

test('[UX17] after delete for good no undo toast shows; undo from the log brings the player back to the game without a saved profile, and he can be deleted again without a refusal @S27', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await lobby(node, [ALI, SARA]);
  await tile(god, SARA).click();
  await hold(god, DELETE_PLAYER, 1900);
  await expect(tile(god, SARA)).toHaveCount(0);
  await expect.poll(() => saved(node)).toEqual([ALI]);
  await expect(god.locator('.undo-toast')).toHaveCount(0);

  await god.locator('.menu-btn').click();
  await god.locator('[data-action="log"]').click();
  await god.locator('[data-action="log-undo"]').click();
  await closeSheet(god);
  await expect(tile(god, SARA)).toBeVisible();
  expect(saved(node)).toEqual([ALI]);

  await tile(god, SARA).click();
  await hold(god, DELETE_PLAYER, 1900);
  await expect(tile(god, SARA)).toHaveCount(0);
  await expect.poll(() => inGame(node)).toEqual([ALI]);
  // A refusal would come with the command's answer and stay for seconds.
  await god.waitForTimeout(500);
  await expect(god.locator('[data-refusal]')).toHaveCount(0);
});

test("[UX17] after dealing God has no remove or delete control, and deleting a player's profile is refused @S27", async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await node.send('createGame', { theme: 'b' });
  const ids = await node.addPlayers(8);
  await node.send('changeSettings', { patch: { roleList: ['godfather', 'simpleMafia', 'doctor', 'detective'] } });
  await node.send('setSeats', { order: ids });
  await node.send('confirmSetup');
  await node.send('deal');
  await expect(god.locator('[data-screen="dealt"]')).toBeVisible();
  await expect(god.locator('button[data-player], .add-player, .remove, [data-action="delete-player"], [data-action="delete-profile"]')).toHaveCount(0);
  const profileId = node.view().game?.players[0].profileId as string;
  await expect(node.send('deleteProfile', { profileId })).rejects.toThrow('profileInGame');
  expect(node.view().profiles.map((p) => p.profileId)).toContain(profileId);
});

ended('[UX17] deleting a profile leaves the finished games as they were: the history still lists him by name and role @S27', async ({ godConsole, srv, ctl }) => {
  ended.setTimeout(120_000);
  const god = await godConsole();
  const view = await endedBy(srv, god);
  const gameId = view.game?.id as string;
  const name = view.game?.players[0].name as string;
  await ctl.restart();
  await expect(god.locator('[data-screen="create"]')).toBeVisible({ timeout: 15_000 });
  const row = god.locator(`[data-history-game="${gameId}"]`);
  const player = row.locator('[data-history-player]').filter({ has: god.locator('bdi', { hasText: new RegExp(`^${name}$`) }) });
  await row.locator('[data-action="history-open"]').click();
  await expect(player).toHaveCount(1);
  const before = (await player.textContent()) as string;

  await god.locator('[data-action="create"]').click();
  await god.locator('.add-player').click();
  const item = god.locator('[data-sheet="add"] li').filter({ has: god.locator('bdi', { hasText: new RegExp(`^${name}$`) }) });
  await item.locator('.profile__edit').click();
  await hold(god, DELETE_PROFILE, 1900);
  await expect(item).toHaveCount(0);
  await expect(god.locator('[data-sheet="add"] [data-profile]')).toHaveCount(11);
  await closeSheet(god);

  await god.locator('.menu-btn').click();
  await hold(god, '[data-action="close-game"]', 1900);
  await expect(god.locator('[data-screen="create"]')).toBeVisible();
  await row.locator('[data-action="history-open"]').click();
  await expect(row.locator('[data-history-player]')).toHaveCount(12);
  await expect(player).toHaveCount(1);
  await expect(player).toHaveText(before);
});
