// The phones through the day (S14): the header, the own-turn ring, others' turns, silence, the end of the own turn
// and the eliminated player's phone.
import { speakingOrder } from '../../src/engine/index.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, endEstimate, test } from './fixtures.ts';
import { phoneOf, recordText, ROLE_NAMES, roles, seated, seenText } from './s10-helpers.ts';
import { byRole, firstNight, gameOf, nameOf, TWELVE, walk } from './s11-helpers.ts';
import { livingWithout, vote } from './s13-helpers.ts';
import { barColour, publishAll, SAFFRON, SMALL, spread, toDay, TURQUOISE, voteOutSimple } from './s14-helpers.ts';

test.use({ room: 'game' });

test('[UX9] the phone header reads «روز ۲» by day, «صبح روز ۲» in the morning, «شب ۲» at night and «شب معارفه» on night 0; the laptop dawn reads «صبح روز ۲» @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  expect([t('phase.day', { n: 2 }), t('phase.morningOf', { n: 2 }), t('phase.night', { n: 2 }), t('phase.introNight')]).toEqual(['روز ۲', 'صبح روز ۲', 'شب ۲', 'شب معارفه']);
  const node = await nodeGod(await godConsole());
  const ids = await seated(node, 8, { roleList: SMALL, cards: [] });
  const phone = await phoneOf(device, srv, ids[0]);
  const screen = await device('/screen');
  await node.send('deal');
  await node.send('startNight');
  await expect(phone.locator('[data-screen="night"]')).toContainText(t('phase.introNight'));
  await walk(node);
  await node.send('startDay', { startSeat: 1 });
  await expect(phone.locator('.b-phase')).toHaveText(t('phase.day', { n: 1 }));
  await node.send('callNight');
  await expect(phone.locator('[data-screen="night"]')).toContainText(t('phase.night', { n: 1 }));
  await walk(node);
  await node.send('confirmNight');
  await expect(phone.locator('.b-phase')).toHaveText('صبح روز ۲');
  await expect(screen.locator('[data-screen="morning"] .title')).toHaveText('صبح روز ۲');
  await node.send('startDay', { startSeat: 1 });
  await expect(phone.locator('.b-phase')).toHaveText('روز ۲');
  await node.send('callNight');
  await expect(phone.locator('[data-screen="night"]')).toContainText('شب ۲');
});

test('[A5] the remaining time on the speaker\'s phone, God\'s console and the laptop agree within 300 ms @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDay(node, 8, SMALL, { cards: [] });
  const A = speakingOrder(gameOf(node))[0];
  const phone = await phoneOf(device, srv, A);
  const screen = await device('/screen');
  await node.send('startSpeaker', { playerId: A });
  const pages = [phone, god, screen];
  for (const p of pages) await expect(p.locator('[data-remaining-ms]').first()).toBeVisible();
  const agree = async () => {
    await expect.poll(async () => spread(await Promise.all(pages.map(endEstimate))), { timeout: 6000 }).toBeLessThan(300);
  };
  await agree();
  await node.send('pauseTimer');
  await expect(phone.locator('[data-ring][data-paused]')).toBeVisible();
  await expect(screen.locator('[data-ring][data-paused]')).toBeVisible();
  await agree();
  await node.send('extendTimer', { ms: 15_000 });
  await agree();
  await node.send('resumeTimer');
  await expect(phone.locator('[data-ring]:not([data-paused])')).toBeVisible();
  await agree();
  await phone.reload();
  await expect(phone.locator('[data-remaining-ms]')).toBeVisible();
  await agree();
});

test.describe('a paused long turn at 11 s', () => {
  test.use({ room: 'game', game: 'dayTimer' });

  test('[UX4] the ring turns saffron at 10 s: turquoise at 11 s, saffron at 9 s @S14', async ({ godConsole, nodeGod, device, srv }) => {
    test.setTimeout(90_000);
    const node = await nodeGod(await godConsole());
    const phone = await phoneOf(device, srv, 'p3');
    const ring = phone.locator('[data-ring]');
    await expect(ring).toHaveAttribute('data-paused', '');
    await expect(ring).toHaveAttribute('data-remaining-ms', '11000');
    expect(await barColour(phone)).toBe(TURQUOISE);
    await expect(ring).not.toHaveAttribute('data-last10', '');
    await node.send('resumeTimer');
    await expect.poll(async () => Number(await ring.getAttribute('data-remaining-ms')), { timeout: 8000 }).toBeLessThanOrEqual(9300);
    expect(await barColour(phone)).toBe(SAFFRON);
    await expect(ring).toHaveAttribute('data-last10', '');
  });
});

test('[UX4] the phone vibrates once when its own timer reaches zero @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: [], timersSec: { long: 3, challenge: 3, defense: 3 } });
  const A = speakingOrder(gameOf(node))[0];
  const phone = await phoneOf(device, srv, A, async (page) => {
    await page.addInitScript(() => {
      const w = window as unknown as { vib: unknown[] };
      w.vib = [];
      Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (p: unknown) => (w.vib.push(p), true) });
    });
  });
  await expect(phone.locator('[data-screen="home"]')).toBeVisible();
  await node.send('startSpeaker', { playerId: A });
  await expect(phone.locator('[data-ring]')).toBeVisible();
  const count = () => phone.evaluate(() => (window as unknown as { vib: unknown[] }).vib.length);
  expect(await count()).toBe(0);
  await expect.poll(count, { timeout: 8000 }).toBe(1);
  await phone.waitForTimeout(1500);
  expect(await count()).toBe(1);
});

