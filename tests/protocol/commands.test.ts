import { afterEach, expect, test } from 'vitest';
import { client, command, pairGod, type TestClient } from '../helpers/client.ts';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { sleep, waitFor } from '../helpers/wait.ts';

let srv: TestServer | null = null;
afterEach(async () => {
  await srv?.close();
  srv = null;
});

const clock = { t: 1_800_000_000_000 };
const now = () => clock.t;

async function ackOf(c: TestClient, id: string, from = 0) {
  return c.next((f) => f.frame === 'ack' && f.id === id, from);
}

async function send(c: TestClient, frame: ReturnType<typeof command>) {
  const from = c.frames.length;
  c.send(frame);
  return ackOf(c, frame.id, from);
}

test('[A4] duplicate command applied once, same ack twice', async () => {
  srv = await startTestServer({ now });
  const { god } = await pairGod(srv.wsUrl, srv.lastCode());
  expect(await send(god, command('start', 'run:0'))).toMatchObject({ ok: true });
  const started = await waitFor(() => god.views().find((v) => v.view.step === 'run:1'));
  expect(started.view.timer).toEqual({ durationMs: 60_000, endsAt: clock.t + 60_000 });

  const extend = command('extend', 'run:1');
  const first = await send(god, extend);
  expect(first).toEqual({ frame: 'ack', id: extend.id, ok: true });
  await waitFor(() => god.views().find((v) => (v.view.timer as { endsAt: number } | null)?.endsAt === clock.t + 75_000));
  const viewsBefore = god.views().length;
  const second = await send(god, extend);
  expect(second).toEqual(first);
  await sleep(100);
  expect(god.views().length).toBe(viewsBefore);
  expect(god.lastView()?.view.timer).toEqual({ durationMs: 75_000, endsAt: clock.t + 75_000 });
  god.close();
});

test('[A4] stale at refused, nothing changes', async () => {
  srv = await startTestServer({ now });
  const { god } = await pairGod(srv.wsUrl, srv.lastCode());
  const screen = client(srv.wsUrl, 'screen');
  await screen.nextView();
  await send(god, command('start', 'run:0'));
  await waitFor(() => god.views().find((v) => v.view.step === 'run:1'));
  await waitFor(() => screen.views().find((v) => v.view.timer !== null));
  const godViews = god.views().length;
  const screenViews = screen.views().length;
  const godView = god.lastView()?.view;
  // A second God device tapped "pause" while the first one's start was still in flight.
  const stale = command('pause', 'run:0');
  expect(await send(god, stale)).toEqual({ frame: 'ack', id: stale.id, ok: false, refused: { key: 'stale' } });
  await sleep(100);
  expect(god.views().length).toBe(godViews);
  expect(screen.views().length).toBe(screenViews);
  expect(god.lastView()?.view).toEqual(godView);
  god.close();
  screen.close();
});

test('[A4] command from a player is refused', async () => {
  srv = await startTestServer({ now });
  const token = srv.issuePlayerToken('p1');
  const phone = client(srv.wsUrl, 'player', { token });
  await phone.nextView();
  const anon = client(srv.wsUrl, 'player');
  await anon.nextView();
  const screen = client(srv.wsUrl, 'screen');
  await screen.nextView();
  const unpaired = client(srv.wsUrl, 'god');
  await unpaired.nextView();
  for (const c of [phone, anon, screen, unpaired]) {
    const cmd = command('start', 'run:0');
    expect(await send(c, cmd)).toEqual({ frame: 'ack', id: cmd.id, ok: false, refused: { key: 'notAllowed' } });
  }
  await sleep(100);
  expect(screen.lastView()?.view.timer).toBe(null);
  for (const c of [phone, anon, screen, unpaired]) c.close();
});

test('demo timer: pause, resume, extend and refusals', async () => {
  srv = await startTestServer({ now });
  const { god } = await pairGod(srv.wsUrl, srv.lastCode());
  const refusal = async (type: string, at: string) => {
    const ack = await send(god, command(type, at));
    return ack.ok === false ? (ack.refused as { key: string }).key : 'ok';
  };
  expect(await refusal('pause', 'run:0')).toBe('noTimer');
  expect(await refusal('resume', 'run:0')).toBe('noTimer');
  expect(await refusal('extend', 'run:0')).toBe('noTimer');
  expect(await refusal('dance', 'run:0')).toBe('badCommand');
  expect(await send(god, command('start', 'run:0', { seconds: 5 }))).toMatchObject({ refused: { key: 'badCommand' } });
  const t0 = clock.t;
  expect(await refusal('start', 'run:0')).toBe('ok');
  expect(await refusal('start', 'run:1')).toBe('timerRunning');
  expect(await refusal('resume', 'run:1')).toBe('timerRunning');
  clock.t += 10_000;
  expect(await refusal('pause', 'run:1')).toBe('ok');
  await waitFor(() => (god.lastView()?.view.timer as { pausedRemainingMs?: number }).pausedRemainingMs === 50_000);
  expect(await refusal('pause', 'run:1')).toBe('timerPaused');
  expect(await refusal('start', 'run:1')).toBe('timerPaused');
  expect(await refusal('extend', 'run:1')).toBe('ok');
  await waitFor(() => (god.lastView()?.view.timer as { pausedRemainingMs?: number }).pausedRemainingMs === 65_000);
  clock.t += 5_000;
  expect(await refusal('resume', 'run:1')).toBe('ok');
  await waitFor(() => (god.lastView()?.view.timer as { endsAt?: number }).endsAt !== undefined);
  expect(god.lastView()?.view.timer).toEqual({ durationMs: 75_000, endsAt: clock.t + 65_000 });
  expect(t0).toBeLessThan(clock.t);
  god.close();
});
