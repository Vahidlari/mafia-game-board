import { afterEach, expect, test } from 'vitest';
import {
  BACKOFF_MS,
  clockOffset,
  connect,
  remainingMs,
  uuid,
  type Connection,
  type NetEvent,
  type WebSocketLike,
} from '../../src/client/shared/net/index.ts';
import { pairGod } from '../helpers/client.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { sleep, waitFor } from '../helpers/wait.ts';

let srv: TestServer | null = null;
let conn: Connection | null = null;
afterEach(async () => {
  conn?.close();
  conn = null;
  await srv?.close();
  srv = null;
});

const memoryStorage = (init: Record<string, string> = {}) => {
  const map = new Map(Object.entries(init));
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
};

type NetcheckView = {
  kind: string;
  audience?: string;
  step?: string;
  timer: { durationMs: number; endsAt?: number; pausedRemainingMs?: number; ended?: boolean } | null;
};

test('[A4] reconnect backoff 0.5 1 2 3 3 s', async () => {
  srv = await startTestServer();
  const delays: number[] = [];
  conn = connect({
    url: srv.wsUrl,
    entry: 'screen',
    storage: null,
    timers: {
      // Record the delay, then run at once so the test does not wait in real time.
      setTimeout: (fn, ms) => {
        delays.push(ms);
        return setTimeout(fn, 0);
      },
      clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
      setInterval: (fn, ms) => setInterval(fn, ms),
      clearInterval: (h) => clearInterval(h as ReturnType<typeof setInterval>),
    },
  });
  await waitFor(() => conn?.view);
  expect(delays).toEqual([]);
  // The real server goes away: its close drops the socket, then every attempt is refused.
  await srv.stop();
  await waitFor(() => delays.length >= 6, 5000, 'six reconnect delays');
  expect(delays.slice(0, 6)).toEqual([500, 1000, 2000, 3000, 3000, 3000]);
  expect(BACKOFF_MS).toEqual([500, 1000, 2000, 3000]);
  conn.close();
});

test('[A4] fresh full view after reconnect', async () => {
  srv = await startTestServer();
  const events: NetEvent[] = [];
  conn = connect({ url: srv.wsUrl, entry: 'screen', storage: null });
  conn.subscribe((e) => events.push(e));
  await waitFor(() => conn?.view);
  const viewsBefore = events.filter((e) => e.kind === 'view').length;
  await srv.restart();
  await waitFor(() => events.filter((e) => e.kind === 'view').length > viewsBefore, 5000, 'view after reconnect');
  expect(conn.status).toBe('open');
  expect(conn.view).toMatchObject({ kind: 'netcheck', audience: 'public', timer: null });
});

test('[A4] queued God commands resent in order, applied once', async () => {
  const clock = { t: 1_800_000_000_000 };
  srv = await startTestServer({ now: () => clock.t });
  const { god, token } = await pairGod(srv.wsUrl, srv.lastCode());
  god.close();
  const storage = memoryStorage({ 'mafia.token.god': token });

  // A socket that loses acks while `dropAcks` is set, as on a flaky Wi-Fi.
  const flags = { dropAcks: false };
  class LossySocket implements WebSocketLike {
    private inner: WebSocket;
    onopen: ((ev: unknown) => void) | null = null;
    onmessage: ((ev: { data: unknown }) => void) | null = null;
    onclose: ((ev: unknown) => void) | null = null;
    onerror: ((ev: unknown) => void) | null = null;
    constructor(url: string) {
      this.inner = new WebSocket(url);
      this.inner.onopen = (e) => this.onopen?.(e);
      this.inner.onclose = (e) => this.onclose?.(e);
      this.inner.onerror = (e) => this.onerror?.(e);
      this.inner.onmessage = (e) => {
        if (flags.dropAcks && JSON.parse(String(e.data)).frame === 'ack') return;
        this.onmessage?.(e);
      };
    }
    get readyState() {
      return this.inner.readyState;
    }
    send(data: string) {
      this.inner.send(data);
    }
    close(code?: number) {
      this.inner.close(code);
    }
  }

  const acks: string[] = [];
  conn = connect({ url: srv.wsUrl, entry: 'god', storage, WebSocket: LossySocket });
  conn.subscribe((e) => {
    if (e.kind === 'ack') acks.push(`${e.ack.id}:${e.ack.ok ? 'ok' : e.ack.refused.key}`);
  });
  await waitFor(() => (conn?.view as NetcheckView | null)?.audience === 'god');

  flags.dropAcks = true;
  const id1 = conn.command('start', {}, 'run:0');
  await waitFor(() => (conn?.view as NetcheckView).step === 'run:1');
  await sleep(50);
  expect(conn.pending).toBe(1);

  await srv.stop();
  await waitFor(() => conn?.status !== 'open');
  const id2 = conn.command('pause', {}, 'run:1');
  const id3 = conn.command('extend', {}, 'run:1');
  expect(conn.pending).toBe(3);
  flags.dropAcks = false;
  clock.t += 10_000;
  await srv.start();

  await waitFor(() => conn?.pending === 0, 5000, 'queue drained');
  expect(acks).toEqual([`${id1}:ok`, `${id2}:ok`, `${id3}:ok`]);
  await waitFor(() => (conn?.view as NetcheckView).timer?.pausedRemainingMs === 65_000);
  // Applied once: one run, paused with 60 - 10 + 15 s left.
  expect(conn.view).toMatchObject({ step: 'run:1', timer: { durationMs: 75_000, pausedRemainingMs: 65_000 } });
});

