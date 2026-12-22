// Scripted full games over real sockets (S8): every frame each phone and the public screen receive is recorded and
// checked against God's view after each step (roles, sides, secret keys). The automatic game deals every role and
// plays dizziness, a purchase, an inquiry and the end; the manual game registers roles and plays a right Beautiful
// Mind guess.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { ROLE_IDS, roleOf, type RoleId } from '../../src/engine/index.ts';
import { NAMES, seeded } from '../fixtures/engine.ts';
import { ALL, BASE } from '../fixtures/night.ts';
import { client } from '../helpers/client.ts';
import { byRole, g, mafiaLeave, outByVote, publishMorning, rolesIn, startTable, viewsOf, walkNight, type Table } from '../helpers/game.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';

/** Frames the server sent on its own: everything but the pongs to the test's barrier pings. */
const served = (c: { frames: { frame: string }[] }) => c.frames.filter((f) => f.frame !== 'pong').length;
const specials = (roles: RoleId[]) => roles.filter((r) => r !== 'simpleCitizen');
/** Role ids named outside the published morning items (an inquiry list is public, R28). */
const ownRoles = (view: unknown) => {
  const rest = { ...(view as Record<string, unknown>) };
  delete rest.morning;
  return rolesIn(rest, ROLE_IDS);
};

