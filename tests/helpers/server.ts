// In-process test server: port 0 (or the same port on restart), no keep-awake, a temporary DATA_DIR.
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { startServer, type RoomName, type RunningServer } from '../../src/server/app.ts';

export type TestServer = {
  readonly port: number;
  readonly wsUrl: string;
  readonly dataDir: string;
  /** Every terminal line the server printed, across restarts. */
  readonly lines: string[];
  /** Every 6-digit pairing code printed so far, oldest first. */
  codes(): string[];
  lastCode(): string;
  keys(key: string): void;
  issuePlayerToken(playerId: string): string;
  stop(): Promise<void>;
  start(): Promise<void>;
  restart(): Promise<void>;
  close(): Promise<void>;
};

export type TestServerOptions = {
  now?: () => number;
  /** The room to run; `netcheck` by default (the S1 tests). */
  room?: RoomName;
  /** The server's random source (seeded in tests). */
  random?: () => number;
  /** Data files written before the first start: path under DATA_DIR -> JSON value, or raw text. */
  files?: Record<string, unknown>;
};

export async function startTestServer(opts: TestServerOptions = {}): Promise<TestServer> {
  const tmp = await realTmp();
  const dataDir = await mkdtemp(path.join(tmp, 'mafia-test-'));
  if (!path.resolve(dataDir).startsWith(tmp + path.sep)) throw new Error(`DATA_DIR not under the temp dir: ${dataDir}`);
  const distDir = path.join(dataDir, 'no-dist');
  const lines: string[] = [];
  let running: RunningServer | null = null;
  let port = 0;
  for (const [name, content] of Object.entries(opts.files ?? {})) {
    const file = path.join(dataDir, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, typeof content === 'string' ? content : `${JSON.stringify(content)}\n`);
  }

  const start = async () => {
    running = await startServer({
      port,
      host: '127.0.0.1',
      dataDir,
      distDir,
      now: opts.now ?? Date.now,
      keepAwake: false,
      room: opts.room ?? 'netcheck',
      ...(opts.random ? { random: opts.random } : {}),
      out: (line) => lines.push(...line.split('\n')),
    });
    port = running.port;
  };
  const stop = async () => {
    const r = running;
    running = null;
    await r?.close();
  };
  await start();
  const codes = () => lines.filter((l) => /^\d{6}$/.test(l.trim())).map((l) => l.trim());

  return {
    get port() {
      return port;
    },
    get wsUrl() {
      return `ws://127.0.0.1:${port}/ws`;
    },
    dataDir,
    lines,
    codes,
    lastCode() {
      const all = codes();
      if (!all.length) throw new Error('no pairing code printed');
      return all[all.length - 1];
    },
    keys: (key) => {
      if (!running) throw new Error('server not running');
      running.keys(key);
    },
    issuePlayerToken: (playerId) => {
      if (!running) throw new Error('server not running');
      return running.issuePlayerToken(playerId);
    },
    stop,
    start,
    restart: async () => {
      await stop();
      await start();
    },
    close: async () => {
      await stop();
      await rm(dataDir, { recursive: true, force: true });
    },
  };
}

const realTmp = (): Promise<string> => realpath(os.tmpdir());