test('[A5] clock offset: server 5 s ahead, remaining within 50 ms', async () => {
  srv = await startTestServer({ now: () => Date.now() + 5000 });
  const { god, token } = await pairGod(srv.wsUrl, srv.lastCode());
  god.close();
  conn = connect({ url: srv.wsUrl, entry: 'god', storage: memoryStorage({ 'mafia.token.god': token }) });
  await waitFor(() => (conn?.view as NetcheckView | null)?.audience === 'god');
  conn.command('start', {}, 'run:0');
  await waitFor(() => (conn?.view as NetcheckView).timer?.endsAt);
  await waitFor(() => (conn?.samples ?? 0) >= 5, 3000, 'five clock samples');
  const timer = (conn.view as NetcheckView).timer;
  if (!timer?.endsAt) throw new Error('no running timer');
  const local = Date.now();
  const truth = timer.endsAt - (local + 5000);
  expect(Math.abs(remainingMs(timer, conn.offsetMs, local) - truth)).toBeLessThan(50);
  expect(Math.abs(conn.offsetMs - 5000)).toBeLessThan(50);
});

test('[A5] clockOffset takes the median of the 5 lowest-RTT samples', () => {
  const samples = [
    { offsetMs: 900, rttMs: 400 },
    { offsetMs: 100, rttMs: 10 },
    { offsetMs: 104, rttMs: 12 },
    { offsetMs: -700, rttMs: 300 },
    { offsetMs: 98, rttMs: 11 },
    { offsetMs: 120, rttMs: 15 },
    { offsetMs: 101, rttMs: 14 },
    { offsetMs: 5000, rttMs: 900 },
  ];
  expect(clockOffset(samples)).toBe(101);
  expect(clockOffset([{ offsetMs: 7, rttMs: 1 }])).toBe(7);
  expect(clockOffset([])).toBe(null);
});

test('remainingMs works on running, paused and ended timers', () => {
  expect(remainingMs({ endsAt: 10_000 }, 1000, 4000)).toBe(5000);
  expect(remainingMs({ endsAt: 10_000 }, 0, 20_000)).toBe(0);
  expect(remainingMs({ pausedRemainingMs: 1234 }, 99, 1)).toBe(1234);
  expect(remainingMs({}, 0, 0)).toBe(0);
});

test('uuid makes RFC 4122 v4 ids from random bytes', () => {
  const id = uuid();
  expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(uuid(() => new Uint8Array(16))).toBe('00000000-0000-4000-8000-000000000000');
});

test('a stored token unknown to the server is forgotten; pair(code) stores the new God token', async () => {
  srv = await startTestServer();
  const storage = memoryStorage({ 'mafia.token.god': 'stale-token' });
  conn = connect({ url: srv.wsUrl, entry: 'god', storage });
  await waitFor(() => (conn?.view as { kind?: string } | null)?.kind === 'unpaired');
  expect(storage.map.has('mafia.token.god')).toBe(false);
  conn.pair(srv.lastCode());
  await waitFor(() => (conn?.view as NetcheckView | null)?.audience === 'god');
  expect(storage.map.get('mafia.token.god')).toMatch(/^[\w-]{32,}$/);
});

test('becoming visible with a dead socket reconnects at once', async () => {
  srv = await startTestServer();
  const hook = { visible: (): void => undefined };
  const pending = new Map<number, number>();
  let nextHandle = 1;
  const events: NetEvent[] = [];
  conn = connect({
    url: srv.wsUrl,
    entry: 'screen',
    storage: null,
    // Timeouts never fire here, so only the visible event can bring the socket back.
    timers: {
      setTimeout: (_fn, ms) => {
        pending.set(nextHandle, ms);
        return nextHandle++;
      },
      clearTimeout: (h) => void pending.delete(h as number),
      setInterval: (fn, ms) => setInterval(fn, ms),
      clearInterval: (h) => clearInterval(h as ReturnType<typeof setInterval>),
    },
    onVisible: (fn) => {
      hook.visible = fn;
      return () => undefined;
    },
  });
  conn.subscribe((e) => events.push(e));
  await waitFor(() => conn?.view);
  // Probe on an open socket: a 2 s probe timeout is armed, the pong comes back and clears it.
  hook.visible();
  expect([...pending.values()]).toEqual([2000]);
  await waitFor(() => pending.size === 0, 1000, 'probe cleared by pong');
  expect(conn.status).toBe('open');
  const viewsBefore = events.filter((e) => e.kind === 'view').length;
  await srv.restart();
  await waitFor(() => conn?.status !== 'open');
  await sleep(100);
  expect(events.filter((e) => e.kind === 'view').length).toBe(viewsBefore);
  expect([...pending.values()]).toEqual([500]);
  hook.visible();
  await waitFor(() => events.filter((e) => e.kind === 'view').length > viewsBefore, 2000, 'view after visible');
});
