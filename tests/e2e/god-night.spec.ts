// God's night (S11): the script one step per screen, the resolution and its overrides, fast mode and the overview.
import { decide, ENGINE_KEYS, resolveNight, type Command } from '../../src/engine/index.ts';
import fa from '../../src/client/fa.json' with { type: 'json' };
import { t } from '../../src/client/shared/i18n.ts';
import { cmd, env } from '../fixtures/engine.ts';
import { ALL, cast, night, who } from '../fixtures/night.ts';
import { expect, test } from './fixtures.ts';
import { ROLE_NAMES, roles, seated } from './s10-helpers.ts';
import { byRole, firstNight, gameOf, nameOf, next, onStep, playStep, stepBox, walk, whiteElements, TWELVE } from './s11-helpers.ts';

test.use({ room: 'game' });

/** The keys S13 (the day) builds. */
const DAY_KEYS = {
  disabled: ['speakerGranted', 'challengeTaken', 'silencedToday', 'isSpeaker'],
  chip: ['threshold', 'toDefense', 'eliminated', 'stays', 'tie', 'sumMismatch', 'notEligible', 'silencedSkip', 'silentDefense', 'challengeAfterSpoke', 'noDefense', 'mayorCall', 'mayorNoEffect', 'mayorDizzy'],
};

test('[UX14] every night key the engine returns (disabled, fake, chip, line, outcome; day keys left to S13) has Persian text in fa.json @S11', () => {
  const table = fa as unknown as Record<string, Record<string, string>>;
  const missing: string[] = [];
  for (const group of ['disabled', 'fake', 'chip', 'line', 'outcome'] as const) {
    const day: string[] = (DAY_KEYS as Record<string, string[]>)[group] ?? [];
    for (const key of ENGINE_KEYS[group]) if (!day.includes(key) && !/[؀-ۿ]/.test(table[group]?.[key] ?? '')) missing.push(`${group}.${key}`);
  }
  expect(missing).toEqual([]);
});

test('[F2] the God override options match what the engine accepts for each line kind @S11', async () => {
  const { OTHER_OUTCOME } = await import('../../src/client/god/night/overrides.ts');
  const g0 = cast(ALL);
  // Every overridable kind on one night, plus the Detective's answer (not overridable).
  const g = night(g0, {
    mafia: who(g0, 'dieHard'),
    psychiatrist: who(g0, 'simpleCitizen', 0),
    seller: who(g0, 'simpleCitizen', 1),
    detective: who(g0, 'simpleCitizen', 2),
    dieHard: 'use',
  });
  const lines = resolveNight(g.state).lines;
  const kinds = [...new Set(lines.map((l) => l.key.slice(0, l.key.indexOf(':'))))].sort();
  expect(kinds).toEqual(['answer', 'death', 'inquiry', 'purchase', 'shield', 'silence']);
  expect(Object.keys(OTHER_OUTCOME).sort()).toEqual(['death', 'inquiry', 'purchase', 'shield', 'silence']);
  const accepts = (line: string, key: string) =>
    decide(g.state, cmd('overrideOutcome', { line, outcome: { key } }) as Command, env()).ok;
  for (const line of lines) {
    const kind = line.key.slice(0, line.key.indexOf(':'));
    const pair = (OTHER_OUTCOME as Record<string, readonly string[]>)[kind];
    if (!pair) {
      expect(accepts(line.key, 'saysMafia')).toBe(false);
      continue;
    }
    expect(pair).toContain(line.outcome.key);
    for (const key of pair) expect(accepts(line.key, key)).toBe(true);
  }
});

