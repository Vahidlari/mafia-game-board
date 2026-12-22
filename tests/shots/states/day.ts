// The day, the cards and the end on the phone and the laptop (S14). Games come from fixtures and are driven by real
// commands; the server clock is fixed, so timers are shown paused or just after resuming.
import type { Page } from '@playwright/test';
import { morningItems, speakingOrder, thresholds, type Game } from '../../../src/engine/index.ts';
import type { Ctx, State } from '../ctx.ts';

const gameOf = async (ctx: Ctx): Promise<Game> => ((await ctx.godConn()).view as { game: Game }).game;

/** A tap starts the keep-awake clip, which also removes its hint, as on a phone in use. */
async function tap(page: Page): Promise<Page> {
  await page.locator('body').click({ position: { x: 4, y: 4 } });
  return page;
}

const phoneOf = async (ctx: Ctx, playerId: string): Promise<Page> => ctx.open('player', 'phone', { player: ctx.playerToken(playerId) });
const tvOf = (ctx: Ctx): Promise<Page> => ctx.open('public', 'tv');

/** The nth living player in seat order who is not one of the Mayor, the Psychiatrist or the Doctor. */
export async function plain(ctx: Ctx, n: number): Promise<string> {
  const g = await gameOf(ctx);
  return g.seats.filter((id) => {
    const p = g.players.find((x) => x.id === id);
    return p?.alive && !['mayor', 'psychiatrist', 'doctor'].includes(p.role ?? '');
  })[n];
}

export async function vote(ctx: Ctx, kind: 'accusation' | 'elimination', ids: string[], counts?: number[]): Promise<void> {
  await ctx.god('openVote', { kind });
  const need = thresholds(await gameOf(ctx))[kind];
  await ctx.god('setVoteCounts', { counts: Object.fromEntries(ids.map((id, i) => [id, counts?.[i] ?? need])) });
}

/** dayTen with the first plain player voted out and the card drawn (Beautiful Mind), not yet published. */
export async function drawn(ctx: Ctx): Promise<string> {
  await ctx.startGame('dayTimer');
  const out = await plain(ctx, 0);
  await vote(ctx, 'accusation', [out]);
  await ctx.god('applyVote');
  await vote(ctx, 'elimination', [out]);
  await ctx.god('applyVote');
  await ctx.god('drawCard', { playerId: out });
  return out;
}

export async function published(ctx: Ctx): Promise<string> {
  const out = await drawn(ctx);
  const target = await plain(ctx, 0);
  await ctx.god('setCardChoice', { choice: { target, role: 'doctor' } });
  await ctx.god('publishCard');
  return out;
}

/** p3's long turn from the fixture, resumed `ms` after extending it by `extraMs`. */
async function turn(ctx: Ctx, extraMs: number): Promise<void> {
  await ctx.startGame('dayTimer');
  if (extraMs) await ctx.god('extendTimer', { ms: extraMs });
  await ctx.god('resumeTimer');
}

/** The tied pair, with the lottery shuffled. */
export async function lottery(ctx: Ctx): Promise<string[]> {
  await ctx.startGame('dayTimer');
  const ids = [await plain(ctx, 0), await plain(ctx, 1)];
  await vote(ctx, 'accusation', ids);
  await ctx.god('applyVote');
  await ctx.god('callMayor', { choice: 'pass' }).catch(() => undefined);
  await ctx.god('openVote', { kind: 'elimination' });
  await ctx.god('setVoteCounts', { counts: { [ids[0]]: 3, [ids[1]]: 3 } });
  await ctx.god('applyVote');
  await ctx.god('shuffleLottery');
  return ids;
}

const player = (state: string, setup: (ctx: Ctx) => Promise<Page>): State => ({ view: 'player', size: 'phone', state, setup });
const tv = (state: string, setup: (ctx: Ctx) => Promise<Page>): State => ({ view: 'public', size: 'tv', state, setup });

