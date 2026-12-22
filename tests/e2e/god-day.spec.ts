// God's day, part one (S13): the strings, speaking and challenges, the timer, what the day screens never show,
// holds to undo, the log and fast mode.
import { ENGINE_KEYS, speakingOrder, thresholds } from '../../src/engine/index.ts';
import fa from '../../src/client/fa.json' with { type: 'json' };
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test } from './fixtures.ts';
import { byRole, firstNight, gameOf, hold, nameOf, onStep, TWELVE, walk } from './s11-helpers.ts';
import { clockMs, dayOf, dizzyDayTwo, expectStage, livingWithout, order, roleNamesIn, textOf, toDay } from './s13-helpers.ts';

test.use({ room: 'game' });

const table = fa as unknown as Record<string, Record<string, string>>;

test('[UX14] every key the engine exports (refusal, warning, registration, disabled, fake, chip, line, outcome) has Persian text in fa.json @S13', () => {
  const missing: string[] = [];
  for (const group of ['refusal', 'warning', 'registration', 'disabled', 'fake', 'chip', 'line', 'outcome'] as const) {
    for (const key of ENGINE_KEYS[group]) if (!/[؀-ۿ]/.test(table[group]?.[key] ?? '')) missing.push(`${group}.${key}`);
  }
  expect(missing).toEqual([]);
});

/** Night 1 of twelve with the Psychiatrist silencing a Simple citizen; day 1 starts at his seat. */
async function silencedDay(node: Parameters<typeof firstNight>[0], patch: Record<string, unknown> = {}) {
  await firstNight(node, TWELVE, 12, patch);
  const S = byRole(node, 'simpleCitizen', 0);
  await walk(node, { psychiatrist: S });
  await node.send('confirmNight');
  await node.send('startDay', { startSeat: gameOf(node).players.find((p) => p.id === S)?.seat });
  return S;
}

test('[R26] the round runs clockwise from the start seat, skips the silenced player with his chip, and Next names the following speaker @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  const S = await silencedDay(node);
  const tiles = order(node);
  expect(tiles[0]).toBe(S);
  const rows = god.locator('[data-day-tile]');
  await expect(rows).toHaveCount(12);
  expect(await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-day-tile')))).toEqual(tiles);
  await expect(god.locator(`[data-day-tile="${S}"] [data-chip="silencedSkip"]`)).toContainText(t('chip.silencedSkip'));
  const speakers = speakingOrder(gameOf(node));
  expect(speakers).not.toContain(S);
  const primary = god.locator('[data-action="next-speaker"]');
  await expect(primary).toContainText(t('god.day.start', { name: nameOf(node, speakers[0]) }));
  await primary.click();
  await expect.poll(() => dayOf(node).speaker).toBe(speakers[0]);
  await expect(primary).toContainText(t('god.day.next', { name: nameOf(node, speakers[1]) }));
  await expect(god.locator('[data-after]')).toContainText(t('god.day.after', { name: nameOf(node, speakers[2]) }));
  await primary.click();
  await expect.poll(() => dayOf(node).speaker).toBe(speakers[1]);
  expect(dayOf(node).spoke).toEqual([speakers[0], speakers[1]]);
  await expect(god.locator(`[data-day-tile="${speakers[0]}"] [data-icon="spoke"]`)).toBeVisible();
});

test('[R26] a challenge pauses the long turn and it resumes with the same remaining time on screen; the icons then give the challenge-taken, is-speaker and silenced reasons and send nothing, and C\'s icon is enabled @S22', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  const S = await silencedDay(node, { timersSec: { long: 60, challenge: 4, defense: 60 } });
  const [A, B, C] = speakingOrder(gameOf(node));
  await god.locator('[data-action="next-speaker"]').click();
  await expect.poll(() => dayOf(node).speaker).toBe(A);
  await expect(god.locator('[data-clock][data-kind="long"]')).toBeVisible();
  await god.locator(`[data-challenge="${B}"]`).click();
  await expect.poll(() => gameOf(node).timer?.kind).toBe('challenge');
  await expect(god.locator('[data-clock][data-kind="challenge"]')).toBeVisible();
  await expect(god.locator('[data-waiting]')).toContainText(t('god.day.waiting', { name: nameOf(node, A) }));
  const waiting = await clockMs(god, '[data-waiting]');
  expect(waiting).toBeGreaterThan(40_000);
  const seq = gameOf(node).seq;
  await expect(god.locator(`[data-challenge="${C}"]`)).not.toHaveAttribute('aria-disabled');
  const reasons: [string, string][] = [
    [B, 'challengeTaken'],
    [A, 'isSpeaker'],
    [S, 'silencedToday'],
  ];
  for (const [id, key] of reasons) {
    const icon = god.locator(`[data-challenge="${id}"]`);
    await expect(icon).toHaveAttribute('aria-disabled', 'true');
    await expect(icon).toHaveAttribute('data-reason', key);
    // A greyed icon stays tappable: Playwright treats aria-disabled as disabled, so the tap is forced.
    await icon.click({ force: true });
    await expect(god.locator('[data-hint-panel]')).toContainText(t(`disabled.${key}`));
  }
  expect(gameOf(node).seq).toBe(seq);
  await expect(god.locator('[data-clock][data-kind="long"]')).toBeVisible({ timeout: 9000 });
  const after = await clockMs(god);
  expect(after).toBeLessThanOrEqual(waiting);
  expect(after).toBeGreaterThan(waiting - 3000);
});

