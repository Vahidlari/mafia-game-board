// Motion on the laptop (S18): every scene starts within 1 s of God's command and ends within 4 s; nothing moves without a
// command; reduced motion only fades; the lobby line changes only when a player joins; the lottery and the published card
// keep their faces out of the page until God calls or publishes them.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { cardName, cardPublic, cardTodo, narration } from '../../src/client/shared/content.ts';
import { NAMES } from '../fixtures/engine.ts';
import { phoneOf, recordText, seenText } from './s10-helpers.ts';
import {
  commandOf,
  doctorOf,
  drawerOf,
  END_WITHIN,
  expect,
  finish,
  FINISHED_WITHIN,
  gameOf,
  livingWithout,
  MOTION_PROPS,
  scenes,
  SMALL,
  START_WITHIN,
  test,
  THEMES,
  timed,
  toDay,
  vote,
  watchMotion,
  type Motion,
  type Seen,
} from './s18-helpers.ts';
import { expectStage } from './s13-helpers.ts';

test.use({ room: 'game' });

const SCENE_SCOPE: Record<string, string> = {
  night: '[data-screen="night"]',
  dawn: '[data-screen="morning"]',
  morning: '[data-item="dead"]',
  elimination: '[data-outcome]',
  lottery: '[data-lottery] [data-card]',
  published: '[data-published-card]',
  end: '[data-screen="end"]',
};

const lineOf = (s: Seen) => `${s.page}: ${s.name} on ${s.target} (${s.props.join(',')}) ends ${s.endTime} ms`;

for (const theme of THEMES) {
  test(`[UX10] in theme ${theme} each laptop scene starts within 1 s of God's command and ends within 4 s: night fall, dawn, a death in the morning, an elimination, the lottery flip, the published card and the end @S18`, async ({ godConsole, nodeGod, device }) => {
    test.setTimeout(240_000);
    const { node, log, tag } = timed(await nodeGod(await godConsole()));
    const motion: Motion = { seen: [], label: 'screen' };
    await toDay(node, 8, SMALL, { cards: ['greenPath'] }, 1, async () => {
      await node.send('changeTheme', { theme });
    });
    const screen = await device('/screen', (p) => watchMotion(p, motion));
    await expect(screen.locator(`html[data-theme="${theme}"] [data-screen]`).first()).toBeVisible();
    await scenes(node, tag);
    await screen.waitForTimeout(FINISHED_WITHIN + 200);
    if (process.env.S18_DEBUG) for (const s of motion.seen) console.log('SEEN', s.at - (log[0]?.at ?? 0), commandOf(log, s)?.type, lineOf(s), s.scopes.join('|'));
    for (const [name, scope] of Object.entries(SCENE_SCOPE)) {
      const cmd = log.find((c) => c.tag === name);
      expect(cmd, `the command of ${name}`).toBeTruthy();
      const mine = motion.seen.filter((s) => s.scopes.includes(scope) && s.at >= (cmd?.at ?? 0) - 15 && s.at - (cmd?.at ?? 0) <= START_WITHIN);
      expect(mine.length, `${name}: an animation of ${scope} starts within 1 s of ${cmd?.type}`).toBeGreaterThan(0);
      for (const s of mine) {
        expect(s.endTime, `${name}: ${lineOf(s)}`).toBeLessThanOrEqual(END_WITHIN);
        expect(s.cancelledAt !== undefined || s.finishedAt !== undefined, `${name}: ${lineOf(s)} has finished or was removed`).toBe(true);
        if (s.finishedAt !== undefined) expect(s.finishedAt - (cmd?.at ?? 0), `${name}: ${lineOf(s)} finished`).toBeLessThanOrEqual(FINISHED_WITHIN);
      }
    }
    // Everything the laptop ever animated fits a scene, whichever command started it.
    for (const s of motion.seen) {
      expect(s.endTime, lineOf(s)).toBeLessThanOrEqual(END_WITHIN);
      const cmd = commandOf(log, s);
      if (cmd && s.finishedAt !== undefined) expect(s.finishedAt - cmd.at, lineOf(s)).toBeLessThanOrEqual(FINISHED_WITHIN);
    }
  });
}

