import { toFaDigits } from '../../src/client/shared/format.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { endEstimate, expect, test, visibleText } from './fixtures.ts';

const ring = '[data-remaining-ms]';

test('[A5] God pairs with the PIN and starts the timer; player and public agree within 300 ms @S2', async ({ device, srv }) => {
  const god = await device('/god');
  await god.locator('input#pair-code').fill(toFaDigits(srv.code()));
  await god.locator('button[type=submit]').click();
  await expect(god.locator('[data-view="netcheck"]')).toBeVisible();
  const player = await device('/');
  const screen = await device('/screen');
  await expect(player.locator('[data-view="netcheck"]')).toBeVisible();
  await expect(screen.locator('[data-view="netcheck"]')).toBeVisible();
  await god.locator('.btn--primary').click();
  await expect(player.locator(ring)).toBeVisible();
  await expect(screen.locator(ring)).toBeVisible();
  await expect(god.locator(ring)).toBeVisible();
  await player.waitForTimeout(1500); // let the clock samples settle
  const a = await endEstimate(player);
  const b = await endEstimate(screen);
  expect(Math.abs(a - b)).toBeLessThan(300);
  const left = await player.locator(ring).getAttribute('data-remaining-ms');
  expect(Number(left)).toBeLessThan(60_000);
  expect(Number(left)).toBeGreaterThan(50_000);
});

test('[A4] player page reconnects after the test closes its socket and shows the timer again @S2', async ({ device, pairedGod }) => {
  const god = await pairedGod();
  await god.locator('.btn--primary').click();
  let opened = 0;
  const closers: (() => void)[] = [];
  const player = await device('/', async (page) => {
    await page.routeWebSocket('**/ws', (ws) => {
      opened += 1;
      ws.connectToServer();
      closers.push(() => ws.close());
    });
  });
  await expect(player.locator('[data-status="open"]')).toBeVisible();
  await expect(player.locator(ring)).toBeVisible();
  closers[0]();
  await expect.poll(() => opened, { timeout: 15_000 }).toBeGreaterThanOrEqual(2);
  await expect(player.locator('[data-status="open"]')).toBeVisible();
  await expect(player.locator(ring)).toBeVisible();
  const left = Number(await player.locator(ring).getAttribute('data-remaining-ms'));
  expect(left).toBeGreaterThan(0);
});

test('[A10] pairing link #pair= pairs and removes the code from the address bar @S2', async ({ device, srv }) => {
  const code = srv.code();
  const god = await device(`/god#pair=${code}`);
  await expect(god.locator('[data-view="netcheck"]')).toBeVisible();
  expect(god.url()).not.toContain('pair');
  expect(god.url()).not.toContain(code);
  const stored = await god.evaluate(() => localStorage.getItem('mafia.token.god'));
  expect(stored).toBeTruthy();
});

test('[A10] wrong code shows the bad-code text; asking another God shows pending @S2', async ({ device, srv }) => {
  const god = await device('/god');
  await expect(god.locator('.status')).toHaveText(t('unpaired.idle'));
  const wrong = srv.code() === '000000' ? '111111' : '000000';
  await god.locator('input#pair-code').fill(wrong);
  await god.locator('button[type=submit]').click();
  await expect(god.locator('.status')).toHaveText(t('unpaired.badCode'));
  await god.locator('.pair-ask button').click();
  await expect(god.locator('.status')).toHaveText(t('unpaired.pending'));
});

test('[UX7] a second phone asks to be God and the first allows it @S2', async ({ device, pairedGod }) => {
  const first = await pairedGod();
  const second = await device('/god');
  await second.locator('.pair-ask button').click();
  await expect(second.locator('.status')).toHaveText(t('unpaired.pending'));
  await expect(first.locator('.request')).toBeVisible();
  await expect(first.locator('.request')).toContainText(t('pair.requestTitle'));
  await first.locator('.btn--allow').click();
  await expect(second.locator('[data-view="netcheck"]')).toBeVisible();
  await expect(first.locator('.request')).toHaveCount(0);
});

