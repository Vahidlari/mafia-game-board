// Motion on the phones (S18): only the role card and the last-move card move; the last-move card turns over once and a
// reopened phone shows it face up and still; the card faces stay out of every page that may not show them.
import type { Page } from '@playwright/test';
import { cardName, cardTodo, roleCard, roleName } from '../../src/client/shared/content.ts';
import { phoneOf, recordText, seenText } from './s10-helpers.ts';
import { doctorOf, drawerOf, expect, finish, livingWithout, scenes, SMALL, test, THEMES, timed, toDay, vote, watchMotion, type Motion, type Seen } from './s18-helpers.ts';

test.use({ room: 'game' });

const lineOf = (s: Seen) => `${s.page}: ${s.name} on ${s.target} (${s.props.join(',')}) ends ${s.endTime} ms`;

for (const theme of THEMES) {
  test(`[UX10] in theme ${theme} the drawer's phone turns the last-move card over once within 600 ms; a reopened phone shows it face up and still @S18`, async ({ godConsole, nodeGod, device, srv }) => {
    test.setTimeout(150_000);
    const node = await nodeGod(await godConsole());
    await toDay(node, 8, SMALL, { cards: ['greenPath'] }, 1, async () => {
      await node.send('changeTheme', { theme });
    });
    const D = drawerOf(node);
    const motion: Motion = { seen: [], label: 'drawer' };
    const drawer = await phoneOf(device, srv, D, (p) => watchMotion(p, motion));
    await expect(drawer.locator('[data-screen]').first()).toBeVisible();
    await vote(node, 'accusation', { [D]: 'need' });
    await vote(node, 'elimination', { [D]: 'need' });
    await node.send('drawCard', { playerId: D });
    await expect(drawer.locator('[data-last-move]')).toBeVisible();
    await drawer.waitForTimeout(900);
    const mine = motion.seen.filter((s) => s.scopes.includes('[data-last-move]'));
    expect(mine.length, 'the card animates when it arrives').toBeGreaterThan(0);
    for (const s of mine) {
      expect(s.iterations, lineOf(s)).toBe(1);
      expect(s.endTime, lineOf(s)).toBeLessThanOrEqual(600);
    }
    if (theme !== 'c') expect(mine.some((s) => s.scopes.includes('[data-card-back]')), 'the back turns away with the card').toBe(true);
    // Played once: nothing new starts on the card while it stays.
    const count = motion.seen.length;
    await drawer.waitForTimeout(1500);
    expect(motion.seen.length).toBe(count);
    // The phone comes back (a reload stands for the lock screen): face up, nothing running.
    await drawer.reload();
    await expect(drawer.locator('[data-last-move]')).toBeVisible();
    await expect(drawer.locator('[data-last-move]')).toContainText(cardTodo('greenPath'));
    expect(await drawer.evaluate(() => document.getAnimations().filter((a) => (a.playState as string) === 'running').length), 'nothing runs on the reopened phone').toBe(0);
    for (const back of await drawer.locator('[data-card-back]').all()) expect(await back.evaluate((el) => getComputedStyle(el).opacity), 'the back is gone').toBe('0');
  });
}