for (const theme of THEMES) {
  test(`[UX10] in theme ${theme} no animation runs on the laptop without a God command in the second before it: players joining, timers running out, the midday sleep, a reload and a server restart @S18`, async ({ godConsole, nodeGod, device, phone, ctl, srv }) => {
    test.setTimeout(240_000);
    const { node, log } = timed(await nodeGod(await godConsole()));
    const motion: Motion = { seen: [], label: 'screen' };
    await node.send('createGame', { theme });
    const screen = await device('/screen', (p) => watchMotion(p, motion));
    await expect(screen.locator('[data-screen="lobby"]')).toBeVisible();
    await screen.waitForTimeout(1500);
    // Players join from their phones: no God command.
    await phone('Mahtab');
    await expect(screen.locator('[data-screen="lobby"] [data-lobby-line]')).toBeVisible();
    await screen.waitForTimeout(1500);
    await phone('Aida');
    await screen.waitForTimeout(1500);
    await node.addPlayers(6);
    const ids = node.view().game?.players.map((p) => p.id) ?? [];
    await node.send('changeSettings', { patch: { roleList: SMALL, cards: [], timersSec: { long: 60, challenge: 30, defense: 2 } } });
    await node.send('setSeats', { order: ids });
    await node.send('confirmSetup');
    await node.send('deal');
    await node.send('startNight');
    for (;;) {
      const night = node.view().game?.night;
      if (!night || night.cursor >= night.steps.length) break;
      await node.send('advanceStep');
    }
    await node.send('startDay', { startSeat: 1 });
    const [A, B] = [livingWithout(node, SMALL, 0), livingWithout(node, SMALL, 1)];
    await vote(node, 'accusation', { [A]: 'need', [B]: 'need' });
    await expectStage(node, 'defense');
    // Two defenses end by time: the ring runs out by itself, and the midday sleep begins by itself.
    await node.send('startSpeaker', { playerId: A });
    await expect(screen.locator('[data-ring][data-remaining-ms]')).toBeVisible();
    await expect(screen.locator('[data-ring][data-remaining-ms]')).toHaveCount(0, { timeout: 6000 });
    await node.send('startSpeaker', { playerId: B });
    await expect(screen.locator('[data-screen="midday"]')).toBeVisible({ timeout: 8000 });
    await screen.waitForTimeout(2200);
    await node.send('openVote', { kind: 'elimination' });
    await node.send('setVoteCounts', { counts: { [A]: 4, [B]: 0 } });
    await screen.waitForTimeout(1500);
    // A reload of the laptop, then a restart of the server.
    await screen.reload();
    await expect(screen.locator('[data-screen="midday"]')).toBeVisible();
    await screen.waitForTimeout(2500);
    const port = srv.port;
    await ctl.restart();
    expect(srv.port).toBe(port);
    await expect.poll(() => screen.locator('.page[data-status="open"]').count(), { timeout: 20_000 }).toBe(1);
    await expect.poll(() => node.conn.status, { timeout: 20_000 }).toBe('open');
    await screen.waitForTimeout(3000);
    await expect(screen.locator('[data-screen="midday"]')).toBeVisible();
    // The game resumed, and God goes on: this command (a closed vote) may animate.
    await node.send('applyVote');
    await expect(screen.locator('[data-outcome]')).toBeVisible();
    // S18 fix round 1: a reload of the laptop on an animated scene (the elimination), then on the end scene. The page settles:
    // nothing replays on its own, more than a second after the command.
    await screen.waitForTimeout(1300);
    await screen.reload();
    await expect(screen.locator('[data-outcome]')).toBeVisible();
    await screen.waitForTimeout(1500);
    await finish(node);
    await expect(screen.locator('[data-screen="end"]')).toBeVisible();
    await screen.waitForTimeout(1300);
    await screen.reload();
    await expect(screen.locator('[data-screen="end"]')).toBeVisible();
    await screen.waitForTimeout(1500);
    for (const s of motion.seen) {
      const cmd = commandOf(log, s);
      const gap = cmd ? s.at - cmd.at : Infinity;
      expect(gap, `${lineOf(s)} started ${gap} ms after ${cmd?.type}`).toBeLessThanOrEqual(START_WITHIN);
    }
    // The midday sleep itself is still: nothing of it is animated.
    expect(motion.seen.filter((s) => s.scopes.includes('[data-screen="midday"]')).map(lineOf)).toEqual([]);
  });
}

