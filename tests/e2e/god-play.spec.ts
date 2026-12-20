// The God console from dealing on: secrecy, show one role, the introduction night, undo, close and the claim hint.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, fullHeight, test, type NodeGod } from './fixtures.ts';

test.use({ room: 'game' });

const roles = JSON.parse(readFileSync('content/roles.json', 'utf8')) as Record<string, { name_fa: string; card_fa: string }>;
const ROLE_NAMES = Object.values(roles).map((r) => r.name_fa);

const bodyText = (page: Page) => page.evaluate(() => document.body.innerText);
async function noRoleName(page: Page): Promise<void> {
  const text = await bodyText(page);
  for (const name of ROLE_NAMES) expect(text).not.toContain(name);
}

/** A seated and confirmed lobby of `n` players. */
async function seated(node: NodeGod, n: number, patch: Record<string, unknown> = {}): Promise<string[]> {
  await node.send('createGame', { theme: 'b' });
  const ids = await node.addPlayers(n);
  if (Object.keys(patch).length) await node.send('changeSettings', { patch });
  await node.send('setSeats', { order: ids });
  await node.send('confirmSetup');
  return ids;
}

const roleOfPlayer = (node: NodeGod, id: string) => node.view().game?.players.find((p) => p.id === id)?.role;
const nameOf = (node: NodeGod, id: string) => node.view().game?.players.find((p) => p.id === id)?.name as string;

async function hold(page: Page, selector: string, ms: number): Promise<void> {
  await page.locator(selector).hover();
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}

test('[UX6] the lobby, seats and dealt screens show no role name; the intro night shows the mafia roles @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await seated(node, 12);
  await expect(god.locator('[data-player]')).toHaveCount(12);
  await noRoleName(god);
  await god.locator('[data-tab="seats"]').click();
  await expect(god.locator('[data-seat]')).toHaveCount(12);
  await noRoleName(god);
  await god.locator('[data-action="deal"]').click();
  await expect(god.locator('[data-screen="dealt"]')).toBeVisible();
  await noRoleName(god);
  await god.locator('[data-action="start-intro"]').click();
  const awake = god.locator('.awake');
  await expect(awake).toContainText(t('god.intro.awake'));
  await expect(awake.locator('li')).toHaveCount(4);
  for (const role of ['godfather', 'drLecter', 'simpleMafia']) await expect(awake).toContainText(roles[role].name_fa);
  await god.locator('[data-action="next"]').click();
  await expect(god.locator('[data-start-seat]')).toHaveCount(12);
  await god.locator('[data-start-seat="3"]').click();
  // The day is built (S13): the placeholder that stood here is gone.
  await expect(god.locator('[data-screen="day"]')).toBeVisible();
  await expect(god.locator('[data-screen="unbuilt"]')).toHaveCount(0);
});

test('[UX8] show one role: the card shows the role only while held, and release returns to the console @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await seated(node, 12);
  await node.send('deal');
  await god.locator('.menu-btn').click();
  await god.locator('[data-action="show-role"]').click();
  await noRoleName(god);
  await god.locator(`[data-pick="${ids[2]}"]`).click();
  const card = god.locator('.show-card');
  await expect(god.locator('[data-screen="showrole"]')).toContainText(t('god.show.hold'));
  await noRoleName(god);
  const role = roles[roleOfPlayer(node, ids[2]) as string];
  await card.hover();
  await god.mouse.down();
  await expect(card).toContainText(role.name_fa);
  await expect(card).toContainText(role.card_fa);
  await god.mouse.up();
  await expect(god.locator('[data-screen="showrole"]')).toHaveCount(0);
  await expect(god.locator('[data-screen="dealt"]')).toBeVisible();
  await noRoleName(god);
});

