// Theme A through the day (S15): the S14 flow on theme C's phones and laptop.
import type { Page } from '@playwright/test';
import { speakingOrder } from '../../src/engine/index.ts';
import { cardName, cardTodo, roleName } from '../../src/client/shared/content.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { endEstimate, expect, test } from './fixtures.ts';
import { phoneOf, recordText, ROLE_NAMES, roles, seenText } from './s10-helpers.ts';
import { byRole, hold } from './s11-helpers.ts';
import { expectStage, nameOf, roleNamesIn } from './s13-helpers.ts';
import { measureC, cards, fuseOf, INK, STAMP, doctorOf, gameOf, livingWithout, longDayC, SMALL, spread, toDayC, vote, voteOutSimple } from './s16-helpers.ts';

test.use({ room: 'game' });

test('[A5] in theme C the remaining time on the speaker\'s phone, God\'s console and the laptop agree within 300 ms @S16', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDayC(node, 8, SMALL, { cards: [] });
  const A = speakingOrder(gameOf(node))[0];
  const phone = await phoneOf(device, srv, A);
  const screen = await device('/screen');
  await node.send('startSpeaker', { playerId: A });
  const pages = [phone, god, screen];
  for (const p of pages) await expect(p.locator('[data-remaining-ms]').first()).toBeVisible();
  await expect(phone.locator('[data-ring][data-size="phone"] .c-fuse__bar')).toBeVisible();
  await expect(screen.locator('[data-ring][data-size="tv"] .c-fuse__bar')).toBeVisible();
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

test.describe('a paused long turn at 11 s in theme C', () => {
  test.use({ room: 'game', game: 'dayTimer', theme: 'c' });

  test('[UX4] in theme C the fuse burns down with the remaining time and turns stamp red at 10 s, on the phone and the laptop @S16', async ({ godConsole, nodeGod, device, srv }) => {
    test.setTimeout(90_000);
    const node = await nodeGod(await godConsole());
    const phone = await phoneOf(device, srv, 'p3');
    const screen = await device('/screen');
    const duration = gameOf(node).timer?.durationMs as number;
    expect(duration).toBeGreaterThan(11_000);
    for (const page of [phone, screen]) {
      const ring = page.locator('[data-ring]');
      await expect(ring).toHaveAttribute('data-paused', '');
      await expect(ring).toHaveAttribute('data-remaining-ms', '11000');
      const fuse = await fuseOf(page);
      expect(fuse.colour).toBe(INK);
      expect(Math.abs(fuse.ratio - 11_000 / duration)).toBeLessThan(0.03);
      await expect(ring).not.toHaveAttribute('data-last10', '');
    }
    await node.send('resumeTimer');
    // The ratio at two times 2 s apart: it shrinks and matches remaining / duration within 3 %.
    const read = async (page: typeof phone) => {
      const [fuse, left] = await Promise.all([fuseOf(page), page.locator('[data-ring]').getAttribute('data-remaining-ms')]);
      return { ratio: fuse.ratio, left: Number(left) };
    };
    for (const page of [phone, screen]) {
      await expect.poll(async () => Number(await page.locator('[data-ring]').getAttribute('data-remaining-ms')), { timeout: 8000 }).toBeLessThanOrEqual(10_900);
      const first = await read(page);
      await page.waitForTimeout(2000);
      const second = await read(page);
      expect(second.ratio).toBeLessThan(first.ratio);
      for (const x of [first, second]) expect(Math.abs(x.ratio - x.left / duration)).toBeLessThan(0.03);
    }
    for (const page of [phone, screen]) {
      await expect.poll(async () => Number(await page.locator('[data-ring]').getAttribute('data-remaining-ms')), { timeout: 8000 }).toBeLessThanOrEqual(9300);
      await expect(page.locator('[data-ring]')).toHaveAttribute('data-last10', '');
      expect((await fuseOf(page)).colour).toBe(STAMP);
      expect(await page.locator('[data-ring] .c-fuse__digits').evaluate((e) => getComputedStyle(e).color)).toBe(STAMP);
    }
  });
});

test('[R24] in theme C an open accusation tally reaches the laptop only after God posts it; a closed vote never shows counts, only its outcome @S16', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDayC(node, 8, SMALL, { cards: [], timersSec: { long: 60, challenge: 30, defense: 60 } });
  const A = livingWithout(node, SMALL, 0);
  const B = livingWithout(node, SMALL, 1);
  const screen = await device('/screen', recordText);
  await node.send('openVote', { kind: 'accusation' });
  await node.send('setVoteCounts', { counts: { [A]: 5, [B]: 6 } });
  await expect(screen.locator('[data-layout="c"] [data-vote-banner][data-visibility="open"]')).toContainText(t('public.vote.open'));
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

test('[R23] in theme C the laptop shows one face-down card per tied player, flips each called number, and exactly one is red @S16', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDayC(node, 8, SMALL, { cards: [] });
  const [A, B] = [livingWithout(node, SMALL, 0), livingWithout(node, SMALL, 1)];
  const screen = await device('/screen');
  await vote(node, 'accusation', { [A]: 'need', [B]: 'need' });
  await vote(node, 'elimination', { [A]: 3, [B]: 3 });
  await expectStage(node, 'lottery');
  await expect(screen.locator('[data-layout="c"] [data-lottery]')).toContainText(t('public.lottery.title'));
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

test('[R16] in theme C only the drawer\'s phone shows the card before God publishes it; after publishing the laptop shows its name and text; other phones never show it @S16', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  await toDayC(node, 8, SMALL, { cards: ['greenPath'] });
  const D = livingWithout(node, SMALL, 0);
  const E = livingWithout(node, SMALL, 1);
  const [pd, pe] = [await phoneOf(device, srv, D, recordText), await phoneOf(device, srv, E, recordText)];
  const screen = await device('/screen', recordText);
  const shown = screen.locator('[data-layout="c"] [data-published-card]');
  await voteOutSimple(node, 0);
  await node.send('drawCard', { playerId: D });
  await expect(pd.locator('[data-layout="c"] [data-last-move]')).toContainText(cardName('greenPath'));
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

test('[UX1] in theme C after «پایان بازی» the laptop\'s end scene finishes within 4 s and every page shows every role; each phone shows its own role and the winners @S16', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(120_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDayC(node, 8, SMALL, { cards: [] });
  const gf = byRole(node, 'godfather');
  const doc = byRole(node, 'doctor');
  const screen = await device('/screen');
  const [pg, pd] = await Promise.all([phoneOf(device, srv, gf), phoneOf(device, srv, doc)]);
  await vote(node, 'accusation', { [gf]: 'need' });
  await vote(node, 'elimination', { [gf]: 'need' });
  await expectStage(node, 'over');
  await expect(screen.locator('[data-screen="end"]')).toHaveCount(0);
  await hold(god, '[data-action="end-game"]', 1900);
  const end = screen.locator('[data-screen="end"][data-layout="c"]');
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
    const screenEl = page.locator('[data-screen="end"][data-layout="c"]');
    await expect(screenEl).toBeVisible();
    await expect(screenEl.locator('[data-end-mine]')).toContainText(roleName(players.find((p) => p.id === id)?.role as never));
    await expect(screenEl.locator('[data-end-result]')).toContainText(won ? t('player.end.won') : t('player.end.lost'));
    await expect(screenEl).toContainText(t('end.citizens'));
    for (const p of players) await expect(screenEl.locator(`[data-end-player="${p.id}"]`)).toContainText(roleName(p.role as never));
  };
  await mine(pd, doc, true);
  await mine(pg, gf, false);
});

test('[SECRECY:player] in theme C, from dealing to before the end no phone\'s DOM holds a role name other than its own and the public ones, nor a card it did not draw before publishing @S16', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(180_000);
  const node = await nodeGod(await godConsole());
  let phones: Page[] = [];
  let ids: string[] = [];
  await longDayC(
    node,
    async () => undefined,
    async (all) => {
      ids = all.slice(0, 3);
      phones = await Promise.all(ids.map((id) => phoneOf(device, srv, id, recordText)));
    },
  );
  await expect(phones[0].locator('[data-layout="c"] [data-phase-title]')).toHaveText(t('phase.day', { n: 2 }));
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

test('[SECRECY:public] in theme C, from dealing to before the end the laptop\'s DOM holds no role name except public ones, no closed-vote count and no unpublished card @S16', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(180_000);
  const node = await nodeGod(await godConsole());
  let screen!: Page;
  let unpublished = '';
  let before = '';
  await longDayC(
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
  await expect(screen.locator('[data-layout="c"]')).toBeVisible();
  const text = await seenText(screen);
  expect(text).toContain(t('public.stage.lottery'));
  expect(roleNamesIn(text)).toEqual([]);
  expect(before).not.toContain(unpublished);
  expect(text).not.toContain(cardName('dizziness'));
  expect(text).not.toContain(t('public.tally.title'));
  expect(text).not.toContain('گیج');
});

/** A 5 s long turn and a 3 s challenge: both end by their own timeout. */
const CHALLENGE_PATCH = { cards: [], timersSec: { long: 5, challenge: 3, defense: 60 } };
const DURING = t('public.challenge.during', { name: '' }).trim();

test('[R26] in theme C a challenge before the first speaker and between two turns shows the fuse with P\'s name and the «چالش» pill without «توی نوبت»; during S\'s turn it says «توی نوبت S»; the highlight is only on the running timer\'s owner @S16', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(120_000);
  const node = await nodeGod(await godConsole());
  await toDayC(node, 8, SMALL, CHALLENGE_PATCH);
  const order = speakingOrder(gameOf(node));
  const [A, P, Q] = order;
  const screen = await device('/screen');
  const board = screen.locator('[data-layout="c"][data-screen="board"]');
  await expect(board).toBeVisible();
  const lit = (id: string) => board.locator(`[data-player="${id}"][data-speaking]`);
  await expect(board.locator('[data-speaking]')).toHaveCount(0);
  // Before the first speaker: P's challenge runs alone.
  await node.send('startChallenge', { playerId: P });
  await expect(board.locator('[data-ring] [data-ring-who]')).toContainText(nameOf(node, P));
  await expect(board.locator('[data-ring] .c-fuse__bar')).toBeVisible();
  const pill = board.locator('[data-challenge-panel]');
  await expect(pill).toContainText(t('public.challenge.title'));
  await expect(pill).not.toContainText(DURING);
  await expect(lit(P)).toHaveCount(1);
  await expect(board.locator('[data-speaking]')).toHaveCount(1);
  await expect.poll(() => gameOf(node).timer, { timeout: 9000 }).toBeUndefined();
  await expect(board.locator('[data-speaking]')).toHaveCount(0);
  // A speaks; Q challenges during A's turn: the panel says whose turn waits, the highlight moves to Q.
  await node.send('startSpeaker', { playerId: A });
  await expect(board.locator('[data-ring] [data-ring-who]')).toContainText(nameOf(node, A));
  await expect(lit(A)).toHaveCount(1);
  await node.send('startChallenge', { playerId: Q });
  await expect(board.locator('[data-ring] [data-ring-who]')).toContainText(nameOf(node, Q));
  await expect(board.locator('[data-challenge-panel]')).toContainText(DURING);
  await expect(board.locator('[data-challenge-panel]')).toContainText(nameOf(node, A));
  await expect(board.locator('[data-speaking]')).toHaveCount(1);
  await expect(lit(Q)).toHaveCount(1);
  await expect(lit(A)).toHaveCount(0);
  // The challenge ends, A's turn resumes and ends: nothing runs, nobody is lit, the pill is gone.
  await expect.poll(() => gameOf(node).timer, { timeout: 20_000 }).toBeUndefined();
  await expect(board.locator('[data-challenge-panel]')).toHaveCount(0);
  await expect(board.locator('[data-speaking]')).toHaveCount(0);
  // Between two turns: A's turn is over and the next speaker has not started; R's challenge runs alone.
  const R = order[3];
  await node.send('startChallenge', { playerId: R });
  await expect(board.locator('[data-ring] [data-ring-who]')).toContainText(nameOf(node, R));
  await expect(board.locator('[data-challenge-panel]')).toContainText(t('public.challenge.title'));
  await expect(board.locator('[data-challenge-panel]')).not.toContainText(DURING);
  await expect(lit(R)).toHaveCount(1);
  await expect(board.locator('[data-speaking]')).toHaveCount(1);
  expect(gameOf(node).timer?.resumes).toBeUndefined();
  await expect.poll(() => gameOf(node).timer, { timeout: 12_000 }).toBeUndefined();
  await expect(board.locator('[data-challenge-panel]')).toHaveCount(0);
  await expect(board.locator('[data-speaking]')).toHaveCount(0);
  await expect(board.locator('[data-ring][data-remaining-ms]')).toHaveCount(0);
  // A paused timer lights nobody.
  const S = order[5];
  await node.send('startSpeaker', { playerId: S });
  await expect(lit(S)).toHaveCount(1);
  await node.send('pauseTimer');
  await expect(board.locator('[data-ring][data-paused]')).toBeVisible();
  await expect(board.locator('[data-speaking]')).toHaveCount(0);
});

for (const n of [12, 20]) {
  test.describe(`with ${n} players`, () => {
    test('[UX10] in theme C the laptop keeps the polaroid roster inside 1280×720 with 12 and with 20 players, before the first speaker and in a turn: the stage ends above the roster, no text under 20 px, each «بیرون» stamp inside its photo and clear of the name, the speaker\'s name at least 56 px @S16', async ({ godConsole, nodeGod, device }) => {
      test.setTimeout(150_000);
      const node = await nodeGod(await godConsole());
      let screen!: Awaited<ReturnType<typeof device>>;
      await toDayC(node, n, SMALL, { cards: [], timersSec: { long: 60, challenge: 4, defense: 60 } }, 1, async () => {
        screen = await device('/screen');
        await screen.setViewportSize({ width: 1280, height: 720 });
      });
      const order = speakingOrder(gameOf(node));
      // Two players put out, one of them a long-named seat.
      const out = order.slice(-2);
      for (const id of out) await node.send('eliminate', { playerId: id, cause: 'other' });
      const board = screen.locator('[data-layout="c"][data-screen="board"]');
      await expect(board).toBeVisible();
      await expect(board.locator('[data-out-badge]')).toHaveCount(2);
      const check = async (what: string, who: boolean) => {
        await screen.waitForTimeout(600);
        const m = await measureC(screen);
        expect(m.roster, `${what}: roster`).not.toBeNull();
        expect(m.roster?.top, `${what}: roster top`).toBeGreaterThanOrEqual(0);
        expect(m.roster?.bottom, `${what}: roster inside 720`).toBeLessThanOrEqual(720);
        if (m.stageBottom !== null) expect(m.stageBottom, `${what}: the stage ends above the roster`).toBeLessThanOrEqual(m.roster?.top as number);
        expect(m.small, `${what}: text under 20 px`).toEqual([]);
        expect(m.outBadges.length, `${what}: out stamps`).toBe(2);
        for (const b of m.outBadges) expect(b, `${what}: out stamp`).toEqual({ inside: true, clearOfName: true });
        if (who) {
          expect(m.who, `${what}: speaker`).not.toBeNull();
          expect(m.who?.size, `${what}: speaker's name size`).toBeGreaterThanOrEqual(56);
          expect(m.who?.seatSize, `${what}: speaker's seat size`).toBeGreaterThanOrEqual(22);
        }
        expect(await screen.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), `${what}: no vertical scroll`).toBe(true);
      };
      // Before the first speaker: the longest queue, with a challenge.
      const P = order[0];
      await node.send('startChallenge', { playerId: P });
      await expect(board.locator('[data-ring] [data-ring-who]')).toBeVisible();
      await check('challenge before the first speaker', true);
      await expect.poll(() => gameOf(node).timer, { timeout: 12_000 }).toBeUndefined();
      await check('queue before the first speaker', false);
      // In a long turn.
      await node.send('startSpeaker', { playerId: order[1] });
      await expect(board.locator('[data-ring] [data-ring-who]')).toBeVisible();
      await check('a long turn', true);
    });
  });
}
