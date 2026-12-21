// Theme A, «شب نوآر» (S15): the pick and its lock, every screen drawn by A, the Simple game, reduced motion, digits.
import type { PlayerView } from '../../src/views/index.ts';
import { roleName } from '../../src/client/shared/content.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test, untilView, visibleText } from './fixtures.ts';
import { phoneOf } from './s10-helpers.ts';
import { gameOf, hold, walk } from './s11-helpers.ts';
import { expectStage, livingWithout, vote } from './s13-helpers.ts';
import { animatedProperties, byRole, drawnByA, MOVES, publishAll, SMALL, toDayA } from './s15-helpers.ts';

test.use({ room: 'game' });

test('[UX10] God can pick «شب نوآر» when creating a game; phones and the laptop show theme A\'s lobby; «پرونده» stays greyed; after dealing the theme is fixed @S15', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(120_000);
  const god = await godConsole();
  await expect(god.locator('[data-theme-choice="a"]')).toBeEnabled();
  await expect(god.locator('[data-theme-choice="c"]')).toBeEnabled();
  await expect(god.locator('[data-theme-choice="c"]')).not.toContainText(t('theme.comingSoon'));
  await god.locator('[data-theme-choice="a"]').click();
  await expect(god.locator('[data-theme-choice="a"]')).toHaveAttribute('aria-pressed', 'true');
  const screen = await device('/screen');
  await god.locator('[data-action="create"]').click();
  await expect(god.locator('[data-screen="lobby"]')).toBeVisible();
  await expect(god.locator('.segment', { hasText: t('theme.a') })).toBeEnabled();
  await expect(god.locator('.segment', { hasText: t('theme.c') })).toBeEnabled();
  const node = await nodeGod(god);
  const ids = await node.addPlayers(8);
  const phone = await phoneOf(device, srv, ids[0]);
  await expect(screen.locator('[data-screen="lobby"]')).toBeVisible();
  await expect(phone.locator('[data-screen="lobby"]')).toBeVisible();
  await drawnByA(screen, 'laptop lobby');
  await drawnByA(phone, 'phone lobby');
  await node.send('changeTheme', { theme: 'b' });
  for (const p of [screen, phone]) {
    await expect(p.locator('html')).toHaveAttribute('data-theme', 'b');
    await expect(p.locator('[data-layout="a"]')).toHaveCount(0);
  }
  await node.send('changeTheme', { theme: 'a' });
  for (const p of [screen, phone]) await expect(p.locator('[data-screen="lobby"][data-layout="a"]')).toBeVisible();
  await node.send('changeSettings', { patch: { roleList: SMALL, cards: [] } });
  await node.send('setSeats', { order: ids });
  await node.send('confirmSetup');
  await node.send('deal');
  await expect(node.send('changeTheme', { theme: 'b' })).rejects.toThrow(/themeLocked/);
  await expect(phone.locator('[data-screen="home"][data-layout="a"]')).toBeVisible();
  await expect(screen.locator('[data-layout="a"]')).toBeVisible();
  await expect(screen.locator('html')).toHaveAttribute('data-theme', 'a');
});

