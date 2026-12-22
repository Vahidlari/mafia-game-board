// S26: the night shot is confirmed. A tap on the mafia step only selects; the big button names the shot and sends
// the night on.
import type { Page } from '@playwright/test';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, fullHeight, test, type NodeGod } from './fixtures.ts';
import { seated } from './s10-helpers.ts';
import { byRole, firstNight, gameOf, next, onStep, TWELVE, walk } from './s11-helpers.ts';
import { button, citizens, endByMafiaOut, LONG_NAMES, namedNight, shotText, staysOnMafia, tile } from './s26-helpers.ts';

test.use({ room: 'game' });

/** Two taps, each left alone for 2 s, then the button: the last player tapped is the one shot. */
async function confirmShot(god: Page, node: NodeGod, fastMode: boolean): Promise<void> {
  await firstNight(node, TWELVE, 12, { fastMode });
  const [A, B] = citizens(node);
  await onStep(god, 'mafia');
  for (const id of [A, B]) {
    await tile(god, id).click();
    await expect(button(god)).toHaveText(shotText(node, id));
    await staysOnMafia(god, node);
  }
  await next(god);
  await onStep(god, 'drLecter');
  expect(gameOf(node).night?.inputs['0:mafia']).toEqual({ target: B });
  await walk(node);
  const resolution = god.locator('[data-screen="resolution"]');
  await expect(resolution.locator(`[data-line="death:${B}"]`)).toBeVisible();
  await expect(resolution.locator(`[data-line="death:${A}"]`)).toHaveCount(0);
}

test('[UX16] fast mode on: the mafia step stays after each tap until God presses the button, and the last player tapped is the one shot @S26', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  await confirmShot(god, await nodeGod(god), true);
});

test('[UX16] fast mode off: the mafia step stays after each tap until God presses the button, and the last player tapped is the one shot @S26', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  await confirmShot(god, await nodeGod(god), false);
});

test('[UX16] the button says next with nothing selected, names the tapped player, follows another tap, no shot, an undo and a reload @S26', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node);
  const [A, B] = citizens(node);
  await onStep(god, 'mafia');
  await expect(button(god)).toHaveText(t('god.next'));
  await tile(god, A).click();
  await expect(button(god)).toHaveText(shotText(node, A));
  await god.locator('.undo-toast .undo-btn').click();
  await expect(button(god)).toHaveText(t('god.next'));
  await tile(god, A).click();
  await expect(button(god)).toHaveText(shotText(node, A));
  await tile(god, B).click();
  await expect(button(god)).toHaveText(shotText(node, B));
  await tile(god, 'none').click();
  await expect(button(god)).toHaveText(t('god.night.confirmNoShot'));
  await god.locator('.undo-toast .undo-btn').click();
  await expect(button(god)).toHaveText(shotText(node, B));
  await god.reload();
  await onStep(god, 'mafia');
  await expect(button(god)).toHaveText(shotText(node, B));
});

test('[UX16] undo after confirming returns to the mafia step with the same player on the button, and fast mode does not move it on @S26', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node, TWELVE, 12, { fastMode: true });
  const [A] = citizens(node);
  await onStep(god, 'mafia');
  await tile(god, A).click();
  await expect(button(god)).toHaveText(shotText(node, A));
  await next(god);
  await onStep(god, 'drLecter');
  await god.locator('.undo-toast .undo-btn').click();
  await onStep(god, 'mafia');
  await expect(button(god)).toHaveText(shotText(node, A));
  await staysOnMafia(god, node);
});

