// Theme A through the day (S15): the S14 flow on theme A's phones and laptop.
import type { Page } from '@playwright/test';
import { speakingOrder } from '../../src/engine/index.ts';
import { cardName, cardTodo, roleName } from '../../src/client/shared/content.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { endEstimate, expect, test } from './fixtures.ts';
import { phoneOf, recordText, ROLE_NAMES, roles, seenText } from './s10-helpers.ts';
import { byRole, hold } from './s11-helpers.ts';
import { expectStage, nameOf, roleNamesIn } from './s13-helpers.ts';
import { AMBER, BLOOD, barColourA, cards, doctorOf, gameOf, livingWithout, longDayA, SMALL, spread, toDayA, vote, voteOutSimple } from './s15-helpers.ts';

test.use({ room: 'game' });

test('[A5] in theme A the remaining time on the speaker\'s phone, God\'s console and the laptop agree within 300 ms @S15', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDayA(node, 8, SMALL, { cards: [] });
  const A = speakingOrder(gameOf(node))[0];
  const phone = await phoneOf(device, srv, A);
  const screen = await device('/screen');
  await node.send('startSpeaker', { playerId: A });
  const pages = [phone, god, screen];
  for (const p of pages) await expect(p.locator('[data-remaining-ms]').first()).toBeVisible();
  await expect(phone.locator('[data-ring][data-size="phone"] .a-ring__bar')).toBeVisible();
  await expect(screen.locator('[data-ring][data-size="tv"] .a-ring__bar')).toBeVisible();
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

test.describe('a paused long turn at 11 s in theme A', () => {
  test.use({ room: 'game', game: 'dayTimer', theme: 'a' });

  test('[UX4] in theme A the ring turns blood red at 10 s: amber at 11 s, red at 9 s @S15', async ({ godConsole, nodeGod, device, srv }) => {
    test.setTimeout(90_000);
    const node = await nodeGod(await godConsole());
    const phone = await phoneOf(device, srv, 'p3');
    const ring = phone.locator('[data-ring]');
    await expect(ring).toHaveAttribute('data-paused', '');
    await expect(ring).toHaveAttribute('data-remaining-ms', '11000');
    expect(await barColourA(phone)).toBe(AMBER);
    await expect(ring).not.toHaveAttribute('data-last10', '');
    await node.send('resumeTimer');
    await expect.poll(async () => Number(await ring.getAttribute('data-remaining-ms')), { timeout: 8000 }).toBeLessThanOrEqual(9300);
    expect(await barColourA(phone)).toBe(BLOOD);
    await expect(ring).toHaveAttribute('data-last10', '');
  });
});

test('[R24] in theme A an open accusation tally reaches the laptop only after God posts it; a closed vote never shows counts, only its outcome @S15', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDayA(node, 8, SMALL, { cards: [], timersSec: { long: 60, challenge: 30, defense: 60 } });
  const A = livingWithout(node, SMALL, 0);
  const B = livingWithout(node, SMALL, 1);
  const screen = await device('/screen', recordText);
  await node.send('openVote', { kind: 'accusation' });
  await node.send('setVoteCounts', { counts: { [A]: 5, [B]: 6 } });
  await expect(screen.locator('[data-layout="a"] [data-vote-banner][data-visibility="open"]')).toContainText(t('public.vote.open'));
  await expect(screen.locator('[data-tally]')).toHaveCount(0);
  await node.send('postTally');
  await expect(screen.locator(`[data-tally-of="${A}"]`)).toContainText(t('public.tally.votes', { n: 5 }));
  await expect(screen.locator(`[data-tally-of="${B}"]`)).toContainText(t('public.tally.votes', { n: 6 }));
  await node.send('applyVote');
  await expect(screen.locator('[data-outcome][data-kind="defense"]')).toContainText(nameOf(node, A));
  await expect(screen.locator('[data-outcome][data-kind="defense"]')).toContainText(t('public.outcome.defenseMany'));
  await node.send('openVote', { kind: 'elimination' });
  await node.send('setVoteCounts', { counts: { [A]: 4, [B]: 0 } });
  await expect(screen.locator('[data-vote-banner][data-visibility="closed"]')).toContainText(t('public.vote.closed'));
  await expect(screen.locator('[data-tally]')).toHaveCount(0);
  await expect(node.send('postTally')).rejects.toThrow();
  expect(await screen.locator('body').textContent()).not.toContain(t('public.tally.votes', { n: 4 }));
  await node.send('applyVote');
  await expect(screen.locator('[data-outcome]')).toContainText(nameOf(node, A));
  await expect(screen.locator('[data-tally]')).toHaveCount(0);
  expect(await seenText(screen)).not.toContain(t('public.tally.votes', { n: 4 }));
});

