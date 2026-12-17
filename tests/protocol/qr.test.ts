import { afterEach, expect, test } from 'vitest';
import { qrSvg, qrTerminal } from '../../src/server/qr.ts';

const saved = { fetch: globalThis.fetch, WebSocket: globalThis.WebSocket };
afterEach(() => {
  globalThis.fetch = saved.fetch;
  globalThis.WebSocket = saved.WebSocket;
});

test('[A6] qrcode renders terminal text and SVG offline', async () => {
  const calls: string[] = [];
  globalThis.fetch = (() => {
    calls.push('fetch');
    throw new Error('network used');
  }) as typeof fetch;
  globalThis.WebSocket = function NoSocket() {
    calls.push('WebSocket');
    throw new Error('network used');
  } as unknown as typeof WebSocket;
  const url = `http://192.168.2.100:8080/god#pair=123456`;
  const text = await qrTerminal(url);
  expect(text.split('\n').filter((l) => l.trim()).length).toBeGreaterThan(10);
  const svg = await qrSvg(url);
  expect(svg.startsWith('<svg')).toBe(true);
  expect(svg).toContain('<path');
  expect(calls).toEqual([]);
  // Same input, same output: no hidden state.
  expect(await qrTerminal(url)).toBe(text);
});
