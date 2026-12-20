// God's day, part two (S13): the vote sheets, defense, midday sleep and the death lottery.
import { thresholds } from '../../src/engine/index.ts';
import { toFaDigits } from '../../src/client/shared/format.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test } from './fixtures.ts';
import { byRole, gameOf, nameOf } from './s11-helpers.ts';
import { dayOf, expectStage, livingWithout, order, toDay, vote } from './s13-helpers.ts';

test.use({ room: 'game' });

const PLAIN = ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective'];
const WITH_MAYOR = [...PLAIN, 'mayor'];

test('[R21] with 9 living the sheet reads «۵ رأی از ۹ نفر لازمه»; 5 hands send a player to defense, 4 do not; one Apply sends two to defense @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDay(node, 9, PLAIN);
  const [A, B] = order(node);
  await god.locator('[data-action="to-vote"]').click();
  await expect(god.locator('[data-screen="day"][data-stage="accusation"]')).toBeVisible();
  await expect(god.locator('[data-chip="threshold"]')).toHaveText(t('chip.threshold', { needed: 5, voters: 9 }));
  expect(t('chip.threshold', { needed: 5, voters: 9 })).toBe('۵ رأی از ۹ نفر لازمه');
  for (let i = 0; i < 4; i++) await god.locator(`[data-inc="${A}"]`).click();
  await expect(god.locator(`[data-count="${A}"]`)).toHaveText(toFaDigits(4));
  await expect(god.locator('[data-outcome]')).toContainText(t('god.vote.nobody'));
  await expect.poll(() => dayOf(node).vote?.counts[A]).toBe(4);
  await god.locator(`[data-inc="${A}"]`).click();
  await expect(god.locator('[data-outcome]')).toContainText(nameOf(node, A));
  await expect(god.locator('[data-outcome]')).toContainText(t('god.vote.toDefense', { names: nameOf(node, A) }));
  for (let i = 0; i < 5; i++) await god.locator(`[data-inc="${B}"]`).click();
  await expect.poll(() => dayOf(node).vote?.counts[B]).toBe(5);
  await expect(god.locator('[data-outcome]')).toContainText(nameOf(node, B));
  await god.locator('[data-action="apply-vote"]').click();
  await expectStage(node, 'defense');
  expect([...dayOf(node).defense].sort()).toEqual([A, B].sort());
});

test('[R27] with the Mayor in defense the midday screen is dark, names the Mayor and shows the no-effect chip; «کاری نکرد» opens the eyes-closed vote @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDay(node, 9, WITH_MAYOR);
  const mayor = byRole(node, 'mayor');
  const other = livingWithout(node, ['mayor'], 0);
  await vote(node, 'accusation', { [mayor]: 'need', [other]: 'need' });
  await expect(god.locator('[data-screen="day"][data-stage="defense"]')).toBeVisible();
  await expect(god.locator('html')).not.toHaveAttribute('data-night', '');
  await god.locator('[data-action="midday"]').click();
  await expect(god.locator('[data-screen="midday"]')).toBeVisible();
  await expect(god.locator('html')).toHaveAttribute('data-night', '');
  await expect(god.locator('[data-screen="midday"]')).toContainText(t('god.mayor.holder', { name: nameOf(node, mayor) }));
  await expect(god.locator('[data-chip="mayorNoEffect"]')).toHaveText(t('chip.mayorNoEffect'));
  await expect(god.locator('[data-mayor-pick]')).toHaveCount(2);
  await god.locator('[data-mayor-pass]').click();
  await expect.poll(() => dayOf(node).vote?.kind).toBe('elimination');
  expect(dayOf(node).vote?.visibility).toBe('closed');
  expect(dayOf(node).mayor?.choice).toBe('pass');
  await expect(god.locator('[data-screen="day"][data-stage="elimination"]')).toBeVisible();
  await expect(god.locator('html')).not.toHaveAttribute('data-night', '');
  await expect(god.locator('[data-vis="closed"]')).toHaveAttribute('aria-pressed', 'true');
});

test('[R22] with 7 eligible voters, 3 and 3 entered shows «۶ رأی از ۷ وارد شده» and the tie; Apply starts the lottery @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDay(node, 9, PLAIN);
  const [A, B] = order(node);
  await vote(node, 'accusation', { [A]: 'need', [B]: 'need' });
  expect(thresholds(gameOf(node)).eligible).toBe(7);
  await god.locator('[data-action="to-elimination"]').click();
  await expect(god.locator('[data-screen="day"][data-stage="elimination"]')).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await god.locator(`[data-inc="${A}"]`).click();
    await god.locator(`[data-inc="${B}"]`).click();
  }
  await expect.poll(() => dayOf(node).vote?.counts[B]).toBe(3);
  await expect(god.locator('[data-chip="sumMismatch"]')).toHaveText(t('chip.sumMismatch', { entered: 6, expected: 7 }));
  expect(t('chip.sumMismatch', { entered: 6, expected: 7 })).toBe('۶ رأی از ۷ وارد شده');
  await expect(god.locator('[data-chip="tie"]')).toBeVisible();
  await god.locator('[data-action="apply-vote"]').click();
  await expectStage(node, 'lottery');
  expect([...(dayOf(node).lottery?.tied ?? [])].sort()).toEqual([A, B].sort());
});

/** Nine players, three tied in the elimination vote: the lottery stage. */
async function tied(node: Parameters<typeof toDay>[0], k: number): Promise<string[]> {
  await toDay(node, 9, PLAIN);
  const ids = order(node).slice(0, k);
  await vote(node, 'accusation', Object.fromEntries(ids.map((id) => [id, 'need' as const])));
  await vote(node, 'elimination', Object.fromEntries(ids.map((id) => [id, Math.floor(6 / k)])));
  await expectStage(node, 'lottery');
  return ids;
}

test('[R23] app cards: shuffle, tap the called numbers until the red one; exactly one player is out @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await tied(node, 3);
  await expect(god.locator('[data-card]')).toHaveCount(0);
  await god.locator('[data-action="shuffle"]').click();
  await expect.poll(() => dayOf(node).lottery?.redIndex).toBeGreaterThan(0);
  await expect(god.locator('[data-card]')).toHaveCount(3);
  for (let n = 1; n <= 3; n++) {
    if (dayOf(node).stage === 'over') break;
    await expect(god.locator('[data-caller]')).toBeVisible();
    await god.locator(`[data-card="${n}"]`).click();
    await expect.poll(() => dayOf(node).lottery?.picks.length).toBe(n);
  }
  await expect(god.locator('[data-card][data-red]')).toHaveCount(1);
  const out = gameOf(node).players.filter((p) => ids.includes(p.id) && !p.alive);
  expect(out).toHaveLength(1);
  await expectStage(node, 'over');
});

test('[R23] paper cards: God taps the player who drew red @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await tied(node, 2);
  await god.locator('[data-action="paper"]').click();
  await expect(god.locator('[data-card]')).toHaveCount(0);
  await expect(god.locator('[data-screen="day"]')).toContainText(t('god.lottery.paperHint'));
  await god.locator(`[data-paper="${ids[1]}"]`).click();
  await expectStage(node, 'over');
  expect(gameOf(node).players.filter((p) => ids.includes(p.id) && !p.alive).map((p) => p.id)).toEqual([ids[1]]);
  expect(dayOf(node).lottery?.picks[0].card).toBeNull();
});
