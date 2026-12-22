// S25 over a real server with a temporary DATA_DIR, every frame recorded: paper cards, God records the last-move card.
// Before publishing only the drawer's phone (and God) may hold it; refusals and an undo tell nobody else.
import { afterEach, expect, test } from 'vitest';
import { CARD_IDS, cardsLeft, todaysDraw, type RoleId } from '../../src/engine/index.ts';
import { NAMES, seeded } from '../fixtures/engine.ts';
import { BASE } from '../fixtures/night.ts';
import { client, command, type TestClient } from '../helpers/client.ts';
import { g, outByVote, publishMorning, startTable, viewsOf, walkNight, type Ack, type Table } from '../helpers/game.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { waitFor } from '../helpers/wait.ts';

let srv: TestServer | null = null;
let table: Table | null = null;
afterEach(async () => {
  table?.close();
  await srv?.close();
  table = null;
  srv = null;
});

const seat = (t: Table, i: number) => g(t).seats[i - 1];
const phone = (t: Table, id: string): TestClient => {
  const c = t.phones.get(id);
  if (!c) throw new Error(`no phone of ${id}`);
  return c;
};
/** The raw text of the view frames a socket got since a mark. */
const rawSince = (c: TestClient, from: number) => c.raw.slice(from).filter((_, i) => c.frames[from + i].frame === 'view');
/** View frames that hold a card id or a `card` key. */
const withCard = (raw: string[]) => raw.filter((x) => x.includes('"card"') || CARD_IDS.some((id) => x.includes(id)));
const marks = (t: Table) => new Map([t.screen, ...t.phones.values()].map((c) => [c, c.frames.length]));

/** Ten phones (BASE by seat with paper cards), day 1, seat 10 voted out; nothing drawn. */
async function outOnDayOne(patch: Record<string, unknown> = {}): Promise<{ t: Table; out: string }> {
  srv = await startTestServer({ room: 'game', random: seeded(5) });
  const t = (table = await startTable(srv));
  await t.step('createGame', { theme: 'b' });
  for (let i = 0; i < BASE.length; i++) await t.join(NAMES[i]);
  const settings = { roleList: BASE.filter((r: RoleId) => r !== 'simpleCitizen'), dealing: 'manual', ...patch };
  await t.step('changeSettings', { patch: settings });
  await t.step('setSeats', { order: g(t).players.map((p) => p.id) });
  await t.step('confirmSetup');
  await t.step('deal');
  await t.step('startNight');
  if (settings.dealing === 'manual') {
    for (const [i, roleId] of BASE.entries()) if (roleId !== 'simpleCitizen') await t.step('registerRole', { playerId: seat(t, i + 1), roleId });
  }
  await walkNight(t, {}, false);
  await t.step('startDay', { startSeat: 1 });
  const out = seat(t, 10);
  await outByVote(t, out);
  return { t, out };
}

test('[A4] drawCard takes a known card id or none; an unknown card or an extra key is refused badCommand', async () => {
  const { t, out } = await outOnDayOne();
  for (const payload of [
    { playerId: out, card: 'sunset' },
    { playerId: out, card: null },
    { playerId: out, card: 1 },
    { playerId: out, card: 'greenPath', extra: 1 },
    { playerId: out, cards: ['greenPath'] },
    // None is a valid message, but paper cards need one (the engine refuses it).
    { playerId: out },
  ]) {
    expect((await t.attempt('drawCard', payload)).refused, JSON.stringify(payload)).toEqual({ key: 'badCommand' });
  }
  expect(todaysDraw(g(t))).toBeUndefined();
  await t.step('drawCard', { playerId: out, card: 'greenPath' });
  expect(todaysDraw(g(t))).toMatchObject({ playerId: out, card: 'greenPath' });
  // Automatic dealing: none is taken and the app draws.
  t.close();
  await srv?.close();
  const auto = await outOnDayOne({ dealing: 'auto' });
  await auto.t.step('drawCard', { playerId: auto.out });
  expect(todaysDraw(g(auto.t))?.card).toBe(g(auto.t).deck[0]);
});

test("[SECRECY:player] manual dealing: a recorded card reaches only the drawer's phone before publishing; no other phone frame holds the card or its id", async () => {
  const { t, out } = await outOnDayOne();
  // Nothing about any card on any phone before the record.
  for (const [id, c] of t.phones) expect(withCard(rawSince(c, 0)), id).toEqual([]);
  const from = marks(t);
  await t.step('drawCard', { playerId: out, card: 'redCarpet' });
  await t.step('setCardChoice', { choice: { target: seat(t, 9) } });
  expect(phone(t, out).lastView()?.view.card).toEqual({ card: 'redCarpet', published: false });
  for (const [id, c] of t.phones) if (id !== out) expect(withCard(rawSince(c, from.get(c) ?? 0)), id).toEqual([]);
  // The drawer's phone holds this card only, and not the choice.
  for (const v of viewsOf(phone(t, out), from.get(phone(t, out)))) if (v.card) expect(v.card).toEqual({ card: 'redCarpet', published: false });
  expect(t.problems.player).toEqual([]);
  await t.step('publishCard');
  expect(phone(t, out).lastView()?.view.card).toEqual({ card: 'redCarpet', published: true });
  expect(t.problems.player).toEqual([]);
});