test('[R26] during a challenge the challenger\'s phone shows «وقت چالش توئه», the speaker\'s phone shows his turn waiting, others show «نوبتِ» the speaker; the laptop shows the challenge panel @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: [] });
  const [A, B, C] = speakingOrder(gameOf(node));
  const [pa, pb, pc] = await Promise.all([A, B, C].map((id) => phoneOf(device, srv, id)));
  const screen = await device('/screen');
  await node.send('startSpeaker', { playerId: A });
  await expect(pa.locator('[data-turn-title]')).toHaveText(t('player.turn.long'));
  await expect(pa.locator('[data-turn-hint]')).toHaveText(t('player.turn.hint'));
  await expect(pc.locator('[data-speaking-line]')).toContainText(nameOf(node, A));
  await expect(screen.locator('[data-challenge-panel]')).toHaveCount(0);
  await expect(screen.locator('[data-screen="board"] [data-speaking]')).toHaveAttribute('data-player', A);
  await node.send('startChallenge', { playerId: B });
  await expect(pb.locator('[data-turn-title]')).toHaveText('وقت چالش توئه');
  await expect(pa.locator('[data-turn-waiting]')).toHaveText(t('player.turn.waiting'));
  await expect(pc.locator('[data-speaking-line]')).toContainText(nameOf(node, A));
  await expect(pc.locator('[data-speaking-line]')).toContainText('نوبتِ');
  await expect(pc.locator('[data-ring]')).toHaveCount(0);
  const panel = screen.locator('[data-challenge-panel]');
  await expect(panel).toContainText(t('public.challenge.title'));
  await expect(panel).toContainText(nameOf(node, A));
  // The laptop's highlight marks the player whose timer runs (the challenger), and nobody while it is paused.
  const lit = screen.locator('[data-screen="board"] [data-speaking]');
  await expect(lit).toHaveCount(1);
  await expect(lit).toHaveAttribute('data-player', B);
  await node.send('pauseTimer');
  await expect(lit).toHaveCount(0);
});

test('[R25] a silenced player\'s phone says so; in defense his ring runs with «امروز ساکتی؛ این وقت بی‌حرف می‌گذره.» @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(120_000);
  const node = await nodeGod(await godConsole());
  await firstNight(node, TWELVE, 12, { cards: [] });
  const S = byRole(node, 'simpleCitizen', 0);
  await walk(node, { psychiatrist: S });
  await node.send('confirmNight');
  await publishAll(node);
  await node.send('startDay', { startSeat: gameOf(node).players.find((p) => p.id === S)?.seat });
  const phone = await phoneOf(device, srv, S);
  await expect(phone.locator('[data-silenced-line]')).toHaveText(t('player.silenced'));
  await vote(node, 'accusation', { [S]: 'need' });
  await node.send('startSpeaker', { playerId: S });
  await expect(phone.locator('[data-turn-title]')).toHaveText(t('player.turn.defense'));
  await expect(phone.locator('[data-turn-silent]')).toHaveText('امروز ساکتی؛ این وقت بی‌حرف می‌گذره.');
  await expect(phone.locator('[data-ring][data-remaining-ms]')).toBeVisible();
});

test('[R34] an eliminated player\'s phone shows «این بازی برای تو تموم شد…» and the roster, and no more roles than before @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: [] });
  const D = livingWithout(node, SMALL, 0);
  const phone = await phoneOf(device, srv, D, recordText);
  await expect(phone.locator('[data-screen="home"]')).toBeVisible();
  await voteOutSimple(node, 0);
  await expect(phone.locator('.b-phase')).toHaveText(t('phase.day', { n: 1 }));
  await expect(phone.locator('.b-out')).toContainText('این بازی برای تو تموم شد');
  await expect(phone.locator('.b-roster')).toBeVisible();
  await expect(phone.locator(`[data-roster-row="${D}"][data-alive="no"]`)).toBeVisible();
  const own = roles.simpleCitizen.name_fa;
  const text = (await seenText(phone)).split(roles.simpleCitizen.card_fa).join(' ');
  expect(ROLE_NAMES.filter((n) => n !== own && text.includes(n))).toEqual([]);
});

test('[UX4] pausing or extending the own timer near its end does not buzz @S14', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDay(node, 8, SMALL, { cards: [], timersSec: { long: 5, challenge: 3, defense: 3 } });
  const A = speakingOrder(gameOf(node))[0];
  const phone = await phoneOf(device, srv, A, async (page) => {
    await page.addInitScript(() => {
      const w = window as unknown as { vib: unknown[] };
      w.vib = [];
      Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (p: unknown) => (w.vib.push(p), true) });
    });
  });
  await expect(phone.locator('[data-screen="home"]')).toBeVisible();
  await node.send('startSpeaker', { playerId: A });
  const ring = phone.locator('[data-ring][data-remaining-ms]');
  // Under half a second left (inside the window where a vanished timer counts as ended), still clear of zero.
  await expect.poll(async () => Number(await ring.getAttribute('data-remaining-ms')), { timeout: 8000, intervals: [20] }).toBeLessThan(450);
  expect(Number(await ring.getAttribute('data-remaining-ms'))).toBeGreaterThan(150);
  await node.send('extendTimer', { ms: 30_000 });
  await node.send('pauseTimer');
  await phone.waitForTimeout(1500);
  expect(await phone.evaluate(() => (window as unknown as { vib: unknown[] }).vib.length)).toBe(0);
});
