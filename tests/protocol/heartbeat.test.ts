import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createHeartbeat, type HeartbeatSocket } from '../../src/server/gateway/heartbeat.ts';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const timers = () => ({
  setInterval: (fn: () => void, ms: number) => setInterval(fn, ms),
  clearInterval: (h: unknown) => clearInterval(h as ReturnType<typeof setInterval>),
});

const fakeSocket = (answers: boolean) => {
  const listeners: (() => void)[] = [];
  const s = {
    pings: 0,
    terminated: false,
    ping() {
      s.pings += 1;
      if (answers) for (const fn of listeners) fn();
    },
    terminate() {
      s.terminated = true;
    },
    on(_event: 'pong', fn: () => void) {
      listeners.push(fn);
    },
  };
  return s satisfies HeartbeatSocket;
};

test('[A4] silent socket dropped within 25 s', () => {
  const hb = createHeartbeat(timers());
  const silent = fakeSocket(false);
  const alive = fakeSocket(true);
  hb.track(silent);
  hb.track(alive);
  vi.advanceTimersByTime(10_000);
  expect(silent.pings).toBe(1);
  expect(silent.terminated).toBe(false);
  vi.advanceTimersByTime(15_000);
  expect(silent.terminated).toBe(true);
  vi.advanceTimersByTime(60_000);
  expect(alive.terminated).toBe(false);
  expect(alive.pings).toBe(8);
  expect(silent.pings).toBe(1);
  hb.stop();
});

test('an untracked socket is no longer pinged; stop clears the interval', () => {
  const hb = createHeartbeat(timers());
  const s = fakeSocket(false);
  hb.track(s);
  hb.untrack(s);
  vi.advanceTimersByTime(30_000);
  expect(s.pings).toBe(0);
  hb.stop();
  expect(vi.getTimerCount()).toBe(0);
});