test('[SECRECY:public] manual dealing: no public frame holds a recorded card before God publishes it, and undoing the record sends the laptop nothing about it', async () => {
  const { t, out } = await outOnDayOne();
  await t.step('drawCard', { playerId: out, card: 'redCarpet' });
  expect(withCard(rawSince(t.screen, 0))).toEqual([]);
  // A wrong tap taken back.
  const from = t.screen.frames.length;
  await t.step('undo');
  expect(todaysDraw(g(t))).toBeUndefined();
  expect(phone(t, out).lastView()?.view).not.toHaveProperty('card');
  expect(withCard(rawSince(t.screen, from))).toEqual([]);
  await t.step('drawCard', { playerId: out, card: 'greenPath' });
  await t.step('setCardChoice', { choice: { target: seat(t, 9) } });
  expect(withCard(rawSince(t.screen, 0))).toEqual([]);
  await t.step('publishCard');
  expect(t.screen.lastView()?.view.card).toBe('greenPath');
  // The card taken back never reached the laptop.
  expect(t.screen.raw.some((x) => x.includes('redCarpet'))).toBe(false);
  expect(t.problems.public).toEqual([]);
});

test('[SECRECY:player] a refused record (switched off, already recorded, named in an automatic game, or sent by a phone) sends no phone a new frame with a card', async () => {
  const { t, out } = await outOnDayOne({ cards: ['greenPath', 'finalShot'] });
  const quiet = async (table: Table, label: string, send: () => Promise<Ack>, key: string) => {
    const from = marks(table);
    expect((await send()).refused, label).toEqual({ key });
    await table.barrier();
    for (const [c, n] of from) expect(rawSince(c, n), label).toEqual([]);
  };
  const fromPhone = async (c: TestClient) => {
    const frame = command('drawCard', String(t.godView().step), { playerId: out, card: 'greenPath' });
    const from = c.frames.length;
    c.send(frame);
    return (await c.next((f) => f.frame === 'ack' && f.id === frame.id, from)) as unknown as Ack;
  };
  await quiet(t, 'switched off', () => t.attempt('drawCard', { playerId: out, card: 'redCarpet' }), 'cardNotOffered');
  await quiet(t, "the drawer's phone", () => fromPhone(phone(t, out)), 'notAllowed');
  await quiet(t, 'another phone', () => fromPhone(phone(t, seat(t, 1))), 'notAllowed');
  expect(todaysDraw(g(t))).toBeUndefined();
  // Recorded on day 1, tried again on day 2.
  await t.step('drawCard', { playerId: out, card: 'greenPath' });
  await t.step('setCardChoice', { choice: { target: seat(t, 9) } });
  await t.step('publishCard');
  await t.step('callNight');
  await walkNight(t);
  await publishMorning(t);
  await t.step('startDay', { startSeat: 1 });
  const second = seat(t, 8);
  await outByVote(t, second);
  await quiet(t, 'already recorded', () => t.attempt('drawCard', { playerId: second, card: 'greenPath' }), 'cardNotOffered');
  expect(t.problems).toEqual({ player: [], public: [] });
  t.close();
  await srv?.close();
  const auto = await outOnDayOne({ dealing: 'auto' });
  await quiet(auto.t, 'automatic', () => auto.t.attempt('drawCard', { playerId: auto.out, card: 'greenPath' }), 'badCommand');
  expect(todaysDraw(g(auto.t))).toBeUndefined();
});

test("[R16] manual dealing: after a server restart the recorded card is still on the drawer's phone and is not offered again", async () => {
  const { t, out } = await outOnDayOne();
  await t.step('drawCard', { playerId: out, card: 'redCarpet' });
  const { godToken } = t;
  const token = t.tokens.get(out);
  t.close();
  await srv?.restart();
  const wsUrl = srv?.wsUrl as string;
  const god = client(wsUrl, 'god', { token: godToken });
  const again = client(wsUrl, 'player', { token });
  const screen = client(wsUrl, 'screen');
  try {
    const view = await waitFor(() => god.views().find((v) => v.view.game)?.view, 3000, 'God game view');
    const game = view.game as ReturnType<typeof g>;
    expect(todaysDraw(game)).toEqual({ day: 1, playerId: out, card: 'redCarpet', published: false });
    expect(cardsLeft(game)).toEqual(CARD_IDS.filter((c) => c !== 'redCarpet'));
    expect((await again.nextView()).view.card).toEqual({ card: 'redCarpet', published: false });
    expect(withCard([JSON.stringify((await screen.nextView()).view)])).toEqual([]);
  } finally {
    for (const c of [god, again, screen]) c.close();
  }
});
