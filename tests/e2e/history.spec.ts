// Session history (S17): a finished game in God's history list after a restart, the games count in the add-player
// sheet, undoing the end, and the Persian digits and Solar Hijri dates.
import { roleName } from '../../src/client/shared/content.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { hold } from './s11-helpers.ts';
import { phoneOf } from './s10-helpers.ts';
import { endedBy, expect, laptop, test, visibleTextOf } from './s17-helpers.ts';

const ROLES = ['godfather', 'drLecter', 'joker', 'bodyguard', 'doctor', 'detective', 'professional', 'dieHard', 'mayor', 'psychiatrist', 'seller', 'sleepwalker'] as const;

test('[A6] a finished game is in God\'s «بازی‌های قبلی» after a server restart with its winners and every role; the add-player sheet shows «۱ بازی» @S17', async ({ godConsole, srv, ctl }) => {
  test.setTimeout(120_000);
  const god = await godConsole();
  const view = await endedBy(srv, god);
  const gameId = view.game?.id as string;
  await ctl.restart();
  // The ended game is not reloaded: God is on the create screen with the history.
  await expect(god.locator('[data-screen="create"]')).toBeVisible({ timeout: 15_000 });
  const history = god.locator('[data-history]');
  await expect(history).toContainText(t('god.history.title'));
  const row = history.locator(`[data-history-game="${gameId}"]`);
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(t('end.citizens'));
  await expect(row).toContainText(t('god.history.players', { n: 12 }));
  await row.locator('[data-action="history-open"]').click();
  const roster = row.locator('[data-history-roster]');
  await expect(roster.locator('[data-history-player]')).toHaveCount(12);
  for (const r of ROLES) await expect(roster).toContainText(roleName(r));
  // A new game: every saved profile has one finished game.
  await god.locator('[data-action="create"]').click();
  await expect(god.locator('[data-screen="lobby"]')).toBeVisible();
  await god.locator('.add-player').click();
  const counts = god.locator('[data-sheet="add"] [data-profile-games]');
  await expect(counts).toHaveCount(12);
  await expect(counts.first()).toHaveText('۱ بازی');
  await expect(counts.first()).toHaveText(t('god.history.games', { n: 1 }));
});

test('[UX5] undoing «پایان بازی» takes the recap off every screen and the game out of God\'s history @S17', async ({ godConsole, device, srv }) => {
  test.setTimeout(120_000);
  const god = await godConsole();
  const phone = await phoneOf(device, srv, 'p5');
  const screen = await laptop(await device('/screen'));
  await hold(god, '[data-action="end-game"]', 1900);
  await expect(god.locator('[data-screen="end"] [data-recap]')).toBeVisible();
  await expect(screen.locator('[data-recap-hint]')).toBeVisible();
  await expect(phone.locator('[data-action="recap"]')).toBeVisible();
  await screen.keyboard.press('Space');
  await expect(screen.locator('[data-screen="recap"]')).toBeVisible();
  await phone.locator('[data-action="recap"]').click();
  await expect(phone.locator('[data-screen="recap"]')).toBeVisible();
  await hold(god, '.undo-toast .undo-btn', 1900);
  await expect(god.locator('[data-screen="end"]')).toHaveCount(0);
  for (const page of [screen, phone]) {
    await expect(page.locator('[data-screen="recap"], [data-recap-hint], [data-action="recap"], [data-recap-item]')).toHaveCount(0);
    await expect(page.locator('[data-screen="end"]')).toHaveCount(0);
  }
  await expect(god.locator('[data-recap]')).toHaveCount(0);
  // Close the game: the history is empty.
  await god.locator('.menu-btn').click();
  await hold(god, '[data-action="close-game"]', 1900);
  await expect(god.locator('[data-screen="create"]')).toBeVisible();
  await expect(god.locator('[data-history]')).toContainText(t('god.history.empty'));
  await expect(god.locator('[data-history-game]')).toHaveCount(0);
});

test.describe('at T0', () => {
  test.use({ atT0: true });

  test('[UX9] recap round and page numbers, history dates and games counts use Persian digits; the history date is ۲۵ دی ۱۴۰۵ for T0 @S17', async ({ godConsole, device, srv, ctl }) => {
    test.setTimeout(120_000);
    const god = await godConsole();
    const phone = await phoneOf(device, srv, 'p5');
    const screen = await laptop(await device('/screen'));
    await endedBy(srv, god);
    await screen.keyboard.press('Space');
    await expect(screen.locator('[data-recap-page]')).toContainText('۱');
    const tvText = await visibleTextOf(screen, '[data-screen="recap"]');
    expect(tvText).toMatch(/[۰-۹]/);
    expect(tvText).not.toMatch(/[0-9]/);
    await expect(screen.locator('[data-recap-page]')).toContainText(t('recap.page', { n: 1, total: Number(await screen.locator('[data-recap-page]').getAttribute('data-pages')) }));
    await phone.locator('[data-action="recap"]').click();
    const phoneText = await visibleTextOf(phone, '[data-screen="recap"]');
    expect(phoneText).toContain(t('phase.night', { n: 9 }));
    expect(phoneText).not.toMatch(/[0-9]/);
    const godText = await visibleTextOf(god, '[data-recap]');
    expect(godText).toContain(t('phase.day', { n: 9 }));
    expect(godText).not.toMatch(/[0-9]/);
    await ctl.restart();
    await expect(god.locator('[data-screen="create"]')).toBeVisible({ timeout: 15_000 });
    const row = god.locator('[data-history-game]');
    await expect(row).toContainText('۲۵ دی ۱۴۰۵');
    await expect(row).toContainText(t('god.history.date', { day: 25, month: t('god.month.10'), year: 1405 }));
    expect(await visibleTextOf(god, '[data-history]')).not.toMatch(/[0-9]/);
    await god.locator('[data-action="create"]').click();
    await god.locator('.add-player').click();
    expect(await visibleTextOf(god, '[data-sheet="add"]')).not.toMatch(/[0-9]/);
    await expect(god.locator('[data-profile-games]').first()).toHaveText('۱ بازی');
  });
});