/** Manual dealing on the introduction night with three mafia tapped; the other steps are walked to the end. */
async function manualIntro(god: Page, node: NodeGod): Promise<string[]> {
  const ids = await seated(node, 12, { dealing: 'manual' });
  await node.send('deal');
  await god.locator('[data-action="start-intro"]').click();
  return ids;
}
const tile = (god: Page, id: string) => god.locator(`[data-tile="${id}"]`);

test('[UX2] manual registration with 3 of 4 mafia shows «مافیا: ۳ از ۴» and day 1 is disabled; the fourth enables it @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await manualIntro(god, node);
  for (const i of [0, 1, 2]) {
    await tile(god, ids[i]).click();
    await expect(tile(god, ids[i])).toHaveAttribute('aria-pressed', 'true');
  }
  const chip = god.locator('[data-chip="registration"][data-key="mafiaCount"]');
  await expect(chip).toHaveText(t('registration.mafiaCount', { have: 3, want: 4 }));
  const who: Record<string, number> = { godfather: 0, drLecter: 1, psychiatrist: 3, doctor: 4, detective: 5, professional: 6, dieHard: 7, mayor: 8 };
  const steps = node.view().game?.night?.steps ?? [];
  for (const step of steps.slice(1)) {
    const role = step.kind === 'introRole' ? step.roleId : '';
    await god.locator('[data-action="next"]').click();
    await expect(god.locator(`[data-intro-step="${role}"]`)).toBeVisible();
    await tile(god, ids[who[role]]).click();
    await expect(tile(god, ids[who[role]])).toHaveAttribute('aria-pressed', 'true');
  }
  await god.locator('[data-action="next"]').click();
  await expect(chip).toHaveText(t('registration.mafiaCount', { have: 3, want: 4 }));
  await expect(god.locator('[data-start-seat="1"]')).toBeDisabled();
  await expect(god.locator('.why')).toHaveText(t('refusal.registrationMismatch'));
  await tile(god, ids[9]).click();
  await expect(chip).toHaveCount(0);
  await expect(god.locator('[data-start-seat="1"]')).toBeEnabled();
});

test('[UX2] tapping two players on the Doctor step shows the Doctor tapped twice; tapping one again clears it @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await manualIntro(god, node);
  const steps = node.view().game?.night?.steps ?? [];
  const doctor = steps.findIndex((s) => s.kind === 'introRole' && s.roleId === 'doctor');
  for (let i = 0; i < doctor; i++) {
    await expect.poll(() => node.view().game?.night?.cursor).toBe(i);
    await god.locator('[data-action="next"]').click();
  }
  await expect(god.locator('[data-intro-step="doctor"]')).toBeVisible();
  await tile(god, ids[3]).click();
  await expect(tile(god, ids[3])).toHaveAttribute('aria-pressed', 'true');
  await tile(god, ids[4]).click();
  const twice = god.locator('[data-chip="registration"][data-key="roleTapped"]');
  await expect(twice).toHaveText(t('registration.roleTapped', { role: roles.doctor.name_fa, count: 2 }));
  await tile(god, ids[3]).click();
  await expect(twice).toHaveCount(0);
  await expect(tile(god, ids[3])).toHaveAttribute('aria-pressed', 'false');
  await expect(tile(god, ids[4])).toHaveAttribute('aria-pressed', 'true');
});

test('[UX6] with paper cards the ribbon shows no side counts until every role is registered @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await manualIntro(god, node);
  await expect(god.locator('.ribbon__phase')).toHaveText(t('god.phase.intro'));
  const sides = god.locator('[data-sides]');
  await expect(sides).toHaveCount(0);
  const specials = ['godfather', 'drLecter', 'simpleMafia', 'simpleMafia', 'doctor', 'detective', 'professional', 'dieHard', 'mayor', 'psychiatrist'];
  for (const [i, roleId] of specials.entries()) {
    if (i === specials.length - 1) await expect(sides).toHaveCount(0);
    await node.send('registerRole', { playerId: ids[i], roleId });
  }
  for (const part of t('god.ribbon.sides', { mafia: 4, citizens: 8 }).split(' · ')) await expect(sides).toContainText(part);
});