test('[UX16] with 12-character names in themes A, B and C the button keeps its size and place, holds the whole label and nothing scrolls sideways at 390 px @S26', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  for (const name of LONG_NAMES) expect([...name]).toHaveLength(12);
  const god = await godConsole();
  const node = await nodeGod(god);
  for (const theme of ['a', 'b', 'c'] as const) {
    const ids = await namedNight(node, LONG_NAMES, theme);
    await fullHeight(god);
    await onStep(god, 'mafia');
    await god.evaluate(() => document.fonts.ready);
    const before = await button(god).boundingBox();
    expect(Math.abs((before?.height ?? 0) - 62)).toBeLessThanOrEqual(0.5);
    for (const id of ids.slice(0, 3)) {
      await tile(god, id).click();
      await expect(button(god)).toHaveText(shotText(node, id));
      // The press effect scales the button for a moment.
      await expect.poll(() => button(god).boundingBox()).toEqual(before);
      const fit = await button(god).evaluate((b) => {
        const box = b.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(b);
        const inside = [...range.getClientRects()].every((r) => r.left >= box.left && r.right <= box.right && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5);
        const name = b.querySelector('bdi') as HTMLElement;
        return { inside, nameLines: name.getClientRects().length, scrollX: document.documentElement.scrollWidth > innerWidth };
      });
      expect(fit, `${theme} ${id}`).toEqual({ inside: true, nameLines: 1, scrollX: false });
    }
    // A theme is fixed once dealt: end this game (the mafia side put out) before the next one.
    await endByMafiaOut(node, ids);
  }
});

test('[UX16] other steps keep the plain next button after a tap, and fast mode still moves on the Final Shot drawer\'s step and Dr. Lecter\'s @S26', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  // Day 1: a Simple citizen is voted out and draws Final Shot; fast mode is on.
  const ids = await seated(node, 10, { roleList: ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective'], cards: ['finalShot'], firstNight: 'full', fastMode: true });
  await node.send('deal');
  await node.send('startNight');
  await onStep(god, 'mafia');
  await next(god);
  await onStep(god, 'drLecter');
  await tile(god, byRole(node, 'simpleMafia')).click();
  await expect(button(god)).toHaveText(t('god.next'));
  await onStep(god, 'doctor');
  await walk(node);
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: 1 });
  const drawer = byRole(node, 'simpleCitizen', 0);
  for (const kind of ['accusation', 'elimination']) {
    await node.send('openVote', { kind });
    await node.send('setVoteCounts', { counts: { [drawer]: ids.length - 2 } });
    await node.send('applyVote');
  }
  await node.send('drawCard', { playerId: drawer });
  await node.send('callNight');
  await onStep(god, 'card');
  await tile(god, byRole(node, 'simpleCitizen', 1)).click();
  await expect(button(god)).toHaveText(t('god.next'));
  await onStep(god, 'mafia');
});

test('[UX16] on a Final Shot night the mafia button says next until God taps no shot; on a Sleepwalker night it names the tapped player @S26', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  // One game for both nights: a Sleepwalker night first, then a Final Shot night.
  await firstNight(node, [...TWELVE.filter((r) => r !== 'seller'), 'sleepwalker'], 12, { cards: ['finalShot'] });
  await walk(node, { sleepwalker: 'use' }, 'mafia');
  await onStep(god, 'mafia');
  await expect(god.locator('[data-fake]')).toHaveText(t('fake.sleepwalkerNight'));
  const [A, drawer] = citizens(node);
  await tile(god, A).click();
  await expect(button(god)).toHaveText(shotText(node, A));

  await walk(node);
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: 1 });
  const living = gameOf(node).players.filter((p) => p.alive).length;
  for (const kind of ['accusation', 'elimination']) {
    await node.send('openVote', { kind });
    await node.send('setVoteCounts', { counts: { [drawer]: living - 2 } });
    await node.send('applyVote');
  }
  await node.send('drawCard', { playerId: drawer });
  await node.send('callNight');
  await walk(node, {}, 'mafia');
  await onStep(god, 'mafia');
  await expect(button(god)).toHaveText(t('god.next'));
  await tile(god, 'none').click();
  await expect(button(god)).toHaveText(t('god.night.confirmNoShot'));
});
