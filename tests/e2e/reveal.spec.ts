// God's reveal of the full recap after the end (S23): before it the phone and the laptop show the S17 recap; one tap
// on God's end screen and both show the Dizziness pick and the no-effect note; a reloaded phone still does; holding
// undo takes it back and brings the button back. In every theme, Chromium and WebKit.
import { t } from '../../src/client/shared/i18n.ts';
import { phoneOf } from './s10-helpers.ts';
import { endedBy, expect, hold, laptop, laptopCounts, test, THEMES } from './s23-helpers.ts';

// endRecap: p8 drew Dizziness and made p6 (the Detective) dizzy on night 7; his question had no effect.
const REVEAL = '[data-action="reveal-recap"]';

for (const theme of THEMES) {
  test.describe(`theme ${theme}`, () => {
    test.use({ theme });

    test(`[R34] in theme ${theme} after «پایان بازی» the phone and the laptop show no Dizziness pick; God taps «همه‌چی رو به همه نشون بده» and both show the pick and the no-effect note, the button is gone, a reloaded phone still shows them, and holding undo takes them off and brings the button back @S23`, async ({ godConsole, device, srv }) => {
      test.setTimeout(180_000);
      const god = await godConsole();
      const phone = await phoneOf(device, srv, 'p5');
      const screen = await laptop(await device('/screen'));
      // Before the end there is no button.
      await expect(god.locator(REVEAL)).toHaveCount(0);
      await endedBy(srv, god);
      const button = god.locator(REVEAL);
      await expect(button).toHaveText(t('god.end.reveal'));
      // Before the reveal: the S17 recap on the phone and the laptop.
      await phone.locator('[data-action="recap"]').click();
      const recap = phone.locator('[data-screen="recap"]');
      await expect(recap.locator('[data-recap-round="night-7"]')).toBeVisible();
      await expect(recap.locator('[data-act="dizziness"]')).toHaveCount(0);
      await expect(recap.locator('[data-recap-void]')).toHaveCount(0);
      expect(await laptopCounts(screen, t('recap.void'))).toMatchObject({ dizziness: 0, void: 0, notes: 0 });
      // One tap.
      await button.click();
      await expect(god.locator(REVEAL)).toHaveCount(0);
      const n7 = recap.locator('[data-recap-round="night-7"]');
      await expect(n7.locator('[data-act="dizziness"]')).toHaveCount(1);
      await expect(n7.locator('[data-recap-void]')).toHaveCount(1);
      await expect(n7.locator('[data-recap-void] .recap-line__note')).toHaveText(t('recap.void'));
      const shown = await laptopCounts(screen, t('recap.void'));
      expect(shown.dizziness).toBeGreaterThanOrEqual(1);
      expect(shown.void).toBeGreaterThanOrEqual(1);
      expect(shown.notes).toBeGreaterThanOrEqual(1);
      // A reloaded phone gets the same.
      await phone.reload();
      await phone.locator('[data-action="recap"]').click();
      await expect(phone.locator('[data-screen="recap"] [data-recap-round="night-7"] [data-act="dizziness"]')).toHaveCount(1);
      await expect(phone.locator('[data-screen="recap"] [data-recap-round="night-7"] [data-recap-void]')).toContainText(t('recap.void'));
      // A short press does not undo; the hold does.
      await expect(god.locator('.undo-toast--hold')).toBeVisible();
      await hold(god, '.undo-toast .undo-btn', 300);
      await expect(god.locator(REVEAL)).toHaveCount(0);
      await hold(god, '.undo-toast .undo-btn', 1800);
      await expect(god.locator(REVEAL)).toHaveText(t('god.end.reveal'));
      await expect(god.locator('[data-screen="end"]')).toBeVisible();
      await expect(phone.locator('[data-screen="recap"] [data-act="dizziness"]')).toHaveCount(0);
      await expect(phone.locator('[data-screen="recap"] [data-recap-void]')).toHaveCount(0);
      expect(await laptopCounts(screen, t('recap.void'))).toMatchObject({ dizziness: 0, void: 0, notes: 0 });
    });
  });
}