test('[UX2] at the end of a manual intro night the unregistered roles are one chip that expands, and the start seats are on screen @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  await fullHeight(god);
  const node = await nodeGod(god);
  const ids = await manualIntro(god, node);
  await expect(god.locator('[data-screen="intro"]')).toBeVisible();
  for (const i of [0, 1, 2]) await node.send('registerRole', { playerId: ids[i], roleId: 'simpleMafia' });
  const steps = node.view().game?.night?.steps.length ?? 0;
  for (let i = 0; i < steps; i++) await node.send('advanceStep');
  const chips = god.locator('[data-chip="registration"]');
  await expect(chips).toHaveCount(2);
  const summary = god.locator('[data-summary]');
  for (const role of ['godfather', 'drLecter', 'doctor', 'detective', 'professional', 'dieHard', 'mayor', 'psychiatrist']) {
    await expect(summary).toContainText(roles[role].name_fa);
  }
  await expect(god.locator(`[data-tile="${ids[11]}"]`)).toBeInViewport({ ratio: 1 });
  await expect(god.locator('[data-start-seat="12"]')).toBeInViewport({ ratio: 1 });
  await summary.click();
  await expect(chips).toHaveCount(9);
  await god.getByRole('button', { name: t('registration.roleMissing', { role: roles.doctor.name_fa }), exact: true }).click();
  await expect(god.locator('[data-intro-step="doctor"]')).toBeVisible();
  await expect(chips).toHaveCount(2);
});

test('[UX5] an action shows the undo toast and undo takes back the last seat; a phone joining hides the toast @S9', async ({ godConsole, nodeGod, phone }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await node.send('createGame', { theme: 'b' });
  await node.addPlayers(3);
  await god.locator('[data-tab="seats"]').click();
  const toast = god.locator('.undo-toast');
  await expect(toast).toHaveCount(0);
  await god.locator('[data-unseated]').first().click();
  await expect(toast).toContainText(t('god.done'));
  await toast.locator('.undo-btn').click();
  await expect(god.locator('[data-seat]')).toHaveCount(0);
  await god.locator('[data-unseated]').first().click();
  await expect(toast).toBeVisible();
  await phone('مهمان');
  await expect(toast).toHaveCount(0, { timeout: 2000 });
  await expect(god.locator('[data-seat]')).toHaveCount(1);
});

test('[UX5] undoing a deal needs the hold; a short press does nothing @S9', async ({ godConsole, nodeGod, phone }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await seated(node, 12);
  // One phone is in, so it really receives a role.
  await phone({ profileId: node.view().game?.players[0].profileId as string });
  await god.locator('[data-action="deal"]').click();
  const toast = god.locator('.undo-toast');
  await expect(toast).toContainText(t('god.dealUndo'));
  await hold(god, '.undo-toast .undo-btn', 300);
  await god.waitForTimeout(300);
  expect(node.view().game?.phase).toBe('dealt');
  await hold(god, '.undo-toast .undo-btn', 1800);
  await expect(god.locator('[data-screen="lobby"]')).toBeVisible();
});

for (const [dealing, withPhone] of [['manual', true], ['auto', false]] as const) {
  test(`[UX5] undoing the deal (${dealing}, ${withPhone ? 'one phone' : 'no phone'}) needs the hold and does not say phones showed roles @S9`, async ({ godConsole, nodeGod, phone }) => {
    const god = await godConsole();
    const node = await nodeGod(god);
    await seated(node, 12, { dealing });
    if (withPhone) await phone({ profileId: node.view().game?.players[0].profileId as string });
    await god.locator('[data-action="deal"]').click();
    const toast = god.locator('.undo-toast');
    await expect(toast).toContainText(t('god.done'));
    await expect(toast).not.toContainText(t('god.dealUndo'));
    await hold(god, '.undo-toast .undo-btn', 300);
    await god.waitForTimeout(300);
    expect(node.view().game?.phase).toBe('dealt');
    await hold(god, '.undo-toast .undo-btn', 1800);
    await expect(god.locator('[data-screen="lobby"]')).toBeVisible();
  });
}