describe('automatic dealing, every role', () => {
  let srv: TestServer;
  let t: Table;
  /** Each phone's frame count when the deal was acknowledged. */
  const dealtAt = new Map<string, number>();
  let screenDealtAt = 0;
  let endedAt: Map<string, number> = new Map<string, number>();
  let screenEndedAt = 0;
  const night = { phones: new Map<string, number>(), screen: 0, phonesAfter: new Map<string, number>(), screenAfter: 0 };
  let reconnect: { out: Record<string, unknown>; living: Record<string, unknown>; outRole: RoleId; livingRole: RoleId } | null = null;

  beforeAll(async () => {
    srv = await startTestServer({ room: 'game', random: seeded(11) });
    t = await startTable(srv);
    await t.step('createGame', { theme: 'b' });
    for (let i = 0; i < ALL.length; i++) await t.join(NAMES[i]);
    await t.step('changeSettings', { patch: { roleList: specials(ALL), cards: ['dizziness'] } });
    await t.step('setSeats', { order: g(t).players.map((p) => p.id) });
    await t.step('confirmSetup');
    for (const [id, c] of t.phones) dealtAt.set(id, c.frames.length);
    screenDealtAt = t.screen.frames.length;
    await t.step('deal');
    // The introduction night, then day 1.
    await t.step('startNight');
    await walkNight(t, {}, false);
    await t.step('startDay', { startSeat: 1 });
    // Day 1: a Simple citizen is voted out and draws Dizziness.
    const out = byRole(t, 'simpleCitizen', 0);
    await outByVote(t, out);
    await t.step('drawCard', { playerId: out });
    await t.step('publishCard');
    await t.step('callNight');
    // Night 1 (A3): the drawer makes the Doctor dizzy, the mafia shoot, the Psychiatrist silences, the Seller buys the
    // Detective, the Die-hard asks an inquiry.
    for (const [id, c] of t.phones) night.phones.set(id, served(c));
    night.screen = served(t.screen);
    await walkNight(
      t,
      {
        card: byRole(t, 'doctor'),
        mafia: byRole(t, 'simpleCitizen', 1),
        psychiatrist: byRole(t, 'simpleCitizen', 2),
        seller: byRole(t, 'detective'),
        doctor: byRole(t, 'simpleCitizen', 1),
        dieHard: 'use',
      },
      false,
    );
    for (const [id, c] of t.phones) night.phonesAfter.set(id, served(c));
    night.screenAfter = served(t.screen);
    await t.step('confirmNight');
    await publishMorning(t);
    await t.step('startDay', { startSeat: 1 });
    // R34: the player voted out on day 1 reconnects; so does a living one.
    const living = byRole(t, 'doctor');
    const again = async (id: string) => {
      const c = client(srv.wsUrl, 'player', { token: t.tokens.get(id) });
      t.record(c, id);
      await c.nextView();
      await t.barrier();
      const view = c.lastView()?.view ?? {};
      c.close();
      return view;
    };
    reconnect = { out: await again(out), living: await again(living), outRole: roleOf(g(t), out) as RoleId, livingRole: 'doctor' };
    // The end: every mafia player leaves, God taps End game.
    await mafiaLeave(t);
    endedAt = new Map([...t.phones].map(([id, c]) => [id, c.frames.length]));
    screenEndedAt = t.screen.frames.length;
    await t.step('endGame');
  }, 60_000);

  afterAll(async () => {
    t?.close();
    await srv?.close();
  });

  test('[SECRECY:player] automatic dealing, every role, dizziness, purchase, inquiry, end: every phone frame passes the role, side and key checks', () => {
    expect(g(t).players.map((p) => p.role).sort()).toEqual([...ALL].sort());
    expect(g(t).inquiryLists.length).toBe(1);
    expect(g(t).players.some((p) => p.bought)).toBe(true);
    expect(g(t).players.some((p) => p.dizzyUntil)).toBe(true);
    expect([...t.phones.values()].every((c) => c.views().length > 10)).toBe(true);
    expect(t.problems.player).toEqual([]);
  });

  test('[SECRECY:public] automatic dealing, every role, dizziness, purchase, inquiry, end: every public frame passes the checks', () => {
    expect(t.screen.views().length).toBeGreaterThan(10);
    expect(t.problems.public).toEqual([]);
  });

  test("[R31] automatic dealing: each phone's frames hold exactly its own role and the public socket none", () => {
    for (const [id, c] of t.phones) {
      const own = roleOf(g(t), id);
      // Before dealing no role; the first view after it names the own role; nothing before the end names another.
      const beforeDeal = c.frames.slice(0, dealtAt.get(id)).filter((f) => f.frame === 'view');
      for (const f of beforeDeal) expect(rolesIn(f.view, ROLE_IDS), id).toEqual([]);
      const afterDeal = viewsOf(c, dealtAt.get(id));
      expect((afterDeal[0].me as { ownRole?: RoleId }).ownRole, id).toBe(own);
      const untilEnd = c.frames.slice(dealtAt.get(id), endedAt.get(id)).filter((f) => f.frame === 'view');
      for (const f of untilEnd) expect(ownRoles(f.view).every((r) => r === own), id).toBe(true);
    }
    const screenUntilEnd = t.screen.frames.slice(0, screenEndedAt).filter((f) => f.frame === 'view');
    expect(screenUntilEnd.length).toBeGreaterThan(screenDealtAt > 0 ? 3 : 0);
    for (const f of screenUntilEnd) expect(ownRoles(f.view)).toEqual([]);
  });

  test('[A3] during a whole night of God steps no phone gets a frame and the public screen gets only the night scene', () => {
    for (const [id, c] of t.phones) {
      expect(night.phonesAfter.get(id), id).toBe(night.phones.get(id));
      // The night scene itself: the theme, the phase and the night number.
      expect(viewsOf(c, 0).filter((v) => v.phase === 'night').every((v) => Object.keys(v).length === 5)).toBe(true);
    }
    expect(night.screenAfter).toBe(night.screen);
    const nightViews = viewsOf(t.screen, 0).filter((v) => v.phase === 'night');
    expect(nightViews).toContainEqual({ kind: 'game', audience: 'public', theme: 'b', phase: 'night', n: 1, nightNumber: 1 });
  });

  test("[R34] P is eliminated: his reconnect snapshot holds no more roles than a living player's", () => {
    if (!reconnect) throw new Error('no reconnect snapshot');
    expect(reconnect.out.me).toMatchObject({ alive: false, ownRole: reconnect.outRole });
    expect(ownRoles(reconnect.out)).toEqual([reconnect.outRole]);
    expect(ownRoles(reconnect.living)).toEqual([reconnect.livingRole]);
    // Both see the same published morning (the inquiry list, without names).
    expect(reconnect.out.morning).toEqual(reconnect.living.morning);
  });

  test("[R34] God taps End game: the public screen and every phone get every player's role", () => {
    const roles = Object.fromEntries(g(t).players.map((p) => [p.id, roleOf(g(t), p.id)]));
    const check = (v: Record<string, unknown> | undefined) => {
      expect(v?.ended).toEqual({ winner: 'citizen' });
      const roster = v?.roster as { id: string; publicRole?: RoleId }[];
      expect(roster).toHaveLength(ALL.length);
      for (const r of roster) expect(r.publicRole).toBe(roles[r.id]);
    };
    check(t.screen.lastView()?.view);
    for (const c of t.phones.values()) check(c.lastView()?.view);
  });
});