for (const theme of THEMES) {
  test(`[UX10] with reduced motion in theme ${theme} only opacity animates on the laptop and the phones, in every scene and on the role and last-move cards @S18`, async ({ godConsole, nodeGod, device, srv }) => {
    test.setTimeout(240_000);
    const { node, tag } = timed(await nodeGod(await godConsole()));
    const motions: Motion[] = [];
    const reduced = (label: string) => async (p: Page) => {
      const m: Motion = { seen: [], label };
      motions.push(m);
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await watchMotion(p, m);
    };
    await toDay(node, 8, SMALL, { cards: ['greenPath'] }, 1, async () => {
      await node.send('changeTheme', { theme });
    });
    const screen = await device('/screen', reduced('screen'));
    const holder = await phoneOf(device, srv, doctorOf(node), reduced('holder'));
    await phoneOf(device, srv, drawerOf(node), reduced('drawer'));
    await expect(screen.locator(`html[data-theme="${theme}"] [data-screen]`).first()).toBeVisible();
    // The role card of the holder opens by a hold.
    await holder.locator('[data-role-card]').hover();
    await holder.mouse.down();
    await expect(holder.locator('[data-role-face]')).toBeVisible();
    await holder.waitForTimeout(150);
    await holder.mouse.up();
    await scenes(node, tag);
    await screen.waitForTimeout(1000);
    let count = 0;
    for (const m of motions) {
      for (const s of m.seen) {
        count += 1;
        const moving = s.props.filter((p) => p !== 'opacity');
        expect(moving, lineOf(s)).toEqual([]);
        expect(s.props.some((p) => MOTION_PROPS.includes(p)), lineOf(s)).toBe(false);
      }
    }
    expect(count, 'some animation ran').toBeGreaterThan(0);
    expect(motions.find((m) => m.label === 'holder')?.seen.length, 'the role card opens with a fade').toBeGreaterThan(0);
    expect(motions.find((m) => m.label === 'drawer')?.seen.length, 'the last-move card turns with a fade').toBeGreaterThan(0);
  });
}

