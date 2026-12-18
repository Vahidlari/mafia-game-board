// Joining, claims, profiles, avatars and the last theme (S8, UX8, UX13) over real sockets and HTTP.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { NAMES, seeded } from '../fixtures/engine.ts';
import { client, uuid, type TestClient } from '../helpers/client.ts';
import { g, startTable, type Ack, type Table } from '../helpers/game.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';

let srv: TestServer | null = null;
let table: Table | null = null;
const extra: TestClient[] = [];
afterEach(async () => {
  for (const c of extra) c.close();
  extra.length = 0;
  table?.close();
  table = null;
  await srv?.close();
  srv = null;
});

const PROFILES = {
  'profiles.json': {
    profiles: [
      { profileId: 'pr-old1', name: NAMES[10], avatar: 'set:owl' },
      { profileId: 'pr-old2', name: NAMES[11], avatar: null },
    ],
  },
};

async function setup(files: Record<string, unknown> = PROFILES) {
  srv = await startTestServer({ room: 'game', random: seeded(4), files });
  table = await startTable(srv);
  return { s: srv, t: table };
}

/** A phone that sends one join frame; returns its ack and the session token, if any. */
async function joinWith(s: TestServer, t: Table, req: Record<string, unknown>, phone?: TestClient, owner?: string) {
  const c = phone ?? client(s.wsUrl, 'player');
  if (!phone) {
    extra.push(c);
    t.record(c, null);
    await c.nextView();
  }
  // The player id it will claim, when known: its frames are checked as his.
  if (owner) t.setOwner(c, owner);
  const id = uuid();
  const from = c.frames.length;
  c.send({ frame: 'join', id, ...req });
  const ack = (await c.next((f) => f.frame === 'ack' && f.id === id, from)) as unknown as Ack;
  await t.barrier();
  const session = c.frames.slice(from).find((f) => f.frame === 'session');
  return { c, ack, token: typeof session?.token === 'string' ? session.token : null };
}

const joinView = (c: TestClient) => c.lastView()?.view as { kind: string; game: string; profiles: { profileId: string; name: string; claimed: boolean }[] };

test('[UX8] a phone joins with a free profile or a new one; a claimed profile is refused', async () => {
  const { s, t } = await setup();
  await t.step('createGame', { theme: 'b' });
  const a = await joinWith(s, t, { newProfile: { name: NAMES[0], avatar: 'set:fox' } });
  expect(a.ack).toMatchObject({ ok: true });
  expect(a.token).toEqual(expect.any(String));
  expect(a.c.lastView()?.view).toMatchObject({ kind: 'game', audience: 'player', me: { name: NAMES[0], avatar: 'set:fox' } });
  const sara = g(t).players[0];
  expect(t.godView().claimed).toEqual([sara.id]);
  // The profile list on a fresh phone: the new profile is claimed, the saved ones are free.
  const b = await joinWith(s, t, { profileId: sara.profileId });
  expect(b.ack.refused).toEqual({ key: 'profileClaimed' });
  expect(b.token).toBeNull();
  expect(joinView(b.c)).toMatchObject({ kind: 'join', game: 'lobby' });
  expect(joinView(b.c).profiles.map((p) => [p.name, p.claimed])).toEqual(
    expect.arrayContaining([
      [NAMES[0], true],
      [NAMES[10], false],
    ]),
  );
  const c = await joinWith(s, t, { profileId: 'pr-old1' }, b.c);
  expect(c.ack).toMatchObject({ ok: true });
  expect(g(t).players.map((p) => p.name)).toEqual([NAMES[0], NAMES[10]]);
  expect(g(t).players[1]).toMatchObject({ profileId: 'pr-old1', avatar: 'set:owl' });
  // A phone already in the game cannot join again; an unknown profile is refused.
  expect((await joinWith(s, t, { profileId: 'pr-old2' }, a.c)).ack.refused).toEqual({ key: 'alreadyJoined' });
  expect((await joinWith(s, t, { profileId: 'pr-nope' })).ack.refused).toEqual({ key: 'unknownProfile' });
  expect((await joinWith(s, t, { newProfile: { name: 'x'.repeat(13), avatar: null } })).ack.refused).toEqual({ key: 'badName' });
  // God and the public screen cannot join.
  const id = uuid();
  t.screen.send({ frame: 'join', id, profileId: 'pr-old2' });
  expect(await t.screen.next((f) => f.frame === 'ack' && f.id === id)).toMatchObject({ ok: false, refused: { key: 'notAllowed' } });
  expect(t.problems.player).toEqual([]);
});

