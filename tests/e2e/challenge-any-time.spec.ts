// S22 (R26): God starts a challenge at any time in the speaking stage. Before the first speaker and between two
// turns the challenge runs alone: the challenged phone and the laptop show its ring with his name, the laptop's
// «چالش» panel has no «توی نوبت …» line, and when it ends no timer runs.
import type { Page } from '@playwright/test';
import { speakingOrder } from '../../src/engine/index.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test, type NodeGod, type Srv } from './fixtures.ts';
import { phoneOf, recordText, seenText, type Device } from './s10-helpers.ts';
import { nameOf, roleNameOf, roleNamesIn } from './s13-helpers.ts';
import { gameOf, SMALL, toDay, toDayA } from './s15-helpers.ts';

test.use({ room: 'game' });

/** A 4 s long turn: God has no skip button, so A's turn ends by its own timeout. */
const PATCH = { cards: [], timersSec: { long: 4, challenge: 3, defense: 60 } };
/** The «توی نوبت {name}» line without the name. */
const DURING = t('public.challenge.during', { name: '' }).trim();

type Ctx = { godConsole: () => Promise<Page>; nodeGod: (page: Page) => Promise<NodeGod>; device: Device; srv: Srv };

const ownRoleName = (node: NodeGod, id: string): string => {
  const role = gameOf(node).players.find((p) => p.id === id)?.role;
  if (!role) throw new Error(`no role for ${id}`);
  return roleNameOf(role);
};

async function anyTime({ godConsole, nodeGod, device, srv }: Ctx, theme: 'a' | 'b'): Promise<void> {
  const god = await godConsole();
  const node = await nodeGod(god);
  await (theme === 'a' ? toDayA : toDay)(node, 8, SMALL, PATCH);
  const [A, P, Q] = speakingOrder(gameOf(node));
  const phones: Record<string, Page> = {
    [P]: await phoneOf(device, srv, P, recordText),
    [Q]: await phoneOf(device, srv, Q, recordText),
  };
  const screen = await device('/screen', recordText);
  const board = screen.locator(theme === 'a' ? '[data-layout="a"][data-screen="board"]' : '[data-screen="board"]');
  await expect(board).toBeVisible();

  /** God taps the player's challenge icon; the challenge runs alone and ends with no timer. */
  const alone = async (id: string) => {
    await god.locator(`[data-challenge="${id}"]`).click();
    await expect.poll(() => gameOf(node).timer?.kind).toBe('challenge');
    expect(gameOf(node).timer?.resumes).toBeUndefined();
    const phone = phones[id];
    await expect(phone.locator('[data-turn-title]')).toHaveText(t('player.turn.challenge'));
    await expect(phone.locator('[data-ring]')).toBeVisible();
    await expect(board.locator('[data-ring] [data-ring-who]')).toContainText(nameOf(node, id));
    const panel = board.locator('[data-challenge-panel]');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText(t('public.challenge.title'));
    await expect(panel).not.toContainText(DURING);
    // When it ends nothing resumes.
    await expect.poll(() => gameOf(node).timer, { timeout: 9000 }).toBeUndefined();
    await expect(panel).toHaveCount(0);
    await expect(phone.locator('[data-ring]')).toHaveCount(0);
  };

  // Before the first speaker.
  expect(gameOf(node).day?.speaker).toBeUndefined();
  await alone(P);
  // Between two turns: A's turn started and ended; the next speaker has not started.
  await god.locator('[data-action="next-speaker"]').click();
  await expect.poll(() => gameOf(node).day?.speaker).toBe(A);
  await expect.poll(() => gameOf(node).timer?.kind).toBe('long');
  await expect.poll(() => gameOf(node).timer, { timeout: 9000 }).toBeUndefined();
  await alone(Q);
  expect(gameOf(node).day?.taken).toEqual([P, Q]);

  // No role name but the phone's own; none on the laptop.
  for (const id of [P, Q]) expect(roleNamesIn(await seenText(phones[id]), [ownRoleName(node, id)]), id).toEqual([]);
  expect(roleNamesIn(await seenText(screen))).toEqual([]);
}

test('[R26] theme B: before the first speaker God taps P\'s challenge; P\'s phone and the laptop show the ring with P\'s name and the «چالش» panel without «توی نوبت»; between two turns the same; when it ends nothing resumes @S22', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(120_000);
  await anyTime({ godConsole, nodeGod, device, srv }, 'b');
});

test('[R26] theme A: the same, in theme A @S22', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(120_000);
  await anyTime({ godConsole, nodeGod, device, srv }, 'a');
});
