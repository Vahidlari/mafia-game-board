// WebSocket protocol pings every 10 s; a socket that has not answered the previous ping is dropped, so a
// silent socket goes within 20 s.

export const HEARTBEAT_MS = 10_000;

export type HeartbeatSocket = {
  ping(): void;
  terminate(): void;
  on(event: 'pong', fn: () => void): unknown;
};

export type HeartbeatDeps = {
  setInterval: (fn: () => void, ms: number) => unknown;
  clearInterval: (handle: unknown) => void;
  intervalMs?: number;
};

export type Heartbeat = {
  track(socket: HeartbeatSocket): void;
  untrack(socket: HeartbeatSocket): void;
  stop(): void;
};

export function createHeartbeat(deps: HeartbeatDeps): Heartbeat {
  const alive = new Map<HeartbeatSocket, boolean>();
  let handle: unknown = null;

  const tick = () => {
    for (const [socket, answered] of [...alive]) {
      if (!answered) {
        alive.delete(socket);
        socket.terminate();
        continue;
      }
      alive.set(socket, false);
      socket.ping();
    }
  };

  return {
    track(socket) {
      alive.set(socket, true);
      socket.on('pong', () => {
        if (alive.has(socket)) alive.set(socket, true);
      });
      handle ??= deps.setInterval(tick, deps.intervalMs ?? HEARTBEAT_MS);
    },
    untrack(socket) {
      alive.delete(socket);
    },
    stop() {
      if (handle !== null) deps.clearInterval(handle);
      handle = null;
      alive.clear();
    },
  };
}
