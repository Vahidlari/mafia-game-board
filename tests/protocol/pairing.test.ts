import { afterEach, expect, test } from 'vitest';
import { client, pairGod } from '../helpers/client.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { readFileSync } from 'node:fs';
import { waitFor } from '../helpers/wait.ts';
import { lanAddress } from '../../src/server/lan.ts';
import { qrTerminal } from '../../src/server/qr.ts';

const strings = JSON.parse(readFileSync(new URL('../../content/terminal.json', import.meta.url), 'utf8')) as Record<
  string,
  string
>;

let srv: TestServer | null = null;
afterEach(async () => {
  await srv?.close();
  srv = null;
});

const wrong = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');

test('[A10] pairing code works once', async () => {
  srv = await startTestServer();
  const code = srv.lastCode();
  const { god, token } = await pairGod(srv.wsUrl, code);
  expect(token.length).toBeGreaterThanOrEqual(32);
  expect(srv.lines).toContain(strings.godPaired);
  const second = client(srv.wsUrl, 'god', { pairCode: code });
  expect((await second.nextView()).view).toEqual({ kind: 'unpaired', status: 'badCode' });
  expect(second.frames.some((f) => f.frame === 'session')).toBe(false);
  god.close();
  second.close();
});

test('[A10] PIN pairs like the QR code', async () => {
  srv = await startTestServer();
  const code = srv.lastCode();
  // The QR printed in the terminal encodes /god#pair=<code> with the same secret as the PIN.
  const host = lanAddress() ?? '127.0.0.1';
  const qr = (await qrTerminal(`http://${host}:${srv.port}/god#pair=${code}`)).split('\n').filter((l) => l.trim());
  const at = srv.lines.indexOf(qr[0]);
  expect(at).toBeGreaterThanOrEqual(0);
  expect(srv.lines.slice(at, at + qr.length)).toEqual(qr);
  // The God page reads the code from the URL and sends it in hello, exactly as a typed PIN.
  const { god, token } = await pairGod(srv.wsUrl, code);
  const again = client(srv.wsUrl, 'god', { token });
  expect((await again.nextView()).view).toMatchObject({ audience: 'god' });
  god.close();
  again.close();
});

test('[A10] pairRequest allowed by a paired God gives a God token', async () => {
  srv = await startTestServer();
  const { god } = await pairGod(srv.wsUrl, srv.lastCode());
  const newcomer = client(srv.wsUrl, 'god');
  expect((await newcomer.nextView()).view).toEqual({ kind: 'unpaired', status: 'idle' });
  newcomer.send({ frame: 'pairRequest' });
  expect((await newcomer.nextView(1)).view).toEqual({ kind: 'unpaired', status: 'pending' });
  const withRequest = await waitFor(() =>
    god.views().find((v) => Array.isArray(v.view.pairRequests) && v.view.pairRequests.length === 1),
  );
  const [request] = withRequest.view.pairRequests as { requestId: string; since: number }[];
  expect(typeof request.since).toBe('number');
  god.send({ frame: 'pairDecision', requestId: request.requestId, allow: true });
  const session = await newcomer.next((f) => f.frame === 'session');
  expect(typeof session.token).toBe('string');
  await waitFor(() => newcomer.views().find((v) => v.view.audience === 'god'));
  // The request is gone from the God view.
  await waitFor(() => god.views().at(-1)?.view.pairRequests instanceof Array && (god.lastView()?.view.pairRequests as unknown[]).length === 0);
  const fresh = client(srv.wsUrl, 'god', { token: String(session.token) });
  expect((await fresh.nextView()).view).toMatchObject({ audience: 'god' });
  for (const c of [god, newcomer, fresh]) c.close();
});

test('[A10] rejected request gets no token', async () => {
  srv = await startTestServer();
  const { god } = await pairGod(srv.wsUrl, srv.lastCode());
  const newcomer = client(srv.wsUrl, 'god');
  await newcomer.nextView();
  newcomer.send({ frame: 'pairRequest' });
  const withRequest = await waitFor(() => god.views().find((v) => (v.view.pairRequests as unknown[]).length === 1));
  const [request] = withRequest.view.pairRequests as { requestId: string }[];
  god.send({ frame: 'pairDecision', requestId: request.requestId, allow: false });
  await waitFor(() => newcomer.views().find((v) => v.view.status === 'rejected'));
  expect(newcomer.frames.some((f) => f.frame === 'session')).toBe(false);
  god.close();
  newcomer.close();
});

test('pair requests vanish when the asking socket closes, and only a God may decide', async () => {
  srv = await startTestServer();
  const { god } = await pairGod(srv.wsUrl, srv.lastCode());
  const newcomer = client(srv.wsUrl, 'god');
  await newcomer.nextView();
  newcomer.send({ frame: 'pairRequest' });
  const withRequest = await waitFor(() => god.views().find((v) => (v.view.pairRequests as unknown[]).length === 1));
  const [request] = withRequest.view.pairRequests as { requestId: string }[];
  // A player cannot approve it.
  const phone = client(srv.wsUrl, 'player');
  await phone.nextView();
  phone.send({ frame: 'pairDecision', requestId: request.requestId, allow: true });
  newcomer.close();
  await waitFor(() => (god.lastView()?.view.pairRequests as unknown[]).length === 0);
  expect(newcomer.frames.some((f) => f.frame === 'session')).toBe(false);
  god.close();
  phone.close();
});

test('[A10] ten wrong codes lock pairing', async () => {
  srv = await startTestServer();
  const code = srv.lastCode();
  for (let i = 1; i <= 10; i++) {
    const c = client(srv.wsUrl, 'god', { pairCode: wrong(code) });
    const status = (await c.nextView()).view.status;
    expect(status).toBe(i < 10 ? 'badCode' : 'locked');
    c.close();
  }
  expect(srv.lines).toContain(strings.codeLocked.replace('{key}', 'g'));
  const right = client(srv.wsUrl, 'god', { pairCode: code });
  expect((await right.nextView()).view).toEqual({ kind: 'unpaired', status: 'locked' });
  expect(right.frames.some((f) => f.frame === 'session')).toBe(false);
  right.close();
  // `g` makes a new code that works.
  await right.closed();
  srv.keys('g');
  const fresh = srv.lastCode();
  expect(fresh).not.toBe(code);
  const { god } = await pairGod(srv.wsUrl, fresh);
  god.close();
});

test('[A10] g key makes a fresh code only when no God is connected', async () => {
  srv = await startTestServer();
  const { god } = await pairGod(srv.wsUrl, srv.lastCode());
  const codesBefore = srv.codes().length;
  srv.keys('g');
  expect(srv.lines).toContain(strings.godStillConnected);
  expect(srv.codes().length).toBe(codesBefore);
  god.close();
  await god.closed();
  const server = srv;
  await waitFor(() => {
    server.keys('g');
    return server.codes().length > codesBefore;
  });
  expect(srv.lines).toContain(strings.newCode);
  const fresh = srv.lastCode();
  const { god: second } = await pairGod(srv.wsUrl, fresh);
  second.close();
});
