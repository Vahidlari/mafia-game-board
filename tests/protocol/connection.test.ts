import { afterEach, expect, test } from 'vitest';
import { client, pairGod, rawClient } from '../helpers/client.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { sleep } from '../helpers/wait.ts';

let srv: TestServer | null = null;
afterEach(async () => {
  await srv?.close();
  srv = null;
});

test('[A4] audience: no token on screen gets the public view', async () => {
  srv = await startTestServer();
  const screen = client(srv.wsUrl, 'screen');
  const frame = await screen.nextView();
  expect(frame.v).toBe(1);
  expect(typeof frame.serverNow).toBe('number');
  expect(frame.view).toMatchObject({ kind: 'netcheck', audience: 'public', timer: null });
  expect(String(frame.view.address)).toMatch(new RegExp(`^http://[0-9.]+:${srv.port}/$`));
  expect(String(frame.view.joinQrSvg)).toContain('<svg');
  expect(frame.view).not.toHaveProperty('step');
  expect(frame.view).not.toHaveProperty('pairRequests');
  screen.close();
});

test('[A4] audience: player token gets the player view', async () => {
  srv = await startTestServer();
  const token = srv.issuePlayerToken('p1');
  // The token decides the audience, whatever page the socket came from.
  const phone = client(srv.wsUrl, 'screen', { token });
  const frame = await phone.nextView();
  expect(frame.view).toMatchObject({ kind: 'netcheck', audience: 'player' });
  expect(frame.view).not.toHaveProperty('address');
  expect(frame.view).not.toHaveProperty('pairRequests');
  expect(phone.frames.some((f) => f.frame === 'session')).toBe(false);
  phone.close();
});

test('[A4] audience: God token gets the God view', async () => {
  srv = await startTestServer();
  const { god, token } = await pairGod(srv.wsUrl, srv.lastCode());
  god.close();
  const again = client(srv.wsUrl, 'screen', { token });
  const frame = await again.nextView();
  expect(frame.view).toMatchObject({ kind: 'netcheck', audience: 'god', step: 'run:0', pairRequests: [] });
  again.close();
});

test('[A4] hello with an audience field is refused', async () => {
  srv = await startTestServer();
  const sneaky = rawClient(srv.wsUrl, { frame: 'hello', clientId: 'x', entry: 'screen', audience: 'god' });
  expect(await sneaky.closed()).toBe(4400);
  expect(sneaky.views()).toEqual([]);
});

test('[A4] unknown token is cleared', async () => {
  srv = await startTestServer();
  const phone = client(srv.wsUrl, 'player', { token: 'not-a-real-token' });
  const view = await phone.nextView();
  expect(phone.frames[0]).toEqual({ frame: 'session', token: null });
  expect(view.view).toMatchObject({ kind: 'netcheck', audience: 'player' });
  phone.close();
});

test('first frame other than hello closes the socket with 4400', async () => {
  srv = await startTestServer();
  const c = rawClient(srv.wsUrl, { frame: 'ping', t0: 1 });
  expect(await c.closed()).toBe(4400);
  expect(c.frames).toEqual([]);
  const bad = rawClient(srv.wsUrl, 'not json');
  expect(await bad.closed()).toBe(4400);
});

test('a second hello closes the socket with 4400', async () => {
  srv = await startTestServer();
  const c = client(srv.wsUrl, 'screen');
  await c.nextView();
  c.send({ frame: 'hello', clientId: 'y', entry: 'screen' });
  expect(await c.closed()).toBe(4400);
});

test('an invalid later frame closes the socket with 4400', async () => {
  srv = await startTestServer();
  const c = client(srv.wsUrl, 'screen');
  await c.nextView();
  c.send({ frame: 'ping', t0: 'soon' });
  expect(await c.closed()).toBe(4400);
});

test('player entry without token gets the player view, god entry without token the unpaired view', async () => {
  srv = await startTestServer();
  const phone = client(srv.wsUrl, 'player');
  expect((await phone.nextView()).view).toMatchObject({ kind: 'netcheck', audience: 'player' });
  const godPage = client(srv.wsUrl, 'god');
  expect((await godPage.nextView()).view).toEqual({ kind: 'unpaired', status: 'idle' });
  phone.close();
  godPage.close();
});

test('connected counts reach every audience and views are only sent on change', async () => {
  srv = await startTestServer();
  const screen = client(srv.wsUrl, 'screen');
  await screen.nextView();
  const phone = client(srv.wsUrl, 'player');
  await phone.nextView();
  const second = await screen.nextView(1);
  expect(second.v).toBe(2);
  expect(second.view.connected).toEqual({ god: 0, player: 1, public: 1 });
  // A ping changes nothing: no new view.
  const before = screen.frames.length;
  screen.send({ frame: 'ping', t0: 123 });
  const pong = await screen.next((f) => f.frame === 'pong', before);
  expect(pong.t0).toBe(123);
  await sleep(100);
  expect(screen.views().length).toBe(2);
  screen.close();
  phone.close();
});

test('HTTP: no build gives an empty 404, traversal gives 404, the noBuild line prints once', async () => {
  srv = await startTestServer();
  for (const p of ['/', '/god', '/screen', '/../package.json', '/%2e%2e/package.json']) {
    const res = await fetch(`http://127.0.0.1:${srv.port}${p}`);
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('');
  }
  const noBuild = srv.lines.filter((l) => l === 'npm run build');
  expect(noBuild.length).toBe(1);
});
