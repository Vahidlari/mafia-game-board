// God's day, part three (S13): the end of the day, the last-move card, the end screen and what no other screen holds.
import { dealList, todaysDraw } from '../../src/engine/index.ts';
import { cardName, roleName } from '../../src/client/shared/content.ts';
import { t } from '../../src/client/shared/i18n.ts';
import type { Page } from '@playwright/test';
import { expect, test, type NodeGod } from './fixtures.ts';
import { phoneOf, recordText, ROLE_NAMES, roles, seenText } from './s10-helpers.ts';
import { byRole, gameOf, hold, nameOf, walk } from './s11-helpers.ts';
import { expectStage, livingWithout, order, roleNamesIn, toDay, vote } from './s13-helpers.ts';

test.use({ room: 'game' });

const SMALL = ['godfather', 'doctor', 'detective'];

/** Eight players, one Godfather: a vote puts him out and the citizens' win hint shows. */
async function godfatherOut(node: NodeGod, patch: Record<string, unknown>): Promise<string> {
  await toDay(node, 8, SMALL, patch);
  const gf = byRole(node, 'godfather');
  await vote(node, 'accusation', { [gf]: 'need' });
  await vote(node, 'elimination', { [gf]: 'need' });
  await expectStage(node, 'over');
  return gf;
}

const draw = (node: NodeGod) => todaysDraw(gameOf(node));

test('[R3] a vote that reaches a win shows the banner before any card; God draws Beautiful Mind, guesses right, publishes, the drawer is back and the banner is gone @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  const gf = await godfatherOut(node, { cards: ['beautifulMind'] });
  const banner = god.locator('[data-win]');
  await expect(banner).toContainText(t('god.win.citizens'));
  await expect(god.locator('[data-screen="day"][data-stage="over"]')).toBeVisible();
  await expect(god.locator('[data-card-panel]')).toHaveCount(0);
  await god.locator('[data-action="draw-card"]').click();
  await expect.poll(() => draw(node)?.card).toBe('beautifulMind');
  await expect(god.locator('[data-card-panel]')).toContainText(cardName('beautifulMind'));
  const doctor = byRole(node, 'doctor');
  await god.locator(`[data-card-target="${doctor}"]`).click();
  await god.locator('[data-card-role="doctor"]').click();
  await expect.poll(() => draw(node)?.choice).toEqual({ target: doctor, role: 'doctor' });
  await expect(banner).toBeVisible();
  await god.locator('[data-action="publish-card"]').click();
  await expect.poll(() => draw(node)?.published).toBe(true);
  expect(gameOf(node).players.find((p) => p.id === gf)?.alive).toBe(true);
  expect(gameOf(node).winHint).toBeUndefined();
  await expect(banner).toHaveCount(0);
  await expect(god.locator('[data-card-panel]')).toContainText(t('god.card.back', { name: nameOf(node, gf) }));
});

test('[R20] the role picker lists every role in the game for any drawer; a mafia role for a mafia drawer is refused with «این نقش رو نمی‌شه حدس زد» @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await godfatherOut(node, { cards: ['beautifulMind'] });
  await god.locator('[data-action="draw-card"]').click();
  await expect.poll(() => draw(node)?.card).toBe('beautifulMind');
  const everyRole = [...new Set(dealList(gameOf(node).settings, gameOf(node).players.length))].sort();
  const picker = god.locator('[data-card-role]');
  await expect(picker).toHaveCount(everyRole.length);
  expect((await picker.evaluateAll((els) => els.map((e) => e.getAttribute('data-card-role')))).sort()).toEqual(everyRole);
  await god.locator(`[data-card-target="${byRole(node, 'doctor')}"]`).click();
  await god.locator('[data-card-role="godfather"]').click();
  await expect(god.locator('[data-refusal="roleNotOffered"]')).toContainText(t('refusal.roleNotOffered'));
  expect(draw(node)?.choice).toBeUndefined();
});

