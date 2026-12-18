import { readFileSync } from 'node:fs';
import { afterEach, expect, test } from 'vitest';
import { startTestServer, type TestServer } from '../helpers/server.ts';
import { lanAddress } from '../../src/server/lan.ts';
import { qrTerminal } from '../../src/server/qr.ts';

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