test('[UX5] close game: an early release does nothing; a 1.5 s hold shows the create screen and the closed toast @S9', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await seated(node, 8, { roleList: ['godfather', 'doctor'] });
  await god.locator('.menu-btn').click();
  await hold(god, '[data-action="close-game"]', 500);
  await god.waitForTimeout(1500);
  expect(node.view().game).not.toBeNull();
  await hold(god, '[data-action="close-game"]', 1800);
  await expect(god.locator('[data-screen="create"]')).toBeVisible();
  await expect(god.locator('.notice')).toHaveText(t('god.gameClosed'));
});

test('[SECRECY:player] after close, a phone page shows no role name and holds no token for the game @S9', async ({ device, godConsole, nodeGod, srv }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await seated(node, 12);
  await node.send('deal');
  const token = srv.server.issuePlayerToken(ids[0]);
  const player = await device('/', async (page) => {
    await page.addInitScript((x) => localStorage.setItem('mafia.token.player', x), token);
  });
  await expect(player.locator('[data-view="game"]')).toBeVisible();
  await noRoleName(player);
  await node.send('closeGame');
  await expect.poll(() => player.evaluate(() => localStorage.getItem('mafia.token.player'))).toBeNull();
  await expect(god.locator('[data-screen="create"]')).toBeVisible();
  await noRoleName(player);
  const html = await player.evaluate(() => document.body.innerHTML);
  for (const name of ROLE_NAMES) expect(html).not.toContain(name);
});

test('[SECRECY:public] through lobby, deal, intro night and close, the public page text holds no role name @S9', async ({ device, godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  const screen = await device('/screen', async (page) => {
    // Every text the page ever shows, not only what is there when the test looks.
    await page.addInitScript(() => {
      const seen: string[] = [];
      (window as unknown as { seen: string[] }).seen = seen;
      new MutationObserver(() => seen.push(document.body?.textContent ?? '')).observe(document, { subtree: true, childList: true, characterData: true });
    });
  });
  await expect(screen.locator('[data-view="game"]')).toBeVisible();
  await seated(node, 12);
  await noRoleName(screen);
  await node.send('deal');
  await node.send('startNight');
  await expect(god.locator('[data-screen="intro"]')).toBeVisible();
  await noRoleName(screen);
  await node.send('advanceStep');
  await node.send('startDay', { startSeat: 1 });
  await node.send('closeGame');
  await expect(god.locator('[data-screen="create"]')).toBeVisible();
  await noRoleName(screen);
  const seen = await screen.evaluate(() => (window as unknown as { seen: string[] }).seen.join('\n'));
  for (const name of ROLE_NAMES) expect(seen).not.toContain(name);
});

test('[UX8] after dealing, a phone claiming an unclaimed player shows God the claim hint with his name; nothing waits on it @S9', async ({ godConsole, nodeGod, phone }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await seated(node, 12);
  await node.send('deal');
  await expect(god.locator('[data-screen="dealt"]')).toBeVisible();
  const hint = god.locator('[data-claim-hint]');
  await expect(hint).toHaveCount(0);
  const profileId = node.view().game?.players.find((p) => p.id === ids[4])?.profileId as string;
  await phone({ profileId });
  await expect(hint).toHaveCount(1);
  await expect(hint).toContainText(t('god.claimed', { name: nameOf(node, ids[4]) }));
  await god.locator('[data-action="start-intro"]').click();
  await expect(god.locator('[data-screen="intro"]')).toBeVisible();
  await expect(hint).toHaveCount(1);
  await hint.locator('.claim-ok').click();
  await expect(hint).toHaveCount(0);
});
