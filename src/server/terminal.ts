// Terminal lines for the laptop owner (D8). Labels come from content/terminal.json (English text); each
// label sits on its own line, and the address, QR and code sit on their own lines.
import { readFileSync } from 'node:fs';

export const TERMINAL_KEYS = [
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
  // S8: the game room.
  'gameResumed',
  'gameFileBad',
  'profilesBad',
  'saveFailed',
] as const;
export type TerminalKey = (typeof TERMINAL_KEYS)[number];

const STRINGS_FILE = new URL('../../content/terminal.json', import.meta.url);

export type Terminal = {
  line(key: TerminalKey, vars?: Record<string, string>): void;
  raw(text: string): void;
};

export function loadTerminalStrings(file: URL | string = STRINGS_FILE): Record<TerminalKey, string> {
  const data = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  const strings = {} as Record<TerminalKey, string>;
  for (const key of TERMINAL_KEYS) {
    const value = data[key];
    if (typeof value !== 'string') throw new Error(`content/terminal.json lacks ${key}`);
    strings[key] = value;
  }
  return strings;
}

export function fill(template: string, vars: Record<string, string> = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => vars[name] ?? whole);
}

export function createTerminal(out: (line: string) => void, strings = loadTerminalStrings()): Terminal {
  return {
    line: (key, vars) => out(fill(strings[key], vars)),
    raw: (text) => out(text),
  };
}