export const dayPlayerStates: State[] = [
  player('day-turn', async (ctx) => {
    await turn(ctx, 20_000);
    const page = await tap(await phoneOf(ctx, 'p3'));
    await page.waitForSelector('[data-screen="turn"] [data-remaining-ms]');
    return page;
  }),
  player('day-last10', async (ctx) => {
    await turn(ctx, 0);
    const page = await tap(await phoneOf(ctx, 'p3'));
    await page.waitForSelector('[data-ring][data-last10]');
    return page;
  }),
  player('day-other', async (ctx) => {
    await ctx.startGame('dayTimer');
      // p3 is the speaker (his turn is paused in the fixture).
    const other = speakingOrder(await gameOf(ctx)).find((id) => id !== 'p3') as string;
    const page = await tap(await phoneOf(ctx, other));
    await page.waitForSelector('[data-speaking-line]');
    return page;
  }),
  player('day-silenced', async (ctx) => {
    await ctx.startGame('dayTimer');
      const silenced = morningItems(await gameOf(ctx)).find((m) => m.item === 'silenced')?.players?.[0];
    if (!silenced) throw new Error('nobody is silenced on dayTen');
    const page = await tap(await phoneOf(ctx, silenced));
    await page.waitForSelector('[data-silenced-line]');
    return page;
  }),
  player('card', async (ctx) => {
    const out = await drawn(ctx);
    const page = await tap(await phoneOf(ctx, out));
    await page.waitForSelector('[data-last-move]');
    await page.waitForTimeout(700);
    return page;
  }),
  player('card-published', async (ctx) => {
    const out = await published(ctx);
    const page = await tap(await phoneOf(ctx, out));
    await page.waitForSelector('[data-last-move][data-published]');
    await page.waitForTimeout(700);
    return page;
  }),
  player('out', async (ctx) => {
    await ctx.startGame('dayTimer');
      const out = await plain(ctx, 0);
    await vote(ctx, 'accusation', [out]);
    await ctx.god('applyVote');
    await vote(ctx, 'elimination', [out]);
    await ctx.god('applyVote');
    const page = await tap(await phoneOf(ctx, out));
    await page.waitForSelector('.b-out, .a-out, .c-out');
    return page;
  }),
  player('end', async (ctx) => {
    await ctx.startGame('end');
    const page = await tap(await phoneOf(ctx, 'p3'));
    await page.waitForSelector('[data-screen="end"]');
    return page;
  }),
];

export const dayPublicStates: State[] = [
  tv('day-speaking', async (ctx) => {
    await turn(ctx, 20_000);
    const page = await tvOf(ctx);
    await page.waitForSelector('[data-screen="board"] [data-remaining-ms]');
    return page;
  }),
  tv('day-challenge', async (ctx) => {
    await ctx.startGame('dayTimer');
      const b = speakingOrder(await gameOf(ctx)).find((id) => id !== 'p3') as string;
    await ctx.god('resumeTimer');
    await ctx.god('startChallenge', { playerId: b });
    const page = await tvOf(ctx);
    await page.waitForSelector('[data-challenge-panel]');
    return page;
  }),
  // S22: a challenge before the first speaker runs alone; the panel has no «توی نوبت …» line.
  tv('day-challenge-alone', async (ctx) => {
    await ctx.startGame('dayTen');
    const b = speakingOrder(await gameOf(ctx))[1];
    await ctx.god('startChallenge', { playerId: b });
    const page = await tvOf(ctx);
    await page.waitForSelector('[data-challenge-panel]');
    return page;
  }),
  tv('day-tally', async (ctx) => {
    await ctx.startGame('dayTimer');
      const ids = [await plain(ctx, 0), await plain(ctx, 1), await plain(ctx, 2)];
    await vote(ctx, 'accusation', ids, [6, 3, 1]);
    await ctx.god('postTally');
    const page = await tvOf(ctx);
    await page.waitForSelector('[data-tally]');
    return page;
  }),
  tv('day-outcome', async (ctx) => {
    await ctx.startGame('dayTimer');
      const ids = [await plain(ctx, 0)];
    await vote(ctx, 'accusation', ids);
    await ctx.god('postTally');
    await ctx.god('applyVote');
    const page = await tvOf(ctx);
    await page.waitForSelector('[data-outcome]');
    return page;
  }),
  // S18 fix round 1: the elimination moment, after a vote that puts a player out.
  tv('day-eliminated', async (ctx) => {
    await ctx.startGame('dayTimer');
    const ids = [await plain(ctx, 0)];
    await vote(ctx, 'accusation', ids);
    await ctx.god('applyVote');
    await vote(ctx, 'elimination', ids);
    await ctx.god('applyVote');
    const page = await tvOf(ctx);
    await page.waitForSelector('[data-outcome][data-kind="eliminated"]');
    return page;
  }),
  tv('midday', async (ctx) => {
    await ctx.startGame('dayTimer');
      const ids = [await plain(ctx, 0), await plain(ctx, 1)];
    await vote(ctx, 'accusation', ids);
    await ctx.god('applyVote');
    await ctx.god('callMayor', { choice: 'pass' }).catch(() => undefined);
    await vote(ctx, 'elimination', ids, [2, 1]);
    const page = await tvOf(ctx);
    await page.waitForSelector('[data-screen="midday"]');
    return page;
  }),
  tv('lottery', async (ctx) => {
    await lottery(ctx);
    const page = await tvOf(ctx);
    await page.waitForSelector('[data-lottery]');
    return page;
  }),
  tv('lottery-flipped', async (ctx) => {
    const ids = await lottery(ctx);
    await ctx.god('pickLottery', { playerId: ids[0], card: 1 });
    const page = await tvOf(ctx);
    await page.waitForSelector('[data-lottery] [data-card="1"]:is([data-red],[data-safe])');
    await page.waitForTimeout(600);
    return page;
  }),
  tv('card', async (ctx) => {
    await published(ctx);
    const page = await tvOf(ctx);
    await page.waitForSelector('[data-published-card]');
    return page;
  }),
  tv('end', async (ctx) => {
    await ctx.startGame('end');
    const page = await tvOf(ctx);
    await page.waitForSelector('[data-screen="end"]');
    // The scene takes 4 s to finish.
    await page.waitForTimeout(3600);
    return page;
  }),
];