for (const theme of THEMES) {
  test(`[UX10] in theme ${theme} phones animate only the role card and the last-move card @S18`, async ({ godConsole, nodeGod, device, srv }) => {
    test.setTimeout(240_000);
    const { node, tag } = timed(await nodeGod(await godConsole()));
    await toDay(node, 8, SMALL, { cards: ['greenPath'] }, 1, async () => {
      await node.send('changeTheme', { theme });
    });
    const motions: Motion[] = [];
    const watch = (label: string) => async (p: Page) => {
      const m: Motion = { seen: [], label };
      motions.push(m);
      await watchMotion(p, m);
    };
    const holder = await phoneOf(device, srv, doctorOf(node), watch('holder'));
    await phoneOf(device, srv, drawerOf(node), watch('drawer'));
    await phoneOf(device, srv, livingWithout(node, SMALL, 2), watch('speaker'));
    await expect(holder.locator('[data-screen]').first()).toBeVisible();
    await holder.locator('[data-role-card]').hover();
    await holder.mouse.down();
    await expect(holder.locator('[data-role-face]')).toBeVisible();
    await holder.waitForTimeout(150);
    await holder.mouse.up();
    await scenes(node, tag);
    await holder.waitForTimeout(1200);
    const allowed = ['[data-role-card]', '[data-role-face]', '[data-last-move]'];
    for (const m of motions) for (const s of m.seen) expect(s.scopes.some((x) => allowed.includes(x)), lineOf(s)).toBe(true);
    expect(motions.find((m) => m.label === 'holder')?.seen.length, 'the role card still opens with a move').toBeGreaterThan(0);
    expect(motions.find((m) => m.label === 'drawer')?.seen.length, 'the last-move card still turns').toBeGreaterThan(0);
  });
}

test('[SECRECY:player] in every theme the last-move card\'s face is only in the drawer\'s DOM, and the role card\'s face only while it is held @S18', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(300_000);
  const node = await nodeGod(await godConsole());
  for (const theme of THEMES) {
    await toDay(node, 8, SMALL, { cards: ['greenPath'] }, 1, async () => {
      await node.send('changeTheme', { theme });
    });
    const D = drawerOf(node);
    const doc = doctorOf(node);
    const [pd, ph, po] = [await phoneOf(device, srv, D, recordText), await phoneOf(device, srv, doc, recordText), await phoneOf(device, srv, livingWithout(node, SMALL, 1), recordText)];
    await expect(ph.locator(`html[data-theme="${theme}"] [data-role-card]`)).toBeVisible();
    // The role card's face: in the page only while the card is held.
    await expect(ph.locator('[data-role-face]')).toHaveCount(0);
    expect(await seenText(ph)).not.toContain(roleCard('doctor'));
    await ph.locator('[data-role-card]').hover();
    await ph.mouse.down();
    await expect(ph.locator('[data-role-face]')).toContainText(roleCard('doctor'));
    await ph.mouse.up();
    await expect(ph.locator('[data-role-face]')).toHaveCount(0);
    expect(await ph.locator('body').textContent()).not.toContain(roleCard('doctor'));
    // The last-move card: the drawer's phone only, before and after publishing.
    await vote(node, 'accusation', { [D]: 'need' });
    await vote(node, 'elimination', { [D]: 'need' });
    await node.send('drawCard', { playerId: D });
    await expect(pd.locator('[data-last-move]')).toContainText(cardTodo('greenPath'));
    await expect(pd.locator('[data-last-move]')).toContainText(cardName('greenPath'));
    // A and B turn the card over from its back: the back is in the drawer's DOM only, and holds no text.
    expect(await pd.locator('[data-last-move] [data-card-back]').count(), `${theme}: the drawer's card back`).toBe(theme === 'c' ? 0 : 1);
    for (const back of await pd.locator('[data-last-move] [data-card-back]').all()) expect(((await back.textContent()) ?? '').trim(), `${theme}: a card back has no text`).toBe('');
    await node.send('setCardChoice', { choice: { target: doc } });
    await node.send('publishCard');
    await expect(pd.locator('[data-last-move]')).toHaveAttribute('data-published', '');
    for (const other of [ph, po]) {
      await other.waitForTimeout(400);
      await expect(other.locator('[data-last-move]')).toHaveCount(0);
      await expect(other.locator('[data-card-back]')).toHaveCount(0);
      const text = await seenText(other);
      expect(text).not.toContain(cardTodo('greenPath'));
      expect(text).not.toContain(cardName('greenPath'));
    }
    expect(await seenText(po)).not.toContain(roleCard('doctor'));
    expect(roleName('doctor')).toBeTruthy();
    await finish(node);
  }
});