test('[A4] a refused command shows its Persian reason @S2', async ({ device, srv }) => {
  const god = await device('/god', async (page) => {
    await page.routeWebSocket('**/ws', (ws) => {
      const server = ws.connectToServer();
      ws.onMessage((message) => {
        const text = String(message);
        const frame = JSON.parse(text) as { frame: string; id?: string };
        if (frame.frame === 'command') {
          ws.send(JSON.stringify({ frame: 'ack', id: frame.id, ok: false, refused: { key: 'timerRunning' } }));
        } else {
          server.send(text);
        }
      });
    });
  });
  await god.locator('input#pair-code').fill(srv.code());
  await god.locator('button[type=submit]').click();
  await expect(god.locator('[data-view="netcheck"]')).toBeVisible();
  await god.locator('.btn--primary').click();
  await expect(god.locator('.toast')).toHaveText(t('refusal.timerRunning'));
});

test('[UX10] html has lang fa, dir rtl, data-theme; theme a and c change --bg @S2', async ({ device }) => {
  const page = await device('/screen');
  await expect(page.locator('[data-view="netcheck"]')).toBeVisible();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('lang', 'fa');
  await expect(html).toHaveAttribute('dir', 'rtl');
  await expect(html).toHaveAttribute('data-theme', 'b');
  const bg = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
  expect(await bg()).toBe('#0b1533');
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'a'));
  expect(await bg()).toBe('#0a0a0c');
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'c'));
  expect(await bg()).toBe('#ece2cb');
});

test('[A11] keep-awake video starts on the first tap and restarts when visible @S2', async ({ device }) => {
  const page = await device('/');
  await expect(page.locator('[data-view="netcheck"]')).toBeVisible();
  await expect(page.locator('video')).toHaveCount(0);
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  const video = page.locator('video');
  await expect(video).toHaveCount(1);
  expect(await video.evaluate((v: HTMLVideoElement) => [v.muted, v.playsInline, v.loop, v.src.startsWith('data:video/mp4')])).toEqual([true, true, true, true]);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused), { timeout: 10_000 }).toBe(true);
  await video.evaluate((v: HTMLVideoElement) => v.pause());
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused), { timeout: 10_000 }).toBe(true);
  await expect(page.locator('.hint--tap')).toHaveCount(0);
});

test('[UX9] the address is an LTR box with Latin digits; every other number is in Persian digits @S2', async ({ device, pairedGod, srv }) => {
  const god = await pairedGod();
  await god.locator('.btn--primary').click();
  const player = await device('/');
  const screen = await device('/screen');
  await expect(player.locator(ring)).toBeVisible();
  await expect(screen.locator(ring)).toBeVisible();
  const box = screen.locator('[data-latin="address"]');
  await expect(box).toHaveAttribute('dir', 'ltr');
  await expect(box).toHaveText(`${srv.url}/`);
  for (const page of [god, player, screen]) {
    const text = await visibleText(page);
    expect(text).not.toMatch(/[0-9]/);
    expect(text).toMatch(/[۰-۹]/);
  }
  const unpaired = await device('/god');
  await expect(unpaired.locator('.status')).toBeVisible();
  expect(await visibleText(unpaired)).not.toMatch(/[0-9]/);
});

for (const who of ['public', 'player'] as const) {
  test(`[SECRECY:${who}] ${who} page never shows the God code or token @S2`, async ({ device, pairedGod, srv }) => {
    const god = await pairedGod();
    await god.locator('.btn--primary').click();
    const code = srv.code();
    const token = await god.evaluate(() => localStorage.getItem('mafia.token.god'));
    expect(token).toBeTruthy();
    const page = await device(who === 'public' ? '/screen' : '/');
    await expect(page.locator(ring)).toBeVisible();
    const codes = [code, toFaDigits(code)];
    const html = await page.evaluate(() => document.documentElement.outerHTML);
    const text = await page.evaluate(() => document.body.innerText);
    for (const c of codes) {
      for (const where of [html, text]) expect(where).not.toMatch(new RegExp(`(?<!\\d)${c}(?!\\d)`));
    }
    for (const where of [html, text]) expect(where).not.toContain(token as string);
    const keys = await page.evaluate(() => {
      const out: string[] = [];
      for (let i = 0; i < localStorage.length; i++) out.push(`${localStorage.key(i)}=${localStorage.getItem(localStorage.key(i) as string)}`);
      return out.join('\n');
    });
    expect(keys).not.toContain(token as string);
    expect(keys).not.toContain('mafia.token.god');
  });
}
