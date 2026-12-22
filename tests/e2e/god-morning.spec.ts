// God's morning (S11): overrides carried into the published items, the order of publishing, the hold to undo and
// the win banner.
import { readFileSync } from 'node:fs';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test } from './fixtures.ts';
import { phoneOf } from './s10-helpers.ts';
import { byRole, firstNight, gameOf, hold, nameOf, walk } from './s11-helpers.ts';

test.use({ room: 'game' });

const narration = JSON.parse(readFileSync('content/narration.json', 'utf8')) as Record<string, { lines_fa: string[] }>;

/** The lines of an event with its placeholders filled by a name. */
const lines = (key: string, name = '') => narration[key].lines_fa.map((l) => l.replace(/\{names?\}/, name));

test('[F3] the morning is published item by item, each with its narrator line, and the start seats come after the last item @S11', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node);
  const victim = byRole(node, 'simpleCitizen', 0);
  const silent = byRole(node, 'simpleCitizen', 1);
  const bought = byRole(node, 'doctor');
  await walk(node, { mafia: victim, psychiatrist: silent, seller: bought, dieHard: 'use' });
  await node.send('confirmNight');
  const keys: [string, string, string][] = [
    ['end', 'morning', ''],
    ['dead', 'deaths.one', nameOf(node, victim)],
    ['silenced', 'silenced', nameOf(node, silent)],
    ['bought', 'bought', nameOf(node, bought)],
    ['inquiry', 'inquiry', ''],
  ];
  for (const [i, [item, event, name]] of keys.entries()) {
    const row = god.locator(`[data-row="${item}"]`);
    await expect(row).toHaveAttribute('data-state', 'now');
    const line = (await row.locator('[data-line-read]').innerText()).trim();
    expect(lines(event, name)).toContain(line);
    await expect(god.locator('[data-start-seat]')).toHaveCount(0);
    await god.locator('[data-action="publish"]').click();
    await expect(row).toHaveAttribute('data-state', 'done');
    await expect(row).toContainText(t('god.morning.published'));
    await expect.poll(() => gameOf(node).published.morning.length).toBe(i + 1);
  }
  await expect(god.locator('[data-start-seat]')).toHaveCount(12);
  await expect(god.locator('[data-action="publish"]')).toHaveCount(0);
});

test('[UX5] overriding a death line changes the morning\'s dead list @S11', async ({ godConsole, nodeGod, device }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  const screen = await device('/screen');
  await firstNight(node);
  const victim = byRole(node, 'simpleCitizen', 0);
  await walk(node, { mafia: victim });
  const line = god.locator(`[data-line="death:${victim}"]`);
  await expect(line).toHaveAttribute('data-outcome', 'dies');
  await line.click();
  await expect(line).toHaveAttribute('data-outcome', 'lives');
  await expect(line).toContainText(t('god.resolve.changed'));
  await god.locator('[data-action="confirm-night"]').click();
  const row = god.locator('[data-row="dead"]');
  await god.locator('[data-action="publish"]').click();
  await expect(row).toHaveAttribute('data-state', 'now');
  expect(lines('deaths.none')).toContain((await row.locator('[data-line-read]').innerText()).trim());
  await god.locator('[data-action="publish"]').click();
  await expect(screen.locator('[data-item="dead"]')).toContainText(t('public.morning.deadNone'));
});

test('[UX5] undoing a published morning item needs a 1.5 s hold; a short press does nothing; the public page returns to the earlier state @S11', async ({ godConsole, nodeGod, device }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  const screen = await device('/screen');
  await firstNight(node);
  await walk(node, { mafia: byRole(node, 'simpleCitizen', 0) });
  await node.send('confirmNight');
  await god.locator('[data-action="publish"]').click();
  await expect(screen.locator('[data-item="end"]')).toBeVisible();
  await god.locator('[data-action="publish"]').click();
  await expect(screen.locator('[data-item="dead"]')).toBeVisible();
  await expect(god.locator('.undo-toast')).toContainText(t('god.holdUndo'));
  await hold(god, '.undo-toast .undo-btn', 300);
  await god.waitForTimeout(500);
  await expect(screen.locator('[data-item="dead"]')).toBeVisible();
  await hold(god, '.undo-toast .undo-btn', 1800);
  await expect(screen.locator('[data-item="dead"]')).toHaveCount(0);
  await expect(screen.locator('[data-item="end"]')).toBeVisible();
  await expect(screen.locator('[data-seat][data-alive="no"]')).toHaveCount(0);
});

test('[UX1] a win after the night shows the banner on God\'s console only; holding «پایان بازی» ends the game @S11', async ({ godConsole, nodeGod, device, srv }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node, ['godfather', 'professional'], 8);
  const screen = await device('/screen');
  const phone = await phoneOf(device, srv, byRole(node, 'simpleCitizen', 0));
  await walk(node, { professional: byRole(node, 'godfather') });
  await node.send('confirmNight');
  const banner = god.locator('[data-win]');
  await expect(banner).toContainText(t('god.win.citizens'));
  await expect(screen.locator('[data-screen="morning"]')).toBeVisible();
  for (const page of [screen, phone]) await expect(page.locator('body')).not.toContainText(t('god.win.citizens'));
  await hold(god, '[data-action="end-game"]', 300);
  await expect(banner).toBeVisible();
  expect(gameOf(node).ended).toBeUndefined();
  await god.locator('[data-action="end-game"]').hover();
  await god.mouse.down();
  await expect(banner).toContainText(t('god.win.hold'));
  await expect.poll(() => gameOf(node).ended?.winner).toBe('citizen');
  await god.mouse.up();
  await expect(banner).toHaveCount(0);
});

test('[R26] a player who is out cannot be picked as the start seat and is marked out @S11', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node);
  const victim = byRole(node, 'simpleCitizen', 0);
  await walk(node, { mafia: victim });
  await node.send('confirmNight');
  await god.locator('[data-row]').first().waitFor();
  const rows = await god.locator('[data-row]').count();
  for (let i = 0; i < rows; i++) {
    await god.locator('[data-action="publish"]').click();
    await expect.poll(() => gameOf(node).published.morning.length).toBe(i + 1);
  }
  const seat = gameOf(node).seats.indexOf(victim) + 1;
  const out = god.locator(`[data-start-seat="${seat}"]`);
  await expect(out).toBeDisabled();
  await expect(out).toContainText(t('god.night.out'));
  await expect(god.locator('[data-start-seat]:disabled')).toHaveCount(1);
});
