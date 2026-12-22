// Helpers for the reveal tests (S23): the S17 server on endRecap loaded without its GameEnded, plus the laptop's
// recap walked page by page and the hold on God's undo.
import type { Page } from '@playwright/test';
import { expect, pageOf, onPage } from './s17-helpers.ts';

export { endedBy, expect, laptop, test, THEMES, type Theme } from './s17-helpers.ts';

/** Opens the laptop's recap from its end scene with a key. */
export async function openRecap(screen: Page): Promise<void> {
  await expect(screen.locator('[data-screen="end"] [data-recap-hint]')).toBeVisible();
  await screen.keyboard.press('Space');
  await expect(screen.locator('[data-screen="recap"]')).toBeVisible();
}

/** Turns every page of the laptop's recap and counts Dizziness rows, void rows and no-effect notes; ends on the end scene. */
export async function laptopCounts(screen: Page, note: string): Promise<{ pages: number; dizziness: number; void: number; notes: number }> {
  await openRecap(screen);
  const { pages } = await pageOf(screen);
  const out = { pages, dizziness: 0, void: 0, notes: 0 };
  for (let n = 1; n <= pages; n++) {
    await onPage(screen, n);
    out.dizziness += await screen.locator('[data-screen="recap"] [data-act="dizziness"]').count();
    out.void += await screen.locator('[data-screen="recap"] [data-recap-void]').count();
    out.notes += await screen.locator('[data-screen="recap"] .recap-line__note', { hasText: note }).count();
    await screen.keyboard.press('ArrowLeft');
  }
  await expect(screen.locator('[data-screen="end"]')).toBeVisible();
  return out;
}

/** Presses and holds, then lets go. */
export async function hold(page: Page, selector: string, ms: number): Promise<void> {
  await page.locator(selector).hover();
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}