test('[R23] in theme A the laptop shows one face-down card per tied player, flips each called number, and exactly one is red @S15', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDayA(node, 8, SMALL, { cards: [] });
  const [A, B] = [livingWithout(node, SMALL, 0), livingWithout(node, SMALL, 1)];
  const screen = await device('/screen');
  await vote(node, 'accusation', { [A]: 'need', [B]: 'need' });
  await vote(node, 'elimination', { [A]: 3, [B]: 3 });
  await expectStage(node, 'lottery');
  await expect(screen.locator('[data-layout="a"] [data-lottery]')).toContainText(t('public.lottery.title'));
  await expect(screen.locator('[data-lottery] [data-card]')).toHaveCount(2);
  await expect(screen.locator('[data-lottery] [data-red], [data-lottery] [data-safe]')).toHaveCount(0);
  await node.send('shuffleLottery');
  await expect(screen.locator('[data-lottery] [data-card]')).toHaveCount(2);
  expect(await screen.locator('body').evaluate((b) => b.innerHTML)).not.toContain('redIndex');
  await node.send('pickLottery', { playerId: A, card: 1 });
  await expect(screen.locator('[data-lottery] [data-card="1"]:is([data-red], [data-safe])')).toHaveCount(1);
  if (gameOf(node).published.lottery?.picks.every((p) => !p.red)) {
    await expect(screen.locator('[data-lottery] [data-card="2"]:is([data-red], [data-safe])')).toHaveCount(0);
    await node.send('pickLottery', { playerId: B, card: 2 });
    await expect(screen.locator('[data-lottery] [data-card="2"]:is([data-red], [data-safe])')).toHaveCount(1);
  }
  await expect(screen.locator('[data-lottery] [data-red]')).toHaveCount(1);
  await expect(screen.locator('[data-lottery]')).toContainText(t('public.lottery.out'));
});

test('[R16] in theme A only the drawer\'s phone shows the card before God publishes it; after publishing the laptop shows its name and text; other phones never show it @S15', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDayA(node, 8, SMALL, { cards: ['greenPath'] });
  const D = livingWithout(node, SMALL, 0);
  const E = livingWithout(node, SMALL, 1);
  const [pd, pe] = [await phoneOf(device, srv, D, recordText), await phoneOf(device, srv, E, recordText)];
  const screen = await device('/screen', recordText);
  const shown = screen.locator('[data-layout="a"] [data-published-card]');
  await voteOutSimple(node, 0);
  await node.send('drawCard', { playerId: D });
  await expect(pd.locator('[data-layout="a"] [data-last-move]')).toContainText(cardName('greenPath'));
  await expect(pd.locator('[data-last-move]')).toContainText(cardTodo('greenPath'));
  await expect(pd.locator('[data-last-move]')).toContainText(t('player.lastMove.secret'));
  await expect(pd.locator('[data-last-move]')).not.toHaveAttribute('data-published', '');
  await node.send('setCardChoice', { choice: { target: doctorOf(node) } });
  await pe.waitForTimeout(400);
  await expect(shown).toHaveCount(0);
  expect(await seenText(screen)).not.toContain(cardName('greenPath'));
  expect(await seenText(pe)).not.toContain(cardName('greenPath'));
  await node.send('publishCard');
  await expect(shown).toContainText(cardName('greenPath'));
  const prefix = `${cardName('greenPath')}:`;
  expect(cards.greenPath.publish_fa.startsWith(prefix)).toBe(true);
  await expect(shown.locator('strong')).toHaveText(cardName('greenPath'));
  await expect(shown.locator('[data-published-text]')).toHaveText(cards.greenPath.publish_fa.slice(prefix.length).trim());
  await expect(pd.locator('[data-last-move]')).toHaveAttribute('data-published', '');
  await expect(pd.locator('[data-last-move]')).toContainText(t('player.lastMove.published'));
  expect(await seenText(pe)).not.toContain(cardName('greenPath'));
  expect(await seenText(pe)).not.toContain(cardTodo('greenPath'));
});

