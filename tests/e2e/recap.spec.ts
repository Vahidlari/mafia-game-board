// The recap after the end (S17): the laptop's paged timeline, turned from the laptop; the phone's scrolling
// timeline; the 20-player game inside 1280x720; challenges under their day; the Dizziness pick hidden from phones and
// the laptop; nothing of the recap before the end, in every theme.
import type { Page } from '@playwright/test';
import { roleName } from '../../src/client/shared/content.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { NAMES } from '../fixtures/engine.ts';
import { phoneOf, recordText, ROLE_NAMES, seenText } from './s10-helpers.ts';
import { endedBy, expect, laptop, namesIn, onPage, pageOf, recapLayout, test, THEMES, type Theme } from './s17-helpers.ts';

// endRecap: p1 Godfather, p2 Dr. Lecter, p3 Joker, p4 Bodyguard, p5 Doctor, p6 Detective, p7 Professional,
// p8 Die-hard, p9 Mayor, p10 Psychiatrist, p11 Seller, p12 Sleepwalker. p6's role is public (Beautiful Mind).
const ROLES: Record<string, string> = { p1: 'godfather', p2: 'drLecter', p3: 'joker', p4: 'bodyguard', p5: 'doctor', p6: 'detective', p7: 'professional', p8: 'dieHard', p9: 'mayor', p10: 'psychiatrist', p11: 'seller', p12: 'sleepwalker' };
const nameOf = (id: string) => NAMES[Number(id.slice(1)) - 1];

/** Opens the laptop's recap from its end scene with a key. */
async function openRecap(screen: Page): Promise<void> {
  await expect(screen.locator('[data-screen="end"] [data-recap-hint]')).toBeVisible();
  await screen.keyboard.press('Space');
  await expect(screen.locator('[data-screen="recap"]')).toBeVisible();
}

/** Turns every page of the laptop's recap, calling `each` on each; ends on the end scene. */
async function everyPage(screen: Page, each: (n: number) => Promise<void>): Promise<number> {
  const { pages } = await pageOf(screen);
  for (let n = 1; n <= pages; n++) {
    await onPage(screen, n);
    await each(n);
    await screen.keyboard.press('ArrowLeft');
  }
  await expect(screen.locator('[data-screen="end"]')).toBeVisible();
  return pages;
}