test('[UX1] holding «پایان بازی» ends the game; God\'s console shows the winners and every role @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await godfatherOut(node, { cards: [] });
  await hold(god, '[data-action="end-game"]', 1900);
  const end = god.locator('[data-screen="end"]');
  await expect(end).toContainText(t('god.end.citizens'));
  await expect(end).toContainText(t('god.end.roles'));
  await expect(end).toContainText(t('god.end.close'));
  const rows = end.locator('[data-end-player]');
  await expect(rows).toHaveCount(8);
  for (const p of gameOf(node).players) {
    await expect(end.locator(`[data-end-player="${p.id}"]`)).toContainText(roleName(p.role as never));
  }
  await expect(end.locator('[data-end-player][data-out]')).toHaveCount(1);
});

/**
 * Both cards in the deck. Day 1 puts a Simple citizen out and he draws; night 1 follows (a dizzy player if the card was
 * Dizziness); day 2 runs the accusation, the Mayor's pass, a tie and the paper lottery, and the second card is drawn.
 * `check` runs while a Beautiful Mind choice is entered and not yet published.
 */
async function fullDay(node: NodeGod, check: () => Promise<void>, beforeDeal?: (ids: string[]) => Promise<void>): Promise<void> {
  const roleList = ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective', 'mayor'];
  await toDay(node, 10, roleList, { cards: ['dizziness', 'beautifulMind'] }, 1, beforeDeal);
  const guess = async () => {
    const draft = draw(node);
    if (draft?.card !== 'beautifulMind') return;
    const target = byRole(node, 'godfather');
    await node.send('setCardChoice', { choice: { target, role: 'doctor' } });
    await check();
    await node.send('publishCard');
  };
  const out = livingWithout(node, roleList, 0);
  await vote(node, 'accusation', { [out]: 'need' });
  await vote(node, 'elimination', { [out]: 'need' });
  await node.send('drawCard', { playerId: out });
  await guess();
  await node.send('callNight');
  const dizzy = livingWithout(node, roleList, 1);
  await walk(node, gameOf(node).night?.steps[0]?.kind === 'card' ? { card: dizzy } : {});
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: 1 });
  const [A, B] = [livingWithout(node, roleList, 0), livingWithout(node, roleList, 1)];
  await node.send('startSpeaker', { playerId: order(node)[0] });
  await vote(node, 'accusation', { [A]: 'need', [B]: 'need' });
  await node.send('callMayor', { choice: 'pass' });
  await node.send('openVote', { kind: 'elimination' });
  await node.send('setVoteCounts', { counts: { [A]: 3, [B]: 3 } });
  await node.send('applyVote');
  await node.send('pickLottery', { playerId: B });
  await node.send('drawCard', { playerId: B });
  await guess();
}

const MAYOR_WORDS = () => [t('chip.mayorCall'), t('chip.mayorNoEffect'), t('chip.mayorDizzy'), t('god.mayor.cancel'), t('god.mayor.pass')];

test('[SECRECY:public] through a whole day the public page holds no role name except public roles, and nothing of the Mayor call, the dizzy voter or the card\'s choice before publishing @S13', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(150_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await expect(god.locator('[data-view="game"]')).toBeVisible();
  const screen = await device('/screen', recordText);
  await expect(screen.locator('[data-view]')).toBeVisible();
  let before = '';
  await fullDay(node, async () => {
    before = await seenText(screen);
  });
  await screen.waitForTimeout(500);
  const text = await seenText(screen);
  expect(roleNamesIn(text)).toEqual([]);
  expect(roleNamesIn(before)).toEqual([]);
  for (const w of MAYOR_WORDS()) expect(text).not.toContain(w);
  expect(text).not.toContain('گیج');
});

test('[SECRECY:player] through a whole day no phone holds a role name other than its own and the public ones @S13', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(150_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await expect(god.locator('[data-view="game"]')).toBeVisible();
  let phones: Page[] = [];
  let ids: string[] = [];
  await fullDay(
    node,
    async () => undefined,
    async (all) => {
      ids = all.slice(0, 3);
      phones = await Promise.all(ids.map((id) => phoneOf(device, srv, id, recordText)));
    },
  );
  for (let i = 0; i < phones.length; i++) {
    await phones[i].waitForTimeout(300);
    const own = roles[gameOf(node).players.find((p) => p.id === ids[i])?.role as string];
    const text = (await seenText(phones[i])).split(own.card_fa).join(' ').split(own.name_fa).join(' ');
    expect(ROLE_NAMES.filter((n) => n !== own.name_fa && text.includes(n)), `phone ${i}`).toEqual([]);
  }
});