test('[UX8] a duplicate name in one game is refused nameTaken', async () => {
  const { s, t } = await setup();
  await t.step('createGame', { theme: 'b' });
  await t.join(NAMES[0]);
  const dup = await joinWith(s, t, { newProfile: { name: ` ${NAMES[0]} `, avatar: null } });
  expect(dup.ack.refused).toEqual({ key: 'nameTaken' });
  expect(g(t).players).toHaveLength(1);
  // The refused profile was not kept.
  expect(joinView(dup.c).profiles.filter((p) => p.name === NAMES[0])).toHaveLength(1);
  // God adding the same name is refused too.
  expect((await t.attempt('addPlayer', { newProfile: { name: NAMES[0], avatar: null } })).refused).toEqual({ key: 'nameTaken' });
});

test('[UX8] after dealing only unclaimed players of the game can be claimed', async () => {
  const { s, t } = await setup();
  await t.step('createGame', { theme: 'b' });
  for (let i = 0; i < 5; i++) await t.join(NAMES[i]);
  await t.step('addPlayer', { newProfile: { name: NAMES[5], avatar: null } });
  const phoneless = g(t).players[5];
  expect(phoneless.hasPhone).toBe(false);
  await t.step('changeSettings', { patch: { roleList: ['godfather'], cards: [] } });
  await t.step('setSeats', { order: g(t).players.map((p) => p.id) });
  await t.step('confirmSetup');
  await t.step('deal');
  expect((await joinWith(s, t, { newProfile: { name: 'Guest', avatar: null } })).ack.refused).toEqual({ key: 'joinClosed' });
  expect((await joinWith(s, t, { profileId: 'pr-old1' })).ack.refused).toEqual({ key: 'joinClosed' });
  expect((await joinWith(s, t, { profileId: g(t).players[0].profileId })).ack.refused).toEqual({ key: 'profileClaimed' });
  const late = await joinWith(s, t, { profileId: phoneless.profileId }, undefined, phoneless.id);
  expect(late.ack).toMatchObject({ ok: true });
  expect(late.c.lastView()?.view).toMatchObject({ me: { id: phoneless.id, ownRole: g(t).players[5].role } });
  // The join view after dealing lists only this game's players.
  const other = await joinWith(s, t, { profileId: 'pr-old2' });
  expect(joinView(other.c)).toMatchObject({ kind: 'join', game: 'running' });
  expect(joinView(other.c).profiles.map((p) => p.profileId).sort()).toEqual(g(t).players.map((p) => p.profileId).sort());
  expect(joinView(other.c).profiles.every((p) => p.claimed)).toBe(true);
  expect(t.problems.player).toEqual([]);
});

test('[UX8] releasing a claim sends that phone back to the join view', async () => {
  const { s, t } = await setup();
  await t.step('createGame', { theme: 'b' });
  const id = await t.join(NAMES[0]);
  const phone = t.phones.get(id) as TestClient;
  const from = phone.frames.length;
  await t.step('releaseClaim', { playerId: id });
  expect(phone.frames.slice(from)).toContainEqual({ frame: 'session', token: null });
  expect(joinView(phone)).toMatchObject({ kind: 'join', game: 'lobby' });
  expect(t.godView().claimed).toEqual([]);
  // The old token no longer binds; the profile is free to claim again.
  const again = client(s.wsUrl, 'player', { token: t.tokens.get(id) });
  extra.push(again);
  expect((await again.nextView()).view).toMatchObject({ kind: 'join' });
  t.setOwner(phone, null);
  const back = await joinWith(s, t, { profileId: g(t).players[0].profileId }, phone);
  expect(back.ack).toMatchObject({ ok: true });
  expect(t.godView().claimed).toEqual([id]);
});

test('[UX8] God adds a phoneless player, edits a profile, and cannot delete one in the game', async () => {
  const { t } = await setup();
  await t.step('createGame', { theme: 'b' });
  await t.step('addPlayer', { newProfile: { name: NAMES[0], avatar: 'set:cat' } });
  await t.step('addPlayer', { profileId: 'pr-old1' });
  expect(g(t).players.map((p) => [p.name, p.hasPhone])).toEqual([
    [NAMES[0], false],
    [NAMES[10], false],
  ]);
  expect((await t.attempt('addPlayer', { profileId: 'pr-old1' })).refused).toEqual({ key: 'profileInGame' });
  await t.step('editProfile', { profileId: 'pr-old2', name: NAMES[12], avatar: 'set:owl' });
  const profiles = t.godView().profiles as { profileId: string; name: string; avatar: string | null }[];
  expect(profiles.find((p) => p.profileId === 'pr-old2')).toEqual({ profileId: 'pr-old2', name: NAMES[12], avatar: 'set:owl' });
  expect((await t.attempt('editProfile', { profileId: 'pr-old2', name: '' })).refused).toEqual({ key: 'badName' });
  expect((await t.attempt('deleteProfile', { profileId: 'pr-old1' })).refused).toEqual({ key: 'profileInGame' });
  await t.step('deleteProfile', { profileId: 'pr-old2' });
  expect((t.godView().profiles as { profileId: string }[]).map((p) => p.profileId)).not.toContain('pr-old2');
  expect((await t.attempt('deleteProfile', { profileId: 'pr-old2' })).refused).toEqual({ key: 'unknownProfile' });
});

