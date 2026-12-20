// The night scenes have no words, so nothing on them is sure to fetch the face the runner checks: whether one did
// depended on how soon the view replaced the loading title. They ask the server for it themselves.
import type { Page } from '@playwright/test';

export async function withFont(page: Page): Promise<Page> {
  await page.evaluate(() => document.fonts.load('20px Vazirmatn'));
  return page;
}