test('[UX10] every player and public screen of a theme-A game is drawn by theme A: lobby, role card, night, morning, day, vote, midday, lottery, card, out and end @S15', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(240_000);
  const node = await nodeGod(await godConsole());
  let screen!: Awaited<ReturnType<typeof device>>;
  let lobbyPhone!: Awaited<ReturnType<typeof device>>;
  let A = '';
  let B = '';
  await toDayA(node, 8, SMALL, { cards: ['greenPath'], timersSec: { long: 60, challenge: 30, defense: 2 } }, 1, async (ids) => {
    screen = await device('/screen');
    lobbyPhone = await phoneOf(device, srv, ids[0]);
    await expect(screen.locator('[data-screen="lobby"]')).toBeVisible();
    await expect(lobbyPhone.locator('[data-screen="lobby"]')).toBeVisible();
    await drawnByA(screen, 'laptop lobby');
    await drawnByA(lobbyPhone, 'phone lobby');
  });
  [A, B] = [livingWithout(node, SMALL, 0), livingWithout(node, SMALL, 1)];
  const speaker = await phoneOf(device, srv, gameOf(node).players.find((p) => p.id !== A && p.id !== B && p.alive && p.role === 'doctor')?.id as string);
  const drawerPhone = await phoneOf(device, srv, A);
  const pageB = await phoneOf(device, srv, B);
  // The role card at rest and held, the board.
  await expect(speaker.locator('[data-role-card]')).toBeVisible();
  await drawnByA(speaker, 'phone role card');
  await speaker.locator('[data-role-card]').hover();
  await speaker.mouse.down();
  await expect(speaker.locator('[data-role-face]')).toBeVisible();
  await speaker.mouse.up();
  await expect(screen.locator('[data-screen="board"]')).toBeVisible();
  await drawnByA(screen, 'laptop day board');
  // Night and morning.
  await node.send('callNight');
  await expect(screen.locator('[data-screen="night"]')).toBeVisible();
  await expect(speaker.locator('[data-screen="night"]')).toBeVisible();
  await drawnByA(screen, 'laptop night');
  await drawnByA(speaker, 'phone night');
  await walk(node);
  await node.send('confirmNight');
  await expect(screen.locator('[data-screen="morning"]')).toBeVisible();
  await drawnByA(screen, 'laptop morning');
  await publishAll(node);
  await node.send('startDay', { startSeat: 1 });
  await expect(screen.locator('[data-screen="board"]')).toBeVisible();
  // A speaker's turn: the ring.
  await node.send('startSpeaker', { playerId: gameOf(node).players.find((p) => p.id === A)?.id });
  await expect(drawerPhone.locator('[data-screen="turn"]')).toBeVisible();
  await drawnByA(drawerPhone, 'phone turn');
  await expect(screen.locator('[data-ring][data-remaining-ms]')).toBeVisible();
  await drawnByA(screen, 'laptop day ring');
  // The vote and its tally.
  await node.send('openVote', { kind: 'accusation' });
  await node.send('setVoteCounts', { counts: { [A]: 5, [B]: 5 } });
  await node.send('postTally');
  await expect(screen.locator('[data-tally]')).toBeVisible();
  await drawnByA(screen, 'laptop vote');
  await node.send('applyVote');
  await expect(screen.locator('[data-outcome]')).toBeVisible();
  await drawnByA(screen, 'laptop outcome');
  // Midday: the last defense, then the closed vote.
  await expectStage(node, 'defense');
  await node.send('startSpeaker', { playerId: A });
  await expect(screen.locator('[data-ring][data-remaining-ms]')).toHaveCount(0, { timeout: 8000 });
  await node.send('startSpeaker', { playerId: B });
  await expect(screen.locator('[data-screen="midday"]')).toBeVisible({ timeout: 8000 });
  await drawnByA(screen, 'laptop midday');
  await node.send('openVote', { kind: 'elimination' });
  await node.send('setVoteCounts', { counts: { [A]: 3, [B]: 3 } });
  await node.send('applyVote');
  await expectStage(node, 'lottery');
  await expect(screen.locator('[data-lottery]')).toBeVisible();
  await drawnByA(screen, 'laptop lottery');
  await node.send('shuffleLottery');
  await node.send('pickLottery', { playerId: A, card: 1 });
  if (gameOf(node).published.lottery?.picks.every((p) => !p.red)) await node.send('pickLottery', { playerId: B, card: 2 });
  const out = gameOf(node).players.find((p) => !p.alive && (p.id === A || p.id === B))?.id as string;
  const outPhone = out === A ? drawerPhone : pageB;
  await expect(outPhone.locator('[data-out]')).toBeVisible();
  await drawnByA(outPhone, 'phone out');
  // The last-move card, secret and published.
  await node.send('drawCard', { playerId: out });
  await expect(outPhone.locator('[data-last-move]')).toBeVisible();
  await drawnByA(outPhone, 'phone card');
  await node.send('setCardChoice', { choice: { target: byRole(node, 'doctor') } });
  await node.send('publishCard');
  await expect(screen.locator('[data-published-card]')).toBeVisible();
  await drawnByA(screen, 'laptop card');
  // The end: night, a new day, the Godfather voted out.
  await node.send('callNight');
  await walk(node);
  await node.send('confirmNight');
  await publishAll(node);
  await node.send('startDay', { startSeat: gameOf(node).players.find((p) => p.alive)?.seat as number });
  const godfather = byRole(node, 'godfather');
  await vote(node, 'accusation', { [godfather]: 'need' });
  await vote(node, 'elimination', { [godfather]: 'need' });
  await node.send('endGame');
  await expect(screen.locator('[data-screen="end"]')).toBeVisible();
  await expect(outPhone.locator('[data-screen="end"]')).toBeVisible();
  await drawnByA(screen, 'laptop end');
  await drawnByA(outPhone, 'phone end');
  await drawnByA(lobbyPhone, 'phone end of a lobby phone');
});