for (const theme of THEMES) {
  test.describe(`theme ${theme}`, () => {
    test.use({ theme });

    test(`[UX10] in theme ${theme} the laptop's end scene shows the recap hint; a key opens the timeline drawn by that theme; ArrowLeft and clicks page on, ArrowRight back, and after the last page the end scene returns @S17`, async ({ godConsole, device, srv }) => {
      test.setTimeout(120_000);
      const god = await godConsole();
      const screen = await laptop(await device('/screen'));
      await expect(screen.locator('[data-screen="end"]')).toHaveCount(0);
      await endedBy(srv, god);
      await expect(screen.locator('[data-screen="end"]')).toBeVisible();
      await expect(screen.locator('[data-recap-hint]')).toHaveText(t('recap.hint'));
      await openRecap(screen);
      const recap = screen.locator('[data-screen="recap"]');
      await expect(recap).toHaveAttribute('data-layout', theme);
      await expect(screen.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(recap.locator('.recap-title')).toHaveText(t('recap.title'));
      const { pages } = await pageOf(screen);
      expect(pages).toBeGreaterThanOrEqual(4);
      await onPage(screen, 1);
      await expect(recap.locator('[data-recap-round]').first()).toHaveAttribute('data-recap-round', 'night-0');
      await screen.keyboard.press('ArrowLeft');
      await onPage(screen, 2);
      await recap.click();
      await onPage(screen, 3);
      await screen.keyboard.press('ArrowRight');
      await onPage(screen, 2);
      await screen.keyboard.press('ArrowRight');
      await onPage(screen, 1);
      // Nothing turns by itself.
      await screen.waitForTimeout(1500);
      await onPage(screen, 1);
      for (let n = 1; n < pages; n++) await screen.keyboard.press('ArrowLeft');
      await onPage(screen, pages);
      await expect(recap.locator('[data-recap-item]').last()).toContainText(t('end.citizens'));
      await recap.click();
      await expect(screen.locator('[data-screen="recap"]')).toHaveCount(0);
      await expect(screen.locator('[data-screen="end"] [data-recap-hint]')).toBeVisible();
      // And it opens again from the start.
      await screen.keyboard.press('Enter');
      await onPage(screen, 1);
    });

    test(`[UX10] in theme ${theme} the phone's end screen opens the timeline drawn by that theme and «برگرد» returns @S17`, async ({ godConsole, device, srv }) => {
      test.setTimeout(120_000);
      const god = await godConsole();
      const phone = await phoneOf(device, srv, 'p5');
      await endedBy(srv, god);
      const end = phone.locator('[data-screen="end"]');
      await expect(end).toBeVisible();
      await expect(end.locator('[data-action="recap"]')).toHaveText(t('recap.open'));
      await end.locator('[data-action="recap"]').click();
      const recap = phone.locator('[data-screen="recap"]');
      await expect(recap).toBeVisible();
      await expect(recap).toHaveAttribute('data-layout', theme);
      await expect(recap.locator('[data-recap-round]')).toHaveCount(19);
      await expect(recap.locator('[data-recap-round="night-0"]')).toContainText(t('recap.intro'));
      await expect(recap.locator('[data-recap-round="night-2"]')).toContainText(t('recap.insomnia'));
      await expect(recap.locator('[data-recap-round="day-3"]')).toContainText(t('recap.mayor.cancel'));
      // The actor's role is shown next to his act.
      await expect(recap.locator('[data-recap-round="night-1"] [data-act="ask"]')).toContainText(roleName('detective'));
      await expect(recap.locator('[data-action="back"]')).toHaveText(t('player.ref.back'));
      await recap.locator('[data-action="back"]').click();
      await expect(phone.locator('[data-screen="end"]')).toBeVisible();
      await expect(phone.locator('[data-screen="recap"]')).toHaveCount(0);
    });
  });
}

test.describe('the 20-player game', () => {
  test.use({ recapGame: 'endLong' });

  test('[UX10] in every theme the laptop\'s recap pages of the 20-player game stay inside 1280×720: no scroll, nothing below 720, no text under 20 px, at most 6 lines per column @S17', async ({ godConsole, device, srv, ctl }) => {
    test.setTimeout(240_000);
    for (const theme of THEMES) {
      await ctl.load('endLong', theme);
      const god = await godConsole();
      const screen = await laptop(await device('/screen'));
      await endedBy(srv, god);
      await openRecap(screen);
      await expect(screen.locator('[data-screen="recap"]')).toHaveAttribute('data-layout', theme);
      const problems: string[] = [];
      const pages = await everyPage(screen, async (n) => {
        const m = await recapLayout(screen);
        if (m.scrollHeight > 720) problems.push(`${theme} p${n}: scrollHeight ${m.scrollHeight}`);
        if (m.bottom > 720) problems.push(`${theme} p${n}: bottom ${m.bottom}`);
        for (const s of m.small) problems.push(`${theme} p${n}: small ${s}`);
        for (const x of m.spill) problems.push(`${theme} p${n}: ${x}`);
        if (!m.lines.length || m.lines.some((x) => x > 6 || x < 1)) problems.push(`${theme} p${n}: lines ${m.lines.join(',')}`);
      });
      expect(pages).toBeGreaterThanOrEqual(8);
      expect(problems).toEqual([]);
    }
  });
});

test('[R26] the recap lists each challenge under its day with only the challenger\'s name @S17', async ({ godConsole, device, srv }) => {
  test.setTimeout(120_000);
  const god = await godConsole();
  const phone = await phoneOf(device, srv, 'p9');
  const screen = await laptop(await device('/screen'));
  await endedBy(srv, god);
  await phone.locator('[data-action="recap"]').click();
  const rows = '[data-screen="recap"] [data-recap-round="day-1"] [data-recap-item="challenge"]';
  await expect(phone.locator(rows)).toHaveCount(2);
  expect(await namesIn(phone, rows)).toEqual([[nameOf('p3')], [nameOf('p5')]]);
  await expect(phone.locator(rows).first()).toContainText(t('recap.challenge').replace('{who}', '').trim());
  await expect(phone.locator('[data-screen="recap"] [data-recap-item="challenge"]')).toHaveCount(2);
  // On the laptop: the first page holds day 1 with the same two rows.
  await openRecap(screen);
  const tv = '[data-screen="recap"] [data-recap-round="day-1"] [data-recap-item="challenge"]';
  await expect(screen.locator(tv)).toHaveCount(2);
  expect(await namesIn(screen, tv)).toEqual([[nameOf('p3')], [nameOf('p5')]]);
  // God's recap too.
  expect(await namesIn(god, '[data-recap] [data-recap-round="day-1"] [data-recap-item="challenge"]')).toEqual([[nameOf('p3')], [nameOf('p5')]]);
});

test('[R19] after the end no phone and not the laptop shows the Dizziness target; God\'s recap shows it @S17', async ({ godConsole, device, srv }) => {
  test.setTimeout(150_000);
  const god = await godConsole();
  // p6 was made dizzy on night 7 by p8's card; his question that night had no effect.
  const phones = await Promise.all(['p6', 'p8', 'p5'].map((id) => phoneOf(device, srv, id)));
  const screen = await laptop(await device('/screen'));
  await endedBy(srv, god);
  const godNight = god.locator('[data-recap] [data-recap-round="night-7"]');
  await expect(godNight.locator('[data-act="dizziness"]')).toHaveCount(1);
  expect(await namesIn(god, '[data-recap] [data-recap-round="night-7"] [data-act="dizziness"]')).toEqual([[nameOf('p8'), nameOf('p6')]]);
  await expect(godNight).toContainText(t('recap.void'));
  for (const phone of phones) {
    await phone.locator('[data-action="recap"]').click();
    const night = phone.locator('[data-screen="recap"] [data-recap-round="night-7"]');
    await expect(night).toBeVisible();
    await expect(phone.locator('[data-act="dizziness"]')).toHaveCount(0);
    await expect(phone.locator('[data-recap-void]')).toHaveCount(0);
    await expect(phone.locator('[data-screen="recap"]')).not.toContainText(t('recap.void'));
    await expect(phone.locator('[data-screen="recap"]')).not.toContainText(t('recap.noEffect'));
    expect((await namesIn(phone, '[data-screen="recap"] [data-recap-round="night-7"] [data-recap-item]')).flat()).not.toContain(nameOf('p6'));
  }
  await openRecap(screen);
  await everyPage(screen, async () => {
    await expect(screen.locator('[data-act="dizziness"]')).toHaveCount(0);
    await expect(screen.locator('[data-recap-void]')).toHaveCount(0);
    await expect(screen.locator('[data-screen="recap"]')).not.toContainText(t('recap.void'));
    const n7 = screen.locator('[data-recap-round="night-7"] [data-recap-item]');
    if (await n7.count()) expect((await namesIn(screen, '[data-recap-round="night-7"] [data-recap-item]')).flat()).not.toContain(nameOf('p6'));
  });
});

/** Role names a page may show before the end: its own and the public one (p6, the Detective). */
const allowedRoles = (own: string | null) => [roleName('detective'), ...(own ? [roleName(own as never)] : [])];
const roleNamesIn = (text: string, allowed: string[]) => ROLE_NAMES.filter((n) => !allowed.includes(n) && text.includes(n));

test('[SECRECY:player] in every theme, before «پایان بازی» no phone\'s DOM holds a recap item or a role name other than its own and the public ones @S17', async ({ godConsole, device, srv, ctl }) => {
  test.setTimeout(240_000);
  for (const theme of THEMES) {
    await ctl.load('endRecap', theme);
    const god = await godConsole();
    const ids = ['p1', 'p5', 'p11'];
    const phones = await Promise.all(ids.map((id) => phoneOf(device, srv, id, recordText)));
    for (const [i, phone] of phones.entries()) {
      await expect(phone.locator('[data-view="game"]')).toBeVisible();
      await expect(phone.locator('[data-recap-item], [data-screen="recap"], [data-action="recap"]')).toHaveCount(0);
      await phone.waitForTimeout(300);
      expect(roleNamesIn(await seenText(phone), allowedRoles(ROLES[ids[i]])), `${theme} ${ids[i]}`).toEqual([]);
    }
    // The positive control: after the end the recap is there.
    await endedBy(srv, god);
    await expect(phones[0].locator('[data-action="recap"]')).toBeVisible();
  }
});

test('[SECRECY:public] in every theme, before «پایان بازی» the laptop\'s DOM holds no recap item and no role name except public ones @S17', async ({ godConsole, device, srv, ctl }) => {
  test.setTimeout(240_000);
  for (const theme of THEMES) {
    await ctl.load('endRecap', theme);
    const god = await godConsole();
    const screen = await device('/screen', recordText);
    await expect(screen.locator('[data-view="game"]')).toBeVisible();
    await expect(screen.locator('[data-recap-item], [data-screen="recap"], [data-recap-hint]')).toHaveCount(0);
    await screen.keyboard.press('Space');
    await screen.waitForTimeout(300);
    await expect(screen.locator('[data-screen="recap"]')).toHaveCount(0);
    expect(roleNamesIn(await seenText(screen), allowedRoles(null)), theme).toEqual([]);
    await endedBy(srv, god);
    await expect(screen.locator('[data-recap-hint]')).toBeVisible();
  }
});

export type { Theme };
