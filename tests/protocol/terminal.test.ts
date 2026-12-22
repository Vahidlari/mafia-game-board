import { mkdtemp, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { lanAddress } from '../../src/server/lan.ts';
import { qrTerminal } from '../../src/server/qr.ts';
import { startServer, type RoomName, type RunningServer } from '../../src/server/app.ts';

const strings = JSON.parse(readFileSync(new URL('../../content/terminal.json', import.meta.url), 'utf8')) as Record<
  string,
  string
>;

let srv: TestServer | null = null;
afterEach(async () => {
  await srv?.close();
  srv = null;
});

const PLACEHOLDER = /\{\w+\}/;

test('[D8] terminal prints address, QR and code with labels from content/terminal.json', async () => {
  srv = await startTestServer();
  const lines = srv.lines;
  const host = lanAddress() ?? '127.0.0.1';
  const at = (text: string) => {
    const i = lines.indexOf(text);
    expect(i, `line not printed: ${text}`).toBeGreaterThanOrEqual(0);
    return i;
  };
  const started = at(strings.started);
  const mode = at(strings.modeNetcheck);
  const address = at(strings.address);
  expect(lines[address + 1]).toBe(`http://${host}:${srv.port}/`);
  const qrLabel = at(strings.godQr);
  const code = srv.lastCode();
  const qr = (await qrTerminal(`http://${host}:${srv.port}/god#pair=${code}`)).split('\n').filter((l) => l.trim());
  expect(lines.slice(qrLabel + 1, qrLabel + 1 + qr.length)).toEqual(qr);
  const pinLabel = at(strings.godPin);
  expect(lines[pinLabel + 1]).toBe(code);
  const once = at(strings.pinOnce);
  const newKey = at(strings.newCodeKey.replace('{key}', 'g'));
  const quit = at(strings.quit.replace('{keys}', 'Ctrl+C'));
  expect(started).toBeLessThan(mode);
  expect(mode).toBeLessThan(address);
  expect(address).toBeLessThan(qrLabel);
  expect(qrLabel).toBeLessThan(pinLabel);
  expect(pinLabel).toBeLessThan(once);
  expect(once).toBeLessThan(newKey);
  expect(newKey).toBeLessThan(quit);
  // No dist/ in the test server: the noBuild line and the build command.
  const noBuild = at(strings.noBuild);
  expect(lines[noBuild + 1]).toBe('npm run build');
  // No placeholder is left unfilled.
  expect(lines.filter((l) => PLACEHOLDER.test(l))).toEqual([]);
});

test('terminal.json holds every planned key, each with English text and no Persian letter', () => {
  const keys = [
    'started',
    'modeNetcheck',
    'address',
    'playersQr',
    'screenAddress',
    'godAddress',
    'godQr',
    'godPin',
    'pinOnce',
    'newCodeKey',
    'newCode',
    'godPaired',
    'godStillConnected',
    'codeLocked',
    'noBuild',
    'noNetwork',
    'portBusy',
    'keepAwake',
    'keepAwakeFailed',
    'sessionsReset',
    'quit',
    'stopped',
    // S8: the game room's lines.
    'gameResumed',
    'gameFileBad',
    'profilesBad',
    'saveFailed',
  ];
  expect(Object.keys(strings).sort()).toEqual([...keys].sort());
  const PERSIAN = /[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]/;
  for (const key of keys) {
    expect(strings[key].trim(), key).not.toBe('');
    expect(strings[key], key).not.toMatch(PERSIAN);
  }
});

test('a busy port prints the portBusy line and fails', async () => {
  srv = await startTestServer();
  const { startServer } = await import('../../src/server/app.ts');
  const out: string[] = [];
  await expect(
    startServer({
      port: srv.port,
      host: '127.0.0.1',
      dataDir: srv.dataDir,
      distDir: srv.dataDir,
      now: Date.now,
      keepAwake: false,
      room: 'netcheck',
      out: (l) => out.push(l),
    }),
  ).rejects.toThrow();
  expect(out).toContain(strings.portBusy.replace('{port}', String(srv.port)));
});

// S28: the terminal lists every address. The server starts directly with a fixed address, so the tests do not depend
// on this Mac's network.
const HOST = '192.168.2.100';
const rows = async (url: string) => (await qrTerminal(url)).split('\n').filter((l) => l.trim());

async function withServer<T>(
  room: RoomName,
  lan: string | null,
  run: (s: { lines: string[]; port: number; running: RunningServer; code: () => string }) => Promise<T>,
): Promise<T> {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'mafia-s28-'));
  const lines: string[] = [];
  const running = await startServer({
    port: 0,
    host: '127.0.0.1',
    dataDir,
    distDir: path.join(dataDir, 'no-dist'),
    now: Date.now,
    keepAwake: false,
    room,
    lanAddress: lan,
    out: (l) => lines.push(...l.split('\n')),
  });
  try {
    const codes = () => lines.filter((l) => /^\d{6}$/.test(l.trim())).map((l) => l.trim());
    return await run({ lines, port: running.port, running, code: () => codes()[codes().length - 1] });
  } finally {
    await running.close();
    await rm(dataDir, { recursive: true, force: true });
  }
}