test('[UX1] in theme A after «پایان بازی» the laptop\'s end scene finishes within 4 s and every page shows every role; each phone shows its own role and the winners @S15', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(120_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDayA(node, 8, SMALL, { cards: [] });
  const gf = byRole(node, 'godfather');
  const doc = byRole(node, 'doctor');
  const screen = await device('/screen');
  const [pg, pd] = await Promise.all([phoneOf(device, srv, gf), phoneOf(device, srv, doc)]);
  await vote(node, 'accusation', { [gf]: 'need' });
  await vote(node, 'elimination', { [gf]: 'need' });
  await expectStage(node, 'over');
  await expect(screen.locator('[data-screen="end"]')).toHaveCount(0);
  await hold(god, '[data-action="end-game"]', 1900);
  const end = screen.locator('[data-screen="end"][data-layout="a"]');
  await expect(end).toBeVisible();
  const began = Date.now();
  await expect(end).toContainText(t('end.citizens'));
  await expect(end).toContainText(t('public.end.citizens'));
  const players = gameOf(node).players;
  for (const p of players) await expect(end.locator(`[data-end-player="${p.id}"]`)).toContainText(roleName(p.role as never));
  await expect(end.locator('[data-end-player][data-winner]')).toHaveCount(players.length - 1);
  // The scene is over within 4 s: no animation on the page is still running.
  await expect.poll(() => screen.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length), { timeout: 4500 }).toBe(0);
  expect(Date.now() - began).toBeLessThan(4600);
  const mine = async (page: Page, id: string, won: boolean) => {
    const screenEl = page.locator('[data-screen="end"][data-layout="a"]');
    await expect(screenEl).toBeVisible();
    await expect(screenEl.locator('[data-end-mine]')).toContainText(roleName(players.find((p) => p.id === id)?.role as never));
    await expect(screenEl.locator('[data-end-result]')).toContainText(won ? 'بردی! دمت گرم.' : t('player.end.lost'));
    await expect(screenEl).toContainText(t('end.citizens'));
    for (const p of players) await expect(screenEl.locator(`[data-end-player="${p.id}"]`)).toContainText(roleName(p.role as never));
  };
  await mine(pd, doc, true);
  await mine(pg, gf, false);
});

test('[SECRECY:player] in theme A, from dealing to before the end no phone\'s DOM holds a role name other than its own and the public ones, nor a card it did not draw before publishing @S15', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(180_000);
  const node = await nodeGod(await godConsole());
  let phones: Page[] = [];
  let ids: string[] = [];
  await longDayA(
    node,
    async () => undefined,
    async (all) => {
      ids = all.slice(0, 3);
      phones = await Promise.all(ids.map((id) => phoneOf(device, srv, id, recordText)));
    },
  );
  await expect(phones[0].locator('[data-layout="a"] [data-phase-title]')).toHaveText(t('phase.day', { n: 2 }));
  const drawn = gameOf(node).lastMoves;
  expect(drawn.length).toBeGreaterThan(0);
  for (let i = 0; i < phones.length; i++) {
    await phones[i].waitForTimeout(300);
    const own = roles[gameOf(node).players.find((p) => p.id === ids[i])?.role as string];
    const text = (await seenText(phones[i])).split(own.card_fa).join(' ').split(own.name_fa).join(' ');
    expect(ROLE_NAMES.filter((n) => n !== own.name_fa && text.includes(n)), `roles on phone ${i}`).toEqual([]);
    const mineCards = drawn.filter((m) => m.playerId === ids[i]).map((m) => m.card);
    for (const m of drawn) {
      if (mineCards.includes(m.card)) continue;
      expect(text, `card on phone ${i}`).not.toContain(cardName(m.card));
    }
  }
});

test('[SECRECY:public] in theme A, from dealing to before the end the laptop\'s DOM holds no role name except public ones, no closed-vote count and no unpublished card @S15', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(180_000);
  const node = await nodeGod(await godConsole());
  let screen!: Page;
  let unpublished = '';
  let before = '';
  await longDayA(
    node,
    async () => {
      before = await seenText(screen);
      unpublished = cardName(gameOf(node).lastMoves.at(-1)?.card as never);
    },
    async () => {
      screen = await device('/screen', recordText);
      await expect(screen.locator('[data-view]')).toBeVisible();
    },
  );
  await screen.waitForTimeout(500);
  await expect(screen.locator('[data-layout="a"]')).toBeVisible();
  const text = await seenText(screen);
  expect(text).toContain(t('public.stage.lottery'));
  expect(roleNamesIn(text)).toEqual([]);
  expect(before).not.toContain(unpublished);
  expect(text).not.toContain(cardName('dizziness'));
  expect(text).not.toContain(t('public.tally.title'));
  expect(text).not.toContain('گیج');
});