test('[F2] two scripted 12-player nights: Die-hard shield, Joker mark and flipped answer, Seller purchase, then a Doctor save and the fake wakes they cause @S11', async ({ godConsole, nodeGod }) => {
  test.setTimeout(120_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node);
  const dieHard = byRole(node, 'dieHard');
  const C = byRole(node, 'simpleCitizen', 0);
  const P = byRole(node, 'simpleCitizen', 1);
  const professional = byRole(node, 'professional');

  await onStep(god, 'mafia');
  await expect(stepBox(god)).toContainText(nameOf(node, byRole(node, 'godfather')));
  await god.locator(`[data-tile="${dieHard}"]`).click();
  await expect(god.locator('[data-hint]')).toContainText(t('chip.dieHardShieldWhole'));
  await next(god);
  await playStep(god, 'drLecter');
  await playStep(god, 'joker', C);
  await playStep(god, 'psychiatrist', P);
  await playStep(god, 'seller', professional);
  await playStep(god, 'doctor');
  await onStep(god, 'detective');
  await god.locator(`[data-tile="${C}"]`).click();
  const answer = god.locator('[data-answer]');
  await expect(answer).toHaveText(t('chip.answerMafia'));
  expect(await answer.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(24);
  await next(god);
  await playStep(god, 'professional');
  await playStep(god, 'dieHard', 'use');

  const resolution = god.locator('[data-screen="resolution"]');
  await expect(resolution).toContainText(t('line.dieHardShield'));
  await expect(resolution.locator(`[data-line="death:${dieHard}"]`)).toHaveAttribute('data-outcome', 'lives');
  await expect(resolution.locator(`[data-line="shield:${dieHard}"]`)).toHaveAttribute('data-outcome', 'shieldBreaks');
  await god.locator('[data-action="confirm-night"]').click();

  for (const item of ['end', 'dead', 'silenced', 'bought', 'inquiry']) {
    await expect(god.locator(`[data-row="${item}"][data-state="now"]`)).toBeVisible();
    await god.locator('[data-action="publish"]').click();
  }
  await god.locator('[data-start-seat="1"]').click();
  await expect(god.locator('[data-screen="morning"]')).toHaveCount(0);
  await expect.poll(() => gameOf(node).phase).toBe('day');
  await node.send('callNight');

  const S = byRole(node, 'simpleCitizen', 1);
  await playStep(god, 'mafia', S);
  await playStep(god, 'drLecter');
  await onStep(god, 'joker');
  const greyed = god.locator(`[data-tile="${byRole(node, 'simpleCitizen', 0)}"]`);
  await expect(greyed).toBeDisabled();
  await expect(greyed).toContainText(t('disabled.citizenMarkUsed'));
  await next(god);
  await playStep(god, 'psychiatrist');
  await onStep(god, 'seller');
  await expect(god.locator('[data-fake]')).toHaveText(t('fake.noUses'));
  await next(god);
  await playStep(god, 'doctor', S);
  await playStep(god, 'detective');
  await onStep(god, 'professional');
  await expect(god.locator('[data-fake]')).toHaveText(t('fake.abilitySold'));
  await next(god);
  await playStep(god, 'dieHard');
  await expect(resolution).toContainText(t('line.doctorSaved'));
  await expect(resolution.locator(`[data-line="death:${S}"]`)).toContainText(t('outcome.lives'));
});

test('[UX6] a fake-wake step shows the pause bar for the duration stored in NightStarted, and Next is not blocked @S11', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node);
  await walk(node, { mafia: byRole(node, 'doctor') });
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: 1 });
  await node.send('callNight');
  await walk(node, {}, 'doctor');
  await onStep(god, 'doctor');
  await expect(god.locator('[data-fake]')).toHaveText(t('fake.dead'));
  const night = gameOf(node).night;
  const ms = night?.fakeWakePausesMs[night.cursor] as number;
  const bar = god.locator('[data-pause-ms]');
  await expect(bar).toHaveAttribute('data-pause-ms', String(ms));
  expect(await bar.locator('i').evaluate((e) => getComputedStyle(e).animationDuration)).toBe(`${ms / 1000}s`);
  await expect(god.locator('body')).toContainText(t('god.night.pause'));
  await expect(god.locator('[data-action="next"]')).toBeEnabled();
  await next(god);
  await onStep(god, 'detective');
  await expect(god.locator('[data-pause-ms]')).toHaveCount(0);
});

test('[UX6] God\'s night screens show no white text or background @S11', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node);
  await onStep(god, 'mafia');
  await god.locator(`[data-tile="${byRole(node, 'dieHard')}"]`).click();
  await expect(god.locator('.undo-toast')).toBeVisible();
  expect(await whiteElements(god)).toEqual([]);
  await god.locator('[data-action="overview"]').click();
  await expect(god.locator('[data-sheet="overview"]')).toBeVisible();
  expect(await whiteElements(god)).toEqual([]);
  await god.locator('.sheet__cancel').click();
  await walk(node, { mafia: byRole(node, 'doctor') });
  await expect(god.locator('[data-screen="resolution"]')).toBeVisible();
  expect(await whiteElements(god)).toEqual([]);
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: 1 });
  await node.send('callNight');
  await walk(node, {}, 'doctor');
  await expect(god.locator('[data-fake]')).toBeVisible();
  expect(await whiteElements(god)).toEqual([]);
});

test('[UX6] the night overview shows every role and state; the morning panel shows no role name and no overview @S11', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node);
  const dieHard = byRole(node, 'dieHard');
  const psychiatrist = byRole(node, 'psychiatrist');
  await walk(node, { mafia: dieHard, psychiatrist: byRole(node, 'joker') });
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: 1 });
  await node.send('callNight');
  await god.locator('[data-action="overview"]').click();
  const sheet = god.locator('[data-sheet="overview"]');
  await expect(sheet).toContainText(t('god.overview.title'));
  await expect(sheet.locator('[data-overview]')).toHaveCount(12);
  for (const p of gameOf(node).players) {
    const row = sheet.locator(`[data-overview="${p.id}"]`);
    await expect(row).toContainText(p.name);
    await expect(row).toContainText(roles[p.role as string].name_fa);
  }
  await expect(sheet.locator(`[data-overview="${dieHard}"]`)).toContainText(t('god.overview.shieldBroken'));
  await expect(sheet.locator(`[data-overview="${psychiatrist}"]`)).toContainText(t('god.overview.usesLeft', { n: 1 }));
  await god.locator('.sheet__cancel').click();
  await walk(node);
  await node.send('confirmNight');
  const panel = god.locator('[data-screen="morning"]');
  await expect(panel).toBeVisible();
  await expect(god.locator('[data-action="overview"]')).toHaveCount(0);
  const text = await god.evaluate(() => document.body.innerText);
  for (const name of ROLE_NAMES) expect(text).not.toContain(name);
});