test('[R32] in theme A a game with only Simple citizens and Simple mafia runs from lobby to the citizens\' win @S15', async ({ godConsole, nodeGod, device, srv, phone }) => {
  test.setTimeout(240_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await node.send('createGame', { theme: 'a' });
  const screen = await device('/screen');
  await expect(screen.locator('[data-screen="lobby"][data-layout="a"]')).toBeVisible();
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
  await expect(screen.locator('[data-screen="board"][data-layout="a"][data-stage]')).toBeVisible();
  for (const p of browserPhones) await expect(p.locator('[data-phase-title]')).toHaveText(t('phase.day', { n: 1 }));
  for (const p of node3) {
    await untilView(p.conn, (v) => !!(v as PlayerView).me?.ownRole);
    expect((p.conn.view as PlayerView).me?.ownRole).toBe(gameOf(node).players.find((x) => x.id === p.playerId)?.role);
  }
  const mafia = gameOf(node).players.filter((p) => p.role === 'simpleMafia').map((p) => p.id);
  expect(mafia).toHaveLength(2);
  await node.send('startSpeaker', { playerId: livingWithout(node, [], 0) });
  await vote(node, 'accusation', { [mafia[0]]: 'need' });
  await vote(node, 'elimination', { [mafia[0]]: 'need' });
  await expect(screen.locator(`[data-player="${mafia[0]}"][data-alive="no"]`)).toBeVisible();
  await node.send('callNight');
  const victim = gameOf(node).players.find((p) => p.alive && p.role === 'simpleCitizen')?.id as string;
  await expect(screen.locator('[data-screen="night"][data-layout="a"]')).toBeVisible();
  await walk(node, { mafia: victim });
  await node.send('confirmNight');
  await publishAll(node);
  await node.send('startDay', { startSeat: 1 });
  await expect(screen.locator('[data-screen="board"] [data-phase-title]')).toHaveText(t('phase.day', { n: 2 }));
  await vote(node, 'accusation', { [mafia[1]]: 'need' });
  await vote(node, 'elimination', { [mafia[1]]: 'need' });
  await expectStage(node, 'over');
  await hold(god, '[data-action="end-game"]', 1900);
  await expect(screen.locator('[data-screen="end"]')).toContainText(t('end.citizens'));
  for (const p of gameOf(node).players) await expect(screen.locator(`[data-end-player="${p.id}"]`)).toContainText(roleName(p.role as never));
  for (const p of browserPhones) await expect(p.locator('[data-screen="end"]')).toContainText(t('end.citizens'));
  for (const p of node3) await untilView(p.conn, (v) => (v as PlayerView).ended?.winner === 'citizen');
});

test('[UX10] with reduced motion theme A only fades: no running animation changes transform @S15', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(180_000);
  const node = await nodeGod(await godConsole());
  let screen!: Awaited<ReturnType<typeof device>>;
  let screenMotion!: Awaited<ReturnType<typeof device>>;
  await toDayA(node, 8, SMALL, { cards: ['greenPath'] }, 1, async () => {
    screen = await device('/screen');
    screenMotion = await device('/screen');
    await screen.emulateMedia({ reducedMotion: 'reduce' });
  });
  // The role card of a player who holds it: its face opens with a fade.
  const holder = await phoneOf(device, srv, byRole(node, 'doctor'));
  await holder.emulateMedia({ reducedMotion: 'reduce' });
  await holder.locator('[data-role-card]').hover();
  await holder.mouse.down();
  await expect(holder.locator('[data-layout="a"] [data-role-face]')).toBeVisible();
  expect((await animatedProperties(holder)).filter((p) => MOVES.includes(p))).toEqual([]);
  await holder.mouse.up();
  // The last-move card of the Godfather, voted out: it turns over with a fade only.
  const G = byRole(node, 'godfather');
  const drawer = await phoneOf(device, srv, G);
  await drawer.emulateMedia({ reducedMotion: 'reduce' });
  await vote(node, 'accusation', { [G]: 'need' });
  await vote(node, 'elimination', { [G]: 'need' });
  await node.send('drawCard', { playerId: G });
  await expect(drawer.locator('[data-layout="a"] [data-last-move]')).toBeVisible();
  expect((await animatedProperties(drawer)).filter((p) => MOVES.includes(p))).toEqual([]);
  // The end scene: a fade on the reduced page; the spotlight swells on the other.
  await node.send('endGame');
  await expect(screen.locator('[data-screen="end"][data-layout="a"]')).toBeVisible();
  await expect(screenMotion.locator('[data-screen="end"][data-layout="a"]')).toBeVisible();
  const reduced = await animatedProperties(screen);
  const full = await animatedProperties(screenMotion);
  expect(reduced.filter((p) => MOVES.includes(p))).toEqual([]);
  expect(reduced).toContain('opacity');
  expect(full.some((p) => MOVES.includes(p))).toBe(true);
});

