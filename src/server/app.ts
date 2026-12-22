// Starts the HTTP server, the /ws gateway, sessions, the room and its timer, and prints the terminal
// block (the players, shared screen and God addresses, two QR codes, the code). Tests run it in process.
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { createGateway, type Gateway } from './gateway/gateway.ts';
import type { Room } from './gateway/room.ts';
import { createGameRoom, type GameRoom } from './game/room.ts';
import { createAvatarHandler } from './http/avatar.ts';
import { createStaticHandler, type StaticHandler } from './http/static.ts';
import { startKeepAwake, type KeepAwake } from './keepawake.ts';
import { lanAddress } from './lan.ts';
import { createNetcheckRoom } from './netcheck/room.ts';
import { qrSvg, qrTerminal } from './qr.ts';
import { createSessions } from './sessions/sessions.ts';
import { readJson, writeJsonAtomic } from './store/json.ts';
import { createTerminal, type Terminal, type TerminalKey } from './terminal.ts';
import { createTimerService } from './timers/timers.ts';

export type RoomName = 'game' | 'netcheck';

export type ServerOptions = {
  port: number;
  host: string;
  dataDir: string;
  distDir: string;
  now: () => number;
  keepAwake: boolean;
  room: RoomName;
  /** The game room's random source (seeded in tests and shots); Math.random otherwise. */
  random?: () => number;
  out: (line: string) => void;
  /** Overrides the detected LAN address (tests). */
  lanAddress?: string | null;
};

export type RunningServer = {
  port: number;
  close(): Promise<void>;
  /** A key pressed in the terminal: `g` makes a fresh God code when no God is connected. */
  keys(key: string): void;
  /** Player tokens come from `join`; tests and shots use this to open a phone as a fixture's player. */
  issuePlayerToken(playerId: string): string;
};

export const NEW_CODE_KEY = 'g';
export const QUIT_KEYS = 'Ctrl+C';

const listen = (server: Server, port: number, host: string) =>
  new Promise<void>((resolve, reject) => {
    const onError = (e: Error) => reject(e);
    server.once('error', onError);
    server.listen(port, host, () => {
      server.off('error', onError);
      resolve();
    });
  });

function printQr(term: Terminal, url: string) {
  for (const row of qrTerminal(url).split('\n')) if (row.trim()) term.raw(row);
}

function printPairing(term: Terminal, url: string, code: string) {
  term.line('godQr');
  printQr(term, url);
  term.line('godPin');
  term.raw(code);
  term.line('pinOnce');
}

export async function startServer(o: ServerOptions): Promise<RunningServer> {
  const term = createTerminal(o.out);
  const file = (name: string) => path.join(o.dataDir, name);

  const sessions = createSessions({
    load: () => readJson(file('sessions.json')),
    save: (data) => writeJsonAtomic(file('sessions.json'), data),
  });

  let handler: StaticHandler | null = null;
  let avatars: ((req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => boolean) | null = null;
  const http = createServer((req, res) => {
    if (avatars?.(req, res)) return;
    if (handler) return handler(req, res);
    res.writeHead(404, { 'Content-Length': '0' });
    res.end();
  });
  try {
    await listen(http, o.port, o.host);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'EADDRINUSE') term.line('portBusy', { port: String(o.port) });
    throw e;
  }
  const port = (http.address() as AddressInfo).port;

  const lan = o.lanAddress !== undefined ? o.lanAddress : lanAddress();
  const host = lan ?? '127.0.0.1';
  const joinUrl = `http://${host}:${port}/`;
  const pairUrl = (code: string) => `http://${host}:${port}/god#pair=${code}`;

  // The game room's lines wait until the terminal block has started.
  let started = false;
  const roomLines: [TerminalKey, Record<string, string> | undefined][] = [];
  let gameRoom: GameRoom | null = null;
  const room: Room =
    o.room === 'game'
      ? (gameRoom = createGameRoom({
          dataDir: o.dataDir,
          address: joinUrl,
          joinQrSvg: qrSvg(joinUrl),
          random: o.random ?? Math.random,
          sessions,
          line: (key, vars) => (started ? term.line(key, vars) : roomLines.push([key, vars])),
        }))
      : createNetcheckRoom({
          load: () => readJson(file('netcheck.json')),
          save: (data) => writeJsonAtomic(file('netcheck.json'), data),
          address: joinUrl,
          joinQrSvg: qrSvg(joinUrl),
        });

  const timers = createTimerService({
    now: o.now,
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
  });
  let closed = false;
  /** The end the last timeout fired for: if it is still running (the save failed), try again a second later. */
  let lastFired: number | null = null;
  const rearm = (): void => {
    if (closed) return;
    const endsAt = room.runningTimer()?.endsAt ?? null;
    const at = endsAt !== null && endsAt === lastFired ? o.now() + 1000 : endsAt;
    timers.arm(at, () => {
      lastFired = endsAt;
      room.elapse({ now: o.now() });
      gateway.refresh();
      rearm();
    });
  };

  const gateway: Gateway = createGateway({
    room,
    sessions,
    now: o.now,
    onRoomChange: rearm,
    onEvent: (event) => {
      if (event === 'godPaired') term.line('godPaired');
      if (event === 'codeLocked') term.line('codeLocked', { key: NEW_CODE_KEY });
    },
  });
  http.on('upgrade', (req, socket, head) => gateway.handleUpgrade(req, socket, head));
  const game = gameRoom;
  if (game) {
    avatars = createAvatarHandler({
      dir: path.join(o.dataDir, 'avatars'),
      audienceOf: (token) => sessions.audienceOf(token),
      room: game,
      now: o.now,
      onChange: () => {
        gateway.refresh();
        rearm();
      },
    });
  }

  // The terminal block.
  term.line('started');
  started = true;
  if (o.room === 'netcheck') term.line('modeNetcheck');
  for (const [key, vars] of roomLines) term.line(key, vars);
  rearm();
  if (sessions.wasReset) term.line('sessionsReset');
  if (!lan) term.line('noNetwork');
  term.raw('');
  term.line('address');
  term.raw(joinUrl);
  term.line('playersQr');
  printQr(term, joinUrl);
  term.raw('');
  term.line('screenAddress');
  term.raw(`${joinUrl}screen`);
  term.raw('');
  term.line('godAddress');
  term.raw(`${joinUrl}god`);
  const firstCode = sessions.newCode();
  printPairing(term, pairUrl(firstCode), firstCode);
  term.line('newCodeKey', { key: NEW_CODE_KEY });
  term.line('quit', { keys: QUIT_KEYS });

  handler = createStaticHandler({
    distDir: o.distDir,
    onNoBuild: () => {
      term.line('noBuild');
      term.raw('npm run build');
    },
  });

  let keepAwake: KeepAwake | null = null;
  if (o.keepAwake) {
    keepAwake = startKeepAwake((ok) => {
      if (!closed) term.line(ok ? 'keepAwake' : 'keepAwakeFailed');
    });
  }

  return {
    port,
    keys(key) {
      if (key !== NEW_CODE_KEY || closed) return;
      if (gateway.godConnected()) {
        term.line('godStillConnected');
        return;
      }
      const code = sessions.newCode();
      term.line('newCode');
      printPairing(term, pairUrl(code), code);
    },
    issuePlayerToken: (playerId) => sessions.issuePlayerToken(playerId),
    async close() {
      if (closed) return;
      closed = true;
      timers.stop();
      gateway.close();
      keepAwake?.stop();
      http.closeAllConnections();
      await new Promise<void>((resolve) => http.close(() => resolve()));
    },
  };
}
