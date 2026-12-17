// Records every frame a public and a player socket receive while God pairs (by code, a wrong code, a
// request + allow), presses `g`, and runs the demo timer. None of them may carry a pairing code, a token,
// or the God-only keys.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { client, command, pairGod, type TestClient } from '../helpers/client.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { waitFor } from '../helpers/wait.ts';

let srv: TestServer;
let screen: TestClient;
let phone: TestClient;
let anonPhone: TestClient;
const tokens: string[] = [];

const FORBIDDEN_KEYS = ['pairRequests', 'token', 'step'];

const keysOf = (value: unknown, out = new Set<string>()): Set<string> => {
  if (Array.isArray(value)) for (const v of value) keysOf(v, out);
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      out.add(k);
      keysOf(v, out);
    }
  }
  return out;
};

beforeAll(async () => {
  srv = await startTestServer();
  screen = client(srv.wsUrl, 'screen');
  const playerToken = srv.issuePlayerToken('p1');
  tokens.push(playerToken);
  phone = client(srv.wsUrl, 'player', { token: playerToken });
  anonPhone = client(srv.wsUrl, 'player');
  await screen.nextView();
  await phone.nextView();
  await anonPhone.nextView();

  // A wrong code, then pairing by the right one.
  const code = srv.lastCode();
  const wrongCode = String((Number(code) + 7) % 1_000_000).padStart(6, '0');
  const bad = client(srv.wsUrl, 'god', { pairCode: wrongCode });
  await bad.nextView();
  bad.close();
  const { god, token } = await pairGod(srv.wsUrl, code);
  tokens.push(token);

  // A second device asks; the first allows.
  const second = client(srv.wsUrl, 'god');
  await second.nextView();
  second.send({ frame: 'pairRequest' });
  const withRequest = await waitFor(() => god.views().find((v) => (v.view.pairRequests as unknown[]).length === 1));
  const [request] = withRequest.view.pairRequests as { requestId: string }[];
  god.send({ frame: 'pairDecision', requestId: request.requestId, allow: true });
  const session = await second.next((f) => f.frame === 'session');
  tokens.push(String(session.token));

  // `g` while a God is connected, then after every God left.
  srv.keys('g');
  for (const cmd of [command('start', 'run:0'), command('pause', 'run:1'), command('extend', 'run:1'), command('resume', 'run:1')]) {
    const from = god.frames.length;
    god.send(cmd);
    await god.next((f) => f.frame === 'ack' && f.id === cmd.id, from);
  }
  god.close();
  second.close();
  await god.closed();
  await second.closed();
  await waitFor(() => (screen.lastView()?.view.connected as { god: number }).god === 0);
  const before = srv.codes().length;
  srv.keys('g');
  expect(srv.codes().length).toBe(before + 1);
  // The fresh code pairs a third device; the public and player sockets see only the count change.
  const third = await pairGod(srv.wsUrl, srv.lastCode());
  tokens.push(third.token);
  await waitFor(() => (screen.lastView()?.view.connected as { god: number }).god === 1);
  third.god.close();
  await third.god.closed();
  await waitFor(() => (screen.lastView()?.view.connected as { god: number }).god === 0);
});

afterAll(async () => {
  for (const c of [screen, phone, anonPhone]) c?.close();
  await srv?.close();
});

const check = (c: TestClient) => {
  const codes = srv.codes();
  expect(codes.length).toBeGreaterThanOrEqual(2);
  expect(tokens.length).toBe(4);
  expect(c.raw.length).toBeGreaterThan(3);
  for (const text of c.raw) {
    for (const code of codes) expect(text).not.toMatch(new RegExp(`(?<![0-9])${code}(?![0-9])`));
    for (const token of tokens) expect(text).not.toContain(token);
    const keys = keysOf(JSON.parse(text));
    for (const key of FORBIDDEN_KEYS) expect(keys.has(key), `${key} in ${text.slice(0, 200)}`).toBe(false);
  }
  // It did see the demo timer and the God count change.
  expect(c.views().some((v) => v.view.timer !== null)).toBe(true);
};

test('[SECRECY:public] public frames never hold a pairing code, token or pair request', () => {
  check(screen);
  expect(screen.views().every((v) => v.view.audience === 'public')).toBe(true);
});

test('[SECRECY:player] player frames never hold a pairing code, token or pair request', () => {
  check(phone);
  check(anonPhone);
  expect([...phone.views(), ...anonPhone.views()].every((v) => v.view.audience === 'player')).toBe(true);
});