test('[UX9] in theme A the timer, seats and counts show Persian digits and the timer digits use Lalezar @S15', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(120_000);
  const node = await nodeGod(await godConsole());
  const A = { id: '' };
  const pages: { phone?: Awaited<ReturnType<typeof device>>; screen?: Awaited<ReturnType<typeof device>> } = {};
  await toDayA(node, 8, SMALL, { cards: [] }, 1, async () => {
    pages.screen = await device('/screen');
    await expect(pages.screen.locator('[data-screen="lobby"]')).toBeVisible();
    // The lobby count and the arrivals on the laptop.
    expect(await visibleText(pages.screen)).not.toMatch(/[0-9]/);
  });
  const { screen } = pages;
  if (!screen) throw new Error('no screen');
  A.id = gameOf(node).players.find((p) => p.alive && p.id === livingWithout(node, SMALL, 0))?.id as string;
  const phone = await phoneOf(device, srv, A.id);
  await node.send('startSpeaker', { playerId: A.id });
  await expect(phone.locator('[data-ring] .a-ring__digits')).toBeVisible();
  await expect(screen.locator('[data-ring] .a-ring__digits')).toBeVisible();
  for (const p of [phone, screen]) {
    expect(await p.locator('[data-ring] .a-ring__digits').innerText()).toMatch(/^[۰-۹:\s]+$/);
    expect(await p.locator('[data-ring] .a-ring__digits').evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Lalezar');
    expect(await visibleText(p)).not.toMatch(/[0-9]/);
  }
  // Another phone, not on its turn, shows the table.
  const other = await phoneOf(device, srv, livingWithout(node, SMALL, 1));
  const seats = other.locator('[data-roster-row] .a-row__seat');
  await expect(seats.first()).toBeVisible();
  for (const text of await seats.allInnerTexts()) expect(text.trim()).toMatch(/^[۰-۹]*$/);
  await expect(screen.locator('[data-stage-line]')).toContainText('۸');
  await expect(screen.locator('[data-player] .a-seat__n').first()).toHaveText(/^[۰-۹]+$/);
});