test('[F2] fast mode advances 1.2 s after a tap on a real step; undo in the toast keeps the step; fake wakes and the Detective\'s step wait for Next @S11', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node, TWELVE, 12, { fastMode: true });
  await onStep(god, 'mafia');
  // UX16: the shot waits for the button.
  await god.locator(`[data-tile="${byRole(node, 'doctor')}"]`).click();
  await god.waitForTimeout(2000);
  await onStep(god, 'mafia');
  await next(god);
  await onStep(god, 'drLecter');
  await god.locator('[data-tile="none"]').click();
  await god.locator('.undo-toast .undo-btn').click();
  await god.waitForTimeout(2000);
  await onStep(god, 'drLecter');
  expect(gameOf(node).night?.cursor).toBe(1);
  const started = Date.now();
  await god.locator('[data-tile="none"]').click();
  await onStep(god, 'joker');
  expect(Date.now() - started).toBeGreaterThanOrEqual(1100);
  await walk(node, {}, 'detective');
  await onStep(god, 'detective');
  await god.locator(`[data-tile="${byRole(node, 'joker')}"]`).click();
  await god.waitForTimeout(2000);
  await onStep(god, 'detective');
  await walk(node);
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: 1 });
  await node.send('callNight');
  await walk(node, {}, 'doctor');
  await onStep(god, 'doctor');
  await expect(god.locator('[data-fake]')).toBeVisible();
  await god.locator(`[data-tile="${byRole(node, 'joker')}"]`).click();
  await god.waitForTimeout(2000);
  await onStep(god, 'doctor');
});

/** A day-1 vote puts a player out and he draws this card; then God calls the night. */
async function drawAndCall(node: Parameters<typeof seated>[0], card: string): Promise<string> {
  const ids = await seated(node, 10, { roleList: ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective'], cards: [card] });
  await node.send('deal');
  await node.send('startNight');
  await walk(node);
  await node.send('startDay', { startSeat: 1 });
  const drawer = byRole(node, 'simpleCitizen', 0);
  for (const kind of ['accusation', 'elimination']) {
    await node.send('openVote', { kind });
    await node.send('setVoteCounts', { counts: { [drawer]: ids.length - 2 } });
    await node.send('applyVote');
  }
  await node.send('drawCard', { playerId: drawer });
  await node.send('callNight');
  return drawer;
}

test('[F2] a Final Shot night starts with the drawer\'s step offering every living player; the mafia step says there is no shot @S11', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  const drawer = await drawAndCall(node, 'finalShot');
  await onStep(god, 'card');
  await expect(stepBox(god)).toContainText(nameOf(node, drawer));
  const living = gameOf(node).players.filter((p) => p.alive);
  await expect(god.locator('button[data-tile]:not([data-tile="none"])')).toHaveCount(living.length);
  await expect(god.locator('[data-tile="none"]')).toContainText(t('god.night.noShot'));
  await next(god);
  await onStep(god, 'mafia');
  await expect(stepBox(god)).toContainText(t('chip.noMafiaShot'));
  await expect(god.locator('button[data-tile]:not([data-tile="none"])')).toHaveCount(0);
});

test('[F2] with paper cards and a full first night, night 1 starts with the registration steps @S11', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await seated(node, 10, { dealing: 'manual', firstNight: 'full', roleList: ['godfather', 'drLecter', 'simpleMafia', 'doctor'] });
  await node.send('deal');
  await node.send('startNight');
  await onStep(god, 'introMafia');
  await expect(god.locator('[data-intro-step="mafia"]')).toBeVisible();
  await god.locator(`[data-tile="${ids[2]}"]`).click();
  await expect.poll(() => gameOf(node).players[2].role).toBe('simpleMafia');
  await next(god);
  await onStep(god, 'introRole');
  await expect(god.locator('[data-intro-step="godfather"]')).toBeVisible();
  await expect(god.locator('body')).toContainText(t('god.ribbon.step', { i: 2, n: gameOf(node).night?.steps.length as number }));
});

test('[F2] an Insomnia night takes God straight to the start seats; no step is shown @S11', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await drawAndCall(node, 'insomnia');
  await expect(god.locator('[data-screen="morning"] [data-start-seat]')).toHaveCount(10);
  await expect(god.locator('[data-screen="night-step"]')).toHaveCount(0);
  await expect(god.locator('[data-action="publish"]')).toHaveCount(0);
});
