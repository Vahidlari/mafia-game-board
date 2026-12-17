import { afterEach, expect, test } from 'vitest';
import { client, command, pairGod } from '../helpers/client.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { waitFor } from '../helpers/wait.ts';
import { createTimerService } from '../../src/server/timers/timers.ts';

let srv: TestServer | null = null;
afterEach(async () => {
  await srv?.close();
  srv = null;
});

test('[A5] restart keeps God and player tokens', async () => {
  srv = await startTestServer();
  const { god, token: godToken } = await pairGod(srv.wsUrl, srv.lastCode());
  god.close();
  const playerToken = srv.issuePlayerToken('p7');
  await srv.restart();
  const god2 = client(srv.wsUrl, 'god', { token: godToken });
  expect((await god2.nextView()).view).toMatchObject({ kind: 'netcheck', audience: 'god' });
  const phone = client(srv.wsUrl, 'screen', { token: playerToken });
  expect((await phone.nextView()).view).toMatchObject({ kind: 'netcheck', audience: 'player' });
  expect(god2.frames.some((f) => f.frame === 'session')).toBe(false);
  god2.close();
  phone.close();
});

test('[A5] restart resumes the demo timer', async () => {
  const clock = { t: 1_800_000_000_000 };
  srv = await startTestServer({ now: () => clock.t });
  const { god, token } = await pairGod(srv.wsUrl, srv.lastCode());
  const start = command('start', 'run:0');
  god.send(start);
  await god.next((f) => f.frame === 'ack' && f.id === start.id);
  const endsAt = clock.t + 60_000;
  god.close();
  await srv.stop();
  clock.t += 20_000;
  await srv.start();
  const god2 = client(srv.wsUrl, 'god', { token });
  const view = (await god2.nextView()).view;
  expect(view).toMatchObject({ step: 'run:1', timer: { durationMs: 60_000, endsAt } });
  expect(view.timer).not.toHaveProperty('ended');
  // The resent start is answered from the stored ack and applied once.
  god2.send(start);
  expect(await god2.next((f) => f.frame === 'ack' && f.id === start.id)).toEqual({ frame: 'ack', id: start.id, ok: true });
  god2.close();
});

test('[A5] timer overdue at restart ends at once', async () => {
  const clock = { t: 1_800_000_000_000 };
  srv = await startTestServer({ now: () => clock.t });
  const { god } = await pairGod(srv.wsUrl, srv.lastCode());
  const start = command('start', 'run:0');
  god.send(start);
  await god.next((f) => f.frame === 'ack' && f.id === start.id);
  const endsAt = clock.t + 60_000;
  god.close();
  await srv.stop();
  clock.t += 61_000;
  await srv.start();
  const screen = client(srv.wsUrl, 'screen');
  await waitFor(() => screen.views().find((v) => (v.view.timer as { ended?: boolean } | null)?.ended === true), 1000);
  expect(screen.lastView()?.view.timer).toEqual({ durationMs: 60_000, endsAt, ended: true });
  screen.close();
});

test('[A5] timer service fires once at endsAt', () => {
  let t = 1000;
  const pending: { fn: () => void; at: number; id: number }[] = [];
  let next = 1;
  const svc = createTimerService({
    now: () => t,
    setTimeout: (fn, ms) => {
      const id = next++;
      pending.push({ fn, at: t + ms, id });
      return id;
    },
    clearTimeout: (id) => {
      const i = pending.findIndex((p) => p.id === id);
      if (i >= 0) pending.splice(i, 1);
    },
  });
  const advance = (ms: number) => {
    t += ms;
    for (const p of [...pending].sort((a, b) => a.at - b.at)) {
      if (p.at <= t) {
        pending.splice(pending.indexOf(p), 1);
        p.fn();
      }
    }
  };
  const fired: string[] = [];
  svc.arm(5000, () => fired.push('a'));
  // Re-arming replaces the previous timeout: at most one is pending.
  svc.arm(6000, () => fired.push('b'));
  expect(pending.length).toBe(1);
  advance(3999);
  expect(fired).toEqual([]);
  advance(1001);
  expect(fired).toEqual(['b']);
  advance(10_000);
  expect(fired).toEqual(['b']);
  // Overdue: fires at once.
  svc.arm(t - 1, () => fired.push('c'));
  expect(fired).toEqual(['b', 'c']);
  // null disarms.
  svc.arm(t + 100, () => fired.push('d'));
  svc.arm(null, () => fired.push('e'));
  advance(1000);
  expect(fired).toEqual(['b', 'c']);
  expect(pending.length).toBe(0);
});
