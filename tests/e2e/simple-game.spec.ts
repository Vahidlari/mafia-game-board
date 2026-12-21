// A whole game of Simple citizens and Simple mafia, from the lobby to the citizens' win (S14): God's console in a
// browser, two browser phones, three Node phones, one player without a phone and the laptop.
import type { PlayerView } from '../../src/views/index.ts';
import { roleName } from '../../src/client/shared/content.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test, untilView } from './fixtures.ts';
import { phoneOf } from './s10-helpers.ts';
import { gameOf, hold, walk } from './s11-helpers.ts';
import { expectStage, livingWithout, vote } from './s13-helpers.ts';
import { publishAll } from './s14-helpers.ts';

test.use({ room: 'game' });

test('[R32] a game with only Simple citizens and Simple mafia runs from lobby to the citizens\' win @S14', async ({ godConsole, nodeGod, device, srv, phone }) => {
  test.setTimeout(240_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await node.send('createGame', { theme: 'b' });
  const screen = await device('/screen');
  await expect(screen.locator('[data-screen="lobby"]')).toBeVisible();
  const node3 = [await phone('رضا'), await phone('نگار'), await phone('امید')];
  const added = await node.addPlayers(3);
  const ids = gameOf(node).players.map((p) => p.id);
  expect(ids).toHaveLength(6);
  await node.send('changeSettings', { patch: { roleList: ['simpleMafia', 'simpleMafia'], cards: [] } });
  await node.send('setSeats', { order: ids });
  await node.send('confirmSetup');
  const browserIds = added.filter((id) => !node3.some((p) => p.playerId === id)).slice(0, 2);
  const browserPhones = await Promise.all(browserIds.map((id) => phoneOf(device, srv, id)));
  await node.send('deal');
  await node.send('startNight');
  await walk(node);
  await node.send('startDay', { startSeat: 1 });
  await expect(screen.locator('[data-screen="board"][data-stage]')).toBeVisible();
  for (const p of browserPhones) await expect(p.locator('.b-phase')).toHaveText(t('phase.day', { n: 1 }));
  // The mafia, as the Node phones' own roles and God's record tell.
  for (const p of node3) {
    await untilView(p.conn, (v) => !!(v as PlayerView).me?.ownRole);
    expect((p.conn.view as PlayerView).me?.ownRole).toBe(gameOf(node).players.find((x) => x.id === p.playerId)?.role);
  }
  const mafia = gameOf(node).players.filter((p) => p.role === 'simpleMafia').map((p) => p.id);
  expect(mafia).toHaveLength(2);
  // Day 1: the first mafia player is voted out.
  await node.send('startSpeaker', { playerId: livingWithout(node, [], 0) });
  await vote(node, 'accusation', { [mafia[0]]: 'need' });
  await vote(node, 'elimination', { [mafia[0]]: 'need' });
  await expect(screen.locator(`[data-player="${mafia[0]}"][data-alive="no"]`)).toBeVisible();
  // Night 1: the mafia shoot a citizen.
  await node.send('callNight');
  const victim = gameOf(node).players.find((p) => p.alive && p.role === 'simpleCitizen')?.id as string;
  await expect(screen.locator('[data-screen="night"]')).toBeVisible();
  await walk(node, { mafia: victim });
  await node.send('confirmNight');
  await publishAll(node);
  await node.send('startDay', { startSeat: 1 });
  await expect(screen.locator('.title')).toHaveText(t('phase.day', { n: 2 }));
  await vote(node, 'accusation', { [mafia[1]]: 'need' });
  await vote(node, 'elimination', { [mafia[1]]: 'need' });
  await expectStage(node, 'over');
  await hold(god, '[data-action="end-game"]', 1900);
  await expect(screen.locator('[data-screen="end"]')).toContainText(t('end.citizens'));
  for (const p of gameOf(node).players) await expect(screen.locator(`[data-end-player="${p.id}"]`)).toContainText(roleName(p.role as never));
  for (const p of browserPhones) await expect(p.locator('[data-screen="end"]')).toContainText(t('end.citizens'));
  for (const p of node3) await untilView(p.conn, (v) => (v as PlayerView).ended?.winner === 'citizen');
});