const JPEG = (n: number) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(n - 4, 7)]);
const WEBP = (n: number) => Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4, 1), Buffer.from('WEBP'), Buffer.alloc(n - 12, 9)]);
const PNG = (n: number) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(n - 8, 3)]);

async function upload(port: number, body: Buffer, token: string | null, profile?: string) {
  const url = `http://127.0.0.1:${port}/api/avatar${profile ? `?profile=${profile}` : ''}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: new Uint8Array(body),
  });
  return { status: res.status, json: (await res.json()) as { ok: boolean; avatar?: string; key?: string } };
}

test('[UX8] avatar upload: JPEG and WebP under 300 KB are stored; over 300 KB, PNG bytes named .jpg, or no token are refused', async () => {
  const { s, t } = await setup();
  await t.step('createGame', { theme: 'b' });
  const id = await t.join(NAMES[0]);
  const me = g(t).players[0];
  // A player uploads a JPEG for himself; it reaches the game.
  const jpeg = JPEG(200 * 1024);
  const mine = await upload(s.port, jpeg, t.tokens.get(id) ?? null);
  expect(mine).toEqual({ status: 200, json: { ok: true, avatar: `photo:${me.profileId}-1.jpg` } });
  await t.barrier();
  expect(g(t).players[0].avatar).toBe(`photo:${me.profileId}-1.jpg`);
  const got = await fetch(`http://127.0.0.1:${s.port}/avatars/${me.profileId}-1.jpg`);
  expect(got.status).toBe(200);
  expect(got.headers.get('content-type')).toBe('image/jpeg');
  expect(got.headers.get('cache-control')).toBe('no-cache');
  expect(Buffer.from(await got.arrayBuffer()).equals(jpeg)).toBe(true);
  // God uploads a WebP for a saved profile.
  const webp = await upload(s.port, WEBP(300 * 1024), t.godToken, 'pr-old1');
  expect(webp).toEqual({ status: 200, json: { ok: true, avatar: 'photo:pr-old1-1.webp' } });
  const saved = JSON.parse(readFileSync(path.join(s.dataDir, 'profiles.json'), 'utf8')) as { profiles: { profileId: string; avatar: string }[] };
  expect(saved.profiles.find((p) => p.profileId === 'pr-old1')?.avatar).toBe('photo:pr-old1-1.webp');
  // Refusals.
  expect(await upload(s.port, JPEG(300 * 1024 + 1), t.godToken, 'pr-old1')).toEqual({ status: 413, json: { ok: false, key: 'imageTooBig' } });
  expect(await upload(s.port, PNG(1000), t.godToken, 'pr-old1')).toEqual({ status: 415, json: { ok: false, key: 'badImage' } });
  expect(await upload(s.port, JPEG(1000), null, 'pr-old1')).toEqual({ status: 401, json: { ok: false, key: 'notAllowed' } });
  expect(await upload(s.port, JPEG(1000), 'not-a-token', 'pr-old1')).toEqual({ status: 401, json: { ok: false, key: 'notAllowed' } });
  expect(await upload(s.port, JPEG(1000), t.godToken, 'pr-nope')).toEqual({ status: 404, json: { ok: false, key: 'unknownProfile' } });
  // Strict names only.
  expect((await fetch(`http://127.0.0.1:${s.port}/avatars/..%2Fprofiles.json`)).status).toBe(404);
  expect((await fetch(`http://127.0.0.1:${s.port}/avatars/pr-old1-1.png`)).status).toBe(404);
});

test('[UX13] the last theme is saved in prefs and offered for the next game', async () => {
  const { s, t } = await setup({});
  expect(t.godView().lastTheme).toBe('b');
  await t.step('createGame', { theme: 'c' });
  const prefs = () => JSON.parse(readFileSync(path.join(s.dataDir, 'prefs.json'), 'utf8')) as { lastTheme: string };
  expect(prefs()).toEqual({ lastTheme: 'c' });
  await t.step('changeTheme', { theme: 'a' });
  expect(prefs()).toEqual({ lastTheme: 'a' });
  await t.step('closeGame');
  expect(t.godView()).toMatchObject({ game: null, lastTheme: 'a' });
  // The no-game views take the last theme too.
  expect(t.screen.lastView()?.view).toMatchObject({ theme: 'a', phase: 'none' });
  await s.restart();
  t.close();
  const t2 = (table = await startTable(s));
  expect(t2.godView()).toMatchObject({ game: null, lastTheme: 'a' });
});
