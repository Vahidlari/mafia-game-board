// Entry point: `npm run start` / `npm run netcheck`. Binds all interfaces so phones on the Wi-Fi can reach it.
import path from 'node:path';
import { NEW_CODE_KEY, startServer, type RoomName, type RunningServer } from './app.ts';
import { createTerminal } from './terminal.ts';

const out = (line: string) => process.stdout.write(`${line}\n`);

const roomArg = process.argv.find((a) => a.startsWith('--room='))?.slice('--room='.length);
// The game by default; `--room=netcheck` keeps the S1 network check.
const room: RoomName = roomArg === 'netcheck' ? 'netcheck' : 'game';
if (roomArg !== undefined && roomArg !== 'netcheck' && roomArg !== 'game') {
  process.stderr.write(`unknown room: ${roomArg}\n`);
  process.exit(1);
}

const port = Number(process.env.PORT ?? 8080);
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  process.stderr.write(`bad PORT: ${process.env.PORT}\n`);
  process.exit(1);
}

let server: RunningServer;
try {
  server = await startServer({
    port,
    host: '0.0.0.0',
    dataDir: path.resolve(process.env.DATA_DIR ?? 'data'),
    distDir: path.resolve(process.env.DIST_DIR ?? 'dist'),
    now: Date.now,
    keepAwake: true,
    room,
    out,
  });
} catch (e) {
  if ((e as NodeJS.ErrnoException).code !== 'EADDRINUSE') process.stderr.write(`${String(e)}\n`);
  process.exit(1);
}
const running = server;

let stopping = false;
const stop = async () => {
  if (stopping) return;
  stopping = true;
  if (process.stdin.isTTY) process.stdin.setRawMode(false);
  process.stdin.pause();
  await running.close();
  createTerminal(out).line('stopped');
  process.exit(0);
};

process.on('SIGINT', () => void stop());
process.on('SIGTERM', () => void stop());

if (process.stdin.isTTY) {
  process.stdin.setRawMode(true);
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk: string) => {
    for (const ch of chunk) {
      if (ch === '\u0003') void stop();
      else if (ch.toLowerCase() === NEW_CODE_KEY) running.keys(NEW_CODE_KEY);
    }
  });
}