test('[R26] pause and «۱۵ ثانیه بیشتر» change the timer on God\'s screen @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDay(node, 8, ['godfather', 'drLecter', 'doctor', 'detective']);
  await god.locator('[data-action="next-speaker"]').click();
  const clock = god.locator('[data-clock]');
  await expect(clock).toBeVisible();
  expect(await clockMs(god)).toBeGreaterThan(50_000);
  await god.locator('[data-action="pause"]').click();
  await expect(clock).toHaveAttribute('data-paused', '');
  const held = await clockMs(god);
  await god.waitForTimeout(700);
  expect(await clockMs(god)).toBe(held);
  await god.locator('[data-action="resume"]').click();
  await expect(clock).not.toHaveAttribute('data-paused', '');
  await god.waitForTimeout(700);
  expect(await clockMs(god)).toBeLessThan(held);
  const before = await clockMs(god);
  await god.locator('[data-action="extend"]').click();
  await expect.poll(() => clockMs(god)).toBeGreaterThan(before + 13_000);
});

test('[UX6] no role name or secret-state word is in the DOM of the speaking, vote, defense, lottery and day-end screens; the dizzy voter has only a dot; holding the eye shows the roles and «امروز گیجه», and letting go removes them @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(150_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  const { dizzy, mayor } = await dizzyDayTwo(node);
  const secret = [
    ...Object.values(table.god.overview ?? {}),
    ...['selfSaveUsed', 'citizenMarkUsed', 'mafiaMarkUsed'].map((k) => table.disabled[k]),
    ...Object.values(table.fake),
    table.chip.mayorNoEffect,
    table.chip.mayorDizzy,
  ].filter((x) => typeof x === 'string' && !x.includes('{'));
  const quiet = async (stage: string) => {
    await expect(god.locator(`[data-screen="day"][data-stage="${stage}"]`)).toBeVisible();
    const text = await textOf(god);
    expect(roleNamesIn(text), `${stage} role names`).toEqual([]);
    expect(secret.filter((s) => text.includes(s)), `${stage} secret words`).toEqual([]);
    expect(text, `${stage} dizzy`).not.toContain('گیج');
  };
  await quiet('speaking');
  await god.locator('[data-action="to-vote"]').click();
  await quiet('accusation');
  const dot = god.locator(`[data-voter="${dizzy}"]`);
  await expect(dot).toHaveAttribute('data-dizzy', '');
  expect(((await dot.textContent()) ?? '').trim()).toBe('');
  const [A, B] = [livingWithout(node, ['mayor'], 3), livingWithout(node, ['mayor'], 4)];
  const need = thresholds(gameOf(node)).accusation;
  await node.send('setVoteCounts', { counts: { [A]: need, [B]: need } });
  await node.send('applyVote');
  await quiet('defense');
  await node.send('callMayor', { choice: 'pass' });
  await node.send('openVote', { kind: 'elimination' });
  await quiet('elimination');
  await node.send('setVoteCounts', { counts: { [A]: 3, [B]: 3 } });
  await node.send('applyVote');
  await quiet('lottery');
  await node.send('pickLottery', { playerId: B });
  await quiet('over');
  // The eye: held, it shows the roles and the dizzy chip; let go and they are gone.
  const eye = god.locator('[data-action="eye"]');
  await eye.hover();
  await god.mouse.down();
  const sheet = god.locator('[data-sheet="overview"]');
  await expect(sheet).toContainText(t('god.overview.dizzyToday'));
  expect(roleNamesIn(await sheet.textContent() ?? '').length).toBeGreaterThan(3);
  await expect(sheet.locator(`[data-overview="${mayor}"]`)).toBeVisible();
  await god.mouse.up();
  await expect(sheet).toHaveCount(0);
  expect(roleNamesIn(await textOf(god))).toEqual([]);
});