describe('manual dealing with a right Beautiful Mind guess', () => {
  let srv: TestServer;
  let t: Table;
  const seat = (i: number) => g(t).seats[i - 1];
  /** P (seat 5, the Detective): his frames during and after the introduction night. */
  let duringIntro: Record<string, unknown>[] = [];
  let afterIntro: Record<string, unknown> | undefined;

  beforeAll(async () => {
    srv = await startTestServer({ room: 'game', random: seeded(5) });
    t = await startTable(srv);
    await t.step('createGame', { theme: 'a' });
    for (let i = 0; i < BASE.length; i++) await t.join(NAMES[i]);
    await t.step('changeSettings', { patch: { roleList: specials(BASE), dealing: 'manual', cards: ['beautifulMind'] } });
    await t.step('setSeats', { order: g(t).players.map((p) => p.id) });
    await t.step('confirmSetup');
    await t.step('deal');
    await t.step('startNight');
    const p = t.phones.get(seat(5));
    if (!p) throw new Error('no phone on seat 5');
    const from = p.frames.length;
    // God registers each special role on its seat (BASE order), then walks the introduction night.
    for (const [i, role] of BASE.entries()) if (role !== 'simpleCitizen') await t.step('registerRole', { playerId: seat(i + 1), roleId: role });
    await walkNight(t, {}, false);
    duringIntro = viewsOf(p, from);
    await t.step('startDay', { startSeat: 1 });
    afterIntro = p.lastView()?.view;
    // Day 1: seat 10 (a Simple citizen) is voted out, draws Beautiful Mind and rightly names seat 5 as the Detective.
    await outByVote(t, seat(10));
    await t.step('drawCard', { playerId: seat(10), card: 'beautifulMind' });
    await t.step('setCardChoice', { choice: { target: seat(5), role: 'detective' } });
    await t.step('publishCard');
    await mafiaLeave(t);
    await t.step('endGame');
  }, 60_000);

  afterAll(async () => {
    t?.close();
    await srv?.close();
  });

  test('[SECRECY:player] manual dealing with a right Beautiful Mind guess: every phone frame passes the checks', () => {
    expect(g(t).publicRoles).toEqual({ [seat(5)]: 'detective' });
    // Every phone saw the Detective's role once it was public, before the end.
    for (const c of t.phones.values()) {
      const shown = viewsOf(c).find((v) => !v.ended && (v.roster as { publicRole?: string }[] | undefined)?.some((r) => r.publicRole === 'detective'));
      expect(shown).toBeDefined();
    }
    expect(t.problems.player).toEqual([]);
  });

  test('[SECRECY:public] manual dealing with a right Beautiful Mind guess: every public frame passes the checks', () => {
    const shown = viewsOf(t.screen).find((v) => !v.ended && (v.roster as { id: string; publicRole?: string }[] | undefined)?.some((r) => r.publicRole === 'detective' && r.id === seat(5)));
    expect(shown).toBeDefined();
    expect(t.problems.public).toEqual([]);
  });

  test('[R31] manual registration complete: P\'s phone shows the role God registered once the introduction night ends', () => {
    expect(duringIntro.every((v) => !('me' in v))).toBe(true);
    expect((afterIntro?.me as { ownRole?: RoleId }).ownRole).toBe('detective');
  });
});

test('[R3] with the hint, God taps End game: no card is drawn and the public screen shows the end', async () => {
  const srv = await startTestServer({ room: 'game', random: seeded(3) });
  const t = await startTable(srv);
  try {
    // 3 mafia, 4 citizens, phoneless players added by God; the deck holds a card.
    const roles: RoleId[] = ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective', 'simpleCitizen', 'simpleCitizen'];
    await t.step('createGame', { theme: 'c' });
    for (let i = 0; i < roles.length; i++) await t.step('addPlayer', { newProfile: { name: NAMES[i], avatar: null } });
    await t.step('changeSettings', { patch: { roleList: specials(roles), dealing: 'manual', cards: ['greenPath'] } });
    await t.step('setSeats', { order: g(t).players.map((p) => p.id) });
    await t.step('confirmSetup');
    await t.step('deal');
    await t.step('startNight');
    for (const [i, role] of roles.entries()) if (role !== 'simpleCitizen') await t.step('registerRole', { playerId: g(t).seats[i], roleId: role });
    await walkNight(t, {}, false);
    await t.step('startDay', { startSeat: 1 });
    await outByVote(t, g(t).seats[6]);
    expect(g(t).winHint).toBe('mafia');
    expect(t.screen.lastView()?.view).not.toHaveProperty('ended');
    await t.step('endGame');
    expect(g(t).lastMoves).toEqual([]);
    expect(t.screen.lastView()?.view.ended).toEqual({ winner: 'mafia' });
    expect((await t.attempt('drawCard', { playerId: g(t).seats[6] })).refused?.key).toBe('gameOver');
    expect(t.problems.public).toEqual([]);
  } finally {
    t.close();
    await srv.close();
  }
});