for (const theme of THEMES) {
  test(`[UX14] in theme ${theme} the laptop's lobby line is a narration line that changes only when a player joins @S18`, async ({ godConsole, nodeGod, device }) => {
    test.setTimeout(90_000);
    const node = await nodeGod(await godConsole());
    await node.send('createGame', { theme });
    const screen = await device('/screen');
    await expect(screen.locator('[data-screen="lobby"]')).toBeVisible();
    await expect(screen.locator('[data-lobby-line]')).toHaveCount(0);
    await screen.evaluate(() => {
      const w = window as unknown as { lobbyLines: string[] };
      w.lobbyLines = [];
      new MutationObserver(() => {
        const text = document.querySelector('[data-lobby-line]')?.textContent ?? '';
        if (text !== (w.lobbyLines[w.lobbyLines.length - 1] ?? '')) w.lobbyLines.push(text);
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    const lines = (JSON.parse(readFileSync('content/narration.json', 'utf8')) as { lobbyWaiting: { lines_fa: string[] } }).lobbyWaiting.lines_fa;
    const line = screen.locator('[data-lobby-line]');
    for (let n = 1; n <= 4; n++) {
      await node.send('addPlayer', { newProfile: { name: NAMES[n], avatar: null } });
      await expect(line).toHaveText(narration('lobbyWaiting', n));
      expect(lines).toContain((await line.innerText()).trim());
      // Idle: the line stays, and nothing on it animates.
      await screen.waitForTimeout(1200);
      await expect(line).toHaveText(narration('lobbyWaiting', n));
      expect(await line.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    }
    const seen = await screen.evaluate(() => (window as unknown as { lobbyLines: string[] }).lobbyLines);
    expect(seen.length, 'the line changes at most once per arrival').toBeLessThanOrEqual(4);
    for (const text of seen) expect(lines).toContain(text.trim());
  });
}

test('[SECRECY:public] in every theme the laptop\'s DOM holds no lottery face before God calls its number and no card name or text before God publishes it @S18', async ({ godConsole, nodeGod, device }) => {
  test.setTimeout(300_000);
  const node = await nodeGod(await godConsole());
  for (const theme of THEMES) {
    await toDay(node, 8, SMALL, { cards: ['greenPath'] }, 1, async () => {
      await node.send('changeTheme', { theme });
    });
    const screen = await device('/screen', recordText);
    await expect(screen.locator(`html[data-theme="${theme}"] [data-screen]`).first()).toBeVisible();
    const [A, B] = [livingWithout(node, SMALL, 0), livingWithout(node, SMALL, 1)];
    await vote(node, 'accusation', { [A]: 'need', [B]: 'need' });
    await vote(node, 'elimination', { [A]: 3, [B]: 3 });
    await expectStage(node, 'lottery');
    const cards = screen.locator('[data-lottery] [data-card]');
    await expect(cards).toHaveCount(2);
    // Before a number is called: two cards with their numbers, no face, no label, no name.
    await expect(screen.locator('[data-lottery] [data-red], [data-lottery] [data-safe]')).toHaveCount(0);
    for (const text of await cards.allInnerTexts()) expect(text.trim(), `${theme}: a face-down card shows its number only`).toMatch(/^[\u06f0-\u06f9]+$/);
    expect(await screen.locator('body').evaluate((b) => b.innerHTML), `${theme}: the red index`).not.toContain('redIndex');
    expect(await screen.locator('[data-lottery]').locator('small').count(), `${theme}: no label before a call`).toBe(0);
    await node.send('shuffleLottery');
    await node.send('pickLottery', { playerId: A, card: 1 });
    const one = screen.locator('[data-lottery] [data-card="1"]');
    await expect(screen.locator('[data-lottery] [data-card="1"]:is([data-red], [data-safe])')).toHaveCount(1);
    await expect(screen.locator('[data-lottery] [data-card="2"]:is([data-red], [data-safe])')).toHaveCount(0);
    expect((await screen.locator('[data-lottery] [data-card="2"]').innerText()).trim(), `${theme}: the other card is still face down`).toMatch(/^[\u06f0-\u06f9]+$/);
    expect(await one.locator('[data-card-back]').count(), `${theme}: the called card turns from a back`).toBe(1);
    if (gameOf(node).published.lottery?.picks.every((p) => !p.red)) await node.send('pickLottery', { playerId: B, card: 2 });
    const red = gameOf(node).published.lottery?.picks.find((p) => p.red)?.playerId as string;
    for (const text of await screen.locator('[data-card-back]').allInnerTexts()) expect(text.trim(), `${theme}: a card back has no text`).toBe('');
    // The card: its drawer's phone holds it first; the laptop only after «publish».
    await node.send('drawCard', { playerId: red });
    await node.send('setCardChoice', { choice: { target: doctorOf(node) } });
    await screen.waitForTimeout(600);
    const unpublished = await seenText(screen);
    for (const text of [cardName('greenPath'), cardTodo('greenPath'), cardPublic('greenPath')]) expect(unpublished, `${theme}: card text before publishing`).not.toContain(text);
    await expect(screen.locator('[data-published-card]')).toHaveCount(0);
    await node.send('publishCard');
    await expect(screen.locator('[data-published-card]')).toContainText(cardName('greenPath'));
    if (theme !== 'c') expect(await screen.locator('[data-published-card] [data-card-back]').count(), `${theme}: the published card turns from a back`).toBe(1);
    for (const text of await screen.locator('[data-card-back]').allInnerTexts()) expect(text.trim(), `${theme}: a card back has no text`).toBe('');
    await finish(node);
  }
});
