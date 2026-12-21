// The recorded game (S21): one whole game per theme, driven over the Node God like every e2e test, filmed on four screens.
import type { Page } from '@playwright/test';
import { thresholds, winCheck } from '../../src/engine/index.ts';
import { NAMES } from '../fixtures/engine.ts';
import { expect } from '../e2e/fixtures.ts';
import { hold, byRole, gameOf, walk } from '../e2e/s11-helpers.ts';
import { joinNew, press, ROLE_NAMES, roles, seenText } from '../e2e/s10-helpers.ts';
import { expectStage, vote } from '../e2e/s13-helpers.ts';
import { publishAll } from '../e2e/s14-helpers.ts';
import { screens, test } from './recorder.ts';

const THEMES = (process.env.REVIEW_THEMES ?? 'b,a,c').split(',').filter((x): x is 'a' | 'b' | 'c' => x === 'a' || x === 'b' || x === 'c');

const TITLE = (theme: string) =>
  `records a full game in theme ${theme} from lobby to end: dealing, night, morning, turns, challenge, defense, tally, midday, lottery, last-move card @record`;

const ROLE_LIST = ['godfather', 'simpleMafia', 'doctor', 'detective', 'mayor'];
const MAFIA = ['godfather', 'simpleMafia'];

for (const theme of THEMES) {
  test(TITLE(theme), async ({ browser, srv, nodeGod }) => {
    test.setTimeout(540_000);
    const rec = await screens(browser, srv, theme as 'a' | 'b');
    const node = await nodeGod(rec.god);
    await node.send('createGame', { theme });
    await rec.openOthers();
    const [p1, p2] = rec.phones;
    const { screen, god } = rec;
    const g = () => gameOf(node);

    // Lobby: two phones join on camera, six players have no phone.
    await joinNew(p1, NAMES[6]);
    await expect(p1.locator('[data-screen="lobby"]')).toBeVisible();
    await joinNew(p2, NAMES[7]);
    await expect(p2.locator('[data-screen="lobby"]')).toBeVisible();
    await node.addPlayers(6);
    const ids = g().players.map((p) => p.id);
    expect(ids).toHaveLength(8);
    const phone1 = g().players.find((p) => p.name === NAMES[6])?.id as string;
    const phone2 = g().players.find((p) => p.name === NAMES[7])?.id as string;
    const order = [phone1, phone2, ...ids.filter((id) => id !== phone1 && id !== phone2)];
    await rec.stage('lobby', async () => {
      await expect(screen.locator('[data-screen="lobby"]')).toBeVisible();
      await expect(screen.locator('[data-screen="lobby"]')).toContainText(NAMES[7]);
    });
    await node.send('changeSettings', { patch: { roleList: ROLE_LIST, cards: ['greenPath'], timersSec: { long: 15, challenge: 8, defense: 6 } } });
    await node.send('setSeats', { order });
    await node.send('confirmSetup');
    await node.send('deal');

    // Dealing: phone 1 holds its card.
    const card = p1.locator('[data-role-card]');
    await expect(card).toBeVisible();
    await rec.stage('role-card', async () => {
      await press(p1, '[data-role-card]');
      await expect(p1.locator('[data-role-face]')).toBeVisible();
    });
    await p1.mouse.up();

    // Introduction night.
    await node.send('startNight');
    await rec.stage('intro-night', async () => {
      await expect(p1.locator('[data-screen="night"]')).toBeVisible();
      await expect(screen.locator('[data-screen="night"]')).toBeVisible();
    });
    await walk(node);
    await node.send('startDay', { startSeat: 1 });
    await rec.stage('day-start', async () => {
      await expect(screen.locator('[data-screen="board"][data-stage]')).toBeVisible();
      await expect(p1.locator('[data-screen="home"]')).toBeVisible();
    });

    // Day 1: phone 1 speaks first, phone 2 challenges, the last 10 s, a phoneless turn.
    const others = order.slice(2).filter((id) => g().players.find((p) => p.id === id)?.role !== 'mayor');
    const other = others[0];
    const phoneless = others[others.length - 1];
    await node.send('startSpeaker', { playerId: phone1 });
    await rec.stage('turn', async () => {
      await expect(p1.locator('[data-ring]')).toBeVisible();
      await expect(screen.locator('[data-ring]')).toBeVisible();
      await expect(god.locator('[data-remaining-ms]').first()).toBeVisible();
    });
    await node.send('startChallenge', { playerId: phone2 });
    await rec.stage('challenge', async () => {
      await expect(p2.locator('[data-turn-title]')).toBeVisible();
      await expect(screen.locator('[data-challenge-panel]')).toBeVisible();
    });
    await rec.stage('last-ten', async () => {
      await expect(p1.locator('[data-ring][data-last10]')).toBeVisible({ timeout: 40_000 });
    });
    await expect(screen.locator('[data-ring][data-remaining-ms]')).toHaveCount(0, { timeout: 30_000 });
    await node.send('startSpeaker', { playerId: phoneless });
    await rec.stage('phoneless', async () => {
      await expect(screen.locator('[data-ring][data-remaining-ms]')).toBeVisible();
      await expect(screen.locator('[data-screen="board"]')).toContainText(g().players.find((p) => p.id === phoneless)?.name as string);
    });
    await expect(screen.locator('[data-ring][data-remaining-ms]')).toHaveCount(0, { timeout: 30_000 });

    // Open vote with the posted tally, then two defenses.
    await node.send('openVote', { kind: 'accusation' });
    const need = thresholds(g()).accusation;
    await node.send('setVoteCounts', { counts: { [phone2]: need, [other]: need } });
    await node.send('postTally');
    await rec.stage('tally', async () => {
      await expect(screen.locator('[data-tally]')).toBeVisible();
    });
    await node.send('applyVote');
    await expectStage(node, 'defense');
    await node.send('startSpeaker', { playerId: phone2 });
    await rec.stage('defense', async () => {
      await expect(p2.locator('[data-ring]')).toBeVisible();
      await expect(screen.locator('[data-ring][data-remaining-ms]')).toBeVisible();
    });
    await expect(screen.locator('[data-ring][data-remaining-ms]')).toHaveCount(0, { timeout: 20_000 });
    await node.send('startSpeaker', { playerId: other });
    await expect(screen.locator('[data-screen="midday"]')).toBeVisible({ timeout: 30_000 });
    await node.send('callMayor', { choice: 'pass' }).catch(() => undefined);
    await rec.stage('midday', async () => {
      await expect(screen.locator('[data-screen="midday"]')).toBeVisible();
    });

    // The closed vote: a tie, then the death lottery.
    await node.send('openVote', { kind: 'elimination' });
    await node.send('setVoteCounts', { counts: { [phone2]: 3, [other]: 3 } });
    await rec.stage('closed-vote', async () => {
      await expect(screen.locator('[data-tally]')).toHaveCount(0);
      await expect(screen.locator('[data-screen="midday"]')).toBeVisible();
    });
    await node.send('applyVote');
    await expectStage(node, 'lottery');
    await node.send('shuffleLottery');
    await expect(screen.locator('[data-lottery] [data-card]')).toHaveCount(2);
    const red = g().day?.lottery?.redIndex as number;
    expect([1, 2]).toContain(red);
    await node.send('pickLottery', { playerId: other, card: 3 - red });
    await node.send('pickLottery', { playerId: phone2, card: red });
    await rec.stage('lottery', async () => {
      await expect(screen.locator('[data-lottery] [data-red]')).toHaveCount(1);
    });

    // The last-move card on phone 2, then on the laptop.
    await node.send('drawCard', { playerId: phone2 });
    await rec.stage('card-drawn', async () => {
      await expect(p2.locator('[data-last-move]')).toBeVisible();
      await expect(screen.locator('[data-published-card]')).toHaveCount(0);
    });
    await node.send('setCardChoice', { choice: { target: byRole(node, 'doctor') } });
    await node.send('publishCard');
    await rec.stage('card-published', async () => {
      await expect(screen.locator('[data-published-card]')).toBeVisible();
    });

    // Night 1, morning.
    const alive = () => g().players.filter((p) => p.alive);
    const victim = () => (alive().find((p) => !MAFIA.includes(p.role ?? '') && ![phone1, phone2].includes(p.id)) ?? alive().find((p) => !MAFIA.includes(p.role ?? ''))) as { id: string };
    await node.send('callNight');
    await rec.stage('night', async () => {
      await expect(screen.locator('[data-screen="night"]')).toBeVisible();
      await expect(p1.locator('[data-screen="night"]')).toBeVisible();
    });
    await walk(node, { mafia: victim().id });
    await node.send('confirmNight');
    await publishAll(node);
    await rec.stage('morning', async () => {
      await expect(screen.locator('[data-screen="morning"]')).toBeVisible();
    });
    await node.send('startDay', { startSeat: 1 });
    await rec.stage('day-two', async () => {
      await expect(screen.locator('[data-screen="board"][data-stage]')).toBeVisible();
      await expect(p2.locator('[data-screen]').first()).toBeVisible();
    });

    // Quick days until a team wins.
    for (let day = 0; day < 6 && !winCheck(g()); day++) {
      const next = alive().find((p) => MAFIA.includes(p.role ?? ''));
      if (!next) break;
      await vote(node, 'accusation', { [next.id]: 'need' });
      await vote(node, 'elimination', { [next.id]: 'need' });
      if (winCheck(g())) break;
      await node.send('callNight');
      await walk(node, { mafia: victim().id });
      await node.send('confirmNight');
      await publishAll(node);
      await node.send('startDay', { startSeat: 1 });
    }
    expect(winCheck(g()), 'a team has won').not.toBeNull();
    await expectStage(node, 'over');

    // Until the end no phone holds a role name but its own, and the laptop none.
    const own = [phone1, phone2].map((id) => roles[g().players.find((p) => p.id === id)?.role as string]);
    const seen: [Page, (typeof own)[number]][] = [[p1, own[0]], [p2, own[1]]];
    for (const [page, mine] of seen) {
      const text = (await seenText(page)).split(mine.card_fa).join(' ').split(mine.name_fa).join(' ');
      expect(ROLE_NAMES.filter((n) => n !== mine.name_fa && text.includes(n)), 'roles seen on a phone').toEqual([]);
    }
    const laptopText = await seenText(screen);
    expect(ROLE_NAMES.filter((n) => laptopText.includes(n)), 'roles seen on the laptop').toEqual([]);

    await rec.stage('win', async () => {
      await expect(god.locator('[data-action="end-game"]')).toBeVisible();
    });
    await hold(god, '[data-action="end-game"]', 1900);
    await rec.stage('end', async () => {
      await expect(screen.locator('[data-screen="end"]')).toBeVisible();
      await expect(p1.locator('[data-screen="end"]')).toBeVisible();
      await expect(p2.locator('[data-screen="end"]')).toBeVisible();
      await screen.waitForTimeout(4500);
    });
    await rec.finish({ 'phone-1': NAMES[6], 'phone-2': NAMES[7] });
  });
}