test('[UX5] undoing an applied vote or a called night needs the 1.5 s hold and a short press does nothing; a speaker start undoes with one tap @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(120_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  const ids = await toDay(node, 8, ['godfather', 'drLecter', 'doctor', 'detective'], { cards: [] });
  // A speaker start: one tap takes it back.
  await god.locator('[data-action="next-speaker"]').click();
  await expect.poll(() => dayOf(node).speaker).toBe(order(node)[0]);
  await expect(god.locator('.undo-toast')).not.toHaveClass(/undo-toast--hold/);
  await god.locator('.undo-toast .undo-btn').click();
  await expect.poll(() => dayOf(node).speaker).toBeUndefined();
  // An applied vote: the hold.
  await god.locator('[data-action="to-vote"]').click();
  await expectStage(node, 'accusation');
  await god.locator('[data-action="apply-vote"]').click();
  await expectStage(node, 'over');
  await expect(god.locator('.undo-toast')).toHaveClass(/undo-toast--hold/);
  await hold(god, '.undo-toast .undo-btn', 300);
  await god.waitForTimeout(400);
  expect(dayOf(node).vote?.applied).toBe(true);
  await hold(god, '.undo-toast .undo-btn', 1900);
  await expectStage(node, 'accusation');
  expect(dayOf(node).vote?.applied).toBe(false);
  // A called night: the hold too.
  await god.locator('[data-action="apply-vote"]').click();
  await expectStage(node, 'over');
  await god.locator('[data-action="night"]').click();
  await expect.poll(() => gameOf(node).phase).toBe('night');
  await expect(god.locator('.undo-toast')).toHaveClass(/undo-toast--hold/);
  await hold(god, '.undo-toast .undo-btn', 300);
  await god.waitForTimeout(400);
  expect(gameOf(node).phase).toBe('night');
  await hold(god, '.undo-toast .undo-btn', 1900);
  await expect.poll(() => gameOf(node).phase).toBe('day');
  expect(ids.length).toBe(8);
});

test('[UX5] night-choice rows in the event log carry no step number @S13', async ({ godConsole, nodeGod }) => {
  const god = await godConsole();
  const node = await nodeGod(god);
  await firstNight(node);
  await walk(node, { mafia: byRole(node, 'simpleCitizen', 0) }, 'drLecter');
  await onStep(god, 'drLecter');
  await god.locator('.menu-btn').click();
  await god.locator('[data-action="log"]').click();
  const rows = god.locator('[data-sheet="log"] li', { hasText: t('god.event.NightInputSet') });
  await expect(rows.first()).toBeVisible();
  const tags = await rows.locator('.log__label small').allTextContents();
  expect(tags.length).toBeGreaterThan(0);
  for (const tag of tags) {
    expect(tag).toBe(t('god.phase.night', { n: 1 }));
    expect(tag).not.toMatch(/گام/);
  }
});

test('[F2] fast mode switched on from the menu during the day advances the next night\'s steps @S13', async ({ godConsole, nodeGod }) => {
  test.setTimeout(90_000);
  const god = await godConsole();
  const node = await nodeGod(god);
  await toDay(node, 8, ['godfather', 'drLecter', 'doctor', 'detective'], { cards: [] });
  await god.locator('.menu-btn').click();
  const fast = god.locator('[data-action="fast"]');
  await expect(fast).toHaveAttribute('aria-checked', 'false');
  await fast.click();
  await expect(fast).toHaveAttribute('aria-checked', 'true');
  expect(gameOf(node).settings.fastMode).toBe(false);
  await god.locator('.sheet__cancel').click();
  await node.send('callNight');
  await onStep(god, 'mafia');
  await god.locator(`[data-tile="${byRole(node, 'doctor')}"]`).click();
  // UX16: the shot waits for the button.
  await god.waitForTimeout(2000);
  expect(gameOf(node).night?.cursor).toBe(0);
  await god.locator('[data-action="next"]').click();
  await expect.poll(() => gameOf(node).night?.cursor, { timeout: 5000 }).toBe(1);
  await onStep(god, 'drLecter');
  await god.locator('[data-tile="none"]').click();
  await expect.poll(() => gameOf(node).night?.cursor, { timeout: 5000 }).toBe(2);
});