const quitLine = strings.quit.replace('{keys}', 'Ctrl+C');

async function expectedList(host: string, port: number, code: string): Promise<string[]> {
  return [
    '',
    strings.address,
    `http://${host}:${port}/`,
    strings.playersQr,
    ...(await rows(`http://${host}:${port}/`)),
    '',
    strings.screenAddress,
    `http://${host}:${port}/screen`,
    '',
    strings.godAddress,
    `http://${host}:${port}/god`,
    strings.godQr,
    ...(await rows(`http://${host}:${port}/god#pair=${code}`)),
    strings.godPin,
    code,
    strings.pinOnce,
    strings.newCodeKey.replace('{key}', 'g'),
    quitLine,
  ];
}

const between = (lines: string[], from: string, to: string) => {
  const a = lines.indexOf(from);
  const b = lines.indexOf(to);
  expect(a, `line not printed: ${from}`).toBeGreaterThanOrEqual(0);
  expect(b, `line not printed: ${to}`).toBeGreaterThan(a);
  return lines.slice(a, b + 1);
};

test('[D8] the terminal lists the players, the shared screen and God in order, each address under its own label', async () => {
  await withServer('game', HOST, async ({ lines, port, code }) => {
    const got = between(lines, strings.started, quitLine);
    expect(got).toEqual([strings.started, ...(await expectedList(HOST, port, code()))]);
    expect(lines.filter((l) => PLACEHOLDER.test(l))).toEqual([]);
  });
});

test('[D8] network check mode lists the same addresses after its own line', async () => {
  await withServer('netcheck', HOST, async ({ lines, port, code }) => {
    const got = between(lines, strings.started, quitLine);
    expect(got).toEqual([strings.started, strings.modeNetcheck, ...(await expectedList(HOST, port, code()))]);
    expect(lines.filter((l) => PLACEHOLDER.test(l))).toEqual([]);
  });
});

test('[D8] without a network the same list uses 127.0.0.1, after the noNetwork line', async () => {
  await withServer('game', null, async ({ lines, port, code }) => {
    const got = between(lines, strings.started, quitLine);
    expect(got).toEqual([strings.started, strings.noNetwork, ...(await expectedList('127.0.0.1', port, code()))]);
  });
});

test('[D8] the g key prints only a new God code, not the addresses', async () => {
  await withServer('game', HOST, async ({ lines, port, running, code }) => {
    const before = lines.length;
    running.keys('g');
    const next = code();
    expect(lines.slice(before)).toEqual([
      strings.newCode,
      strings.godQr,
      ...(await rows(`http://${HOST}:${port}/god#pair=${next}`)),
      strings.godPin,
      next,
      strings.pinOnce,
    ]);
  });
});
