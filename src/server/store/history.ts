// Session history (S17 decision 7, A6): data/history/<date>-<gameId>.json, one summary per finished game, written
// atomically when the game ends and removed when the end is undone. Unreadable files are skipped, never rewritten.
import { readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { ROLE_IDS, THEME_IDS, type PlayerId, type ProfileId, type RoleId, type Side, type ThemeId } from '../../engine/index.ts';
import type { Recap } from '../../engine/recap.ts';
import { readJson, writeJsonAtomic } from './json.ts';

export const HISTORY_FORMAT = 1;

export type HistoryPlayer = { id: PlayerId; profileId: ProfileId; name: string; avatar: string | null; seat: number | null; alive: boolean; role: RoleId | null };

export type HistoryEntry = {
  format: typeof HISTORY_FORMAT;
  gameId: string;
  /** The server's local date, YYYY-MM-DD. */
  date: string;
  endedAt: number;
  theme: ThemeId;
  winner: Side;
  players: HistoryPlayer[];
  recap: Recap;
};

const schema = z.object({
  format: z.literal(HISTORY_FORMAT),
  gameId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endedAt: z.number(),
  theme: z.enum(THEME_IDS),
  winner: z.enum(['citizen', 'mafia']),
  players: z.array(
    z.object({
      id: z.string().min(1),
      profileId: z.string().min(1),
      name: z.string(),
      avatar: z.string().nullable(),
      seat: z.number().int().nullable(),
      alive: z.boolean(),
      role: z.enum(ROLE_IDS).nullable(),
    }),
  ),
  recap: z.object({ winner: z.enum(['citizen', 'mafia']).nullable(), rounds: z.array(z.object({ phase: z.enum(['night', 'day']), n: z.number(), items: z.array(z.record(z.string(), z.unknown())) }).loose()) }),
});

/** YYYY-MM-DD of a time in ms, in the server's local time. */
export function localDate(ms: number): string {
  const d = new Date(ms);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

export const historyPath = (dir: string, entry: Pick<HistoryEntry, 'date' | 'gameId'>) => path.join(dir, `${entry.date}-${entry.gameId}.json`);

export function writeHistory(dir: string, entry: HistoryEntry): void {
  writeJsonAtomic(historyPath(dir, entry), entry);
}

/** Removes every history file of this game; true when one was removed. */
export function removeHistory(dir: string, gameId: string): boolean {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return false;
  }
  const mine = names.filter((n) => n.endsWith(`-${gameId}.json`) && /^\d{4}-\d{2}-\d{2}-/.test(n));
  for (const n of mine) rmSync(path.join(dir, n), { force: true });
  return mine.length > 0;
}

/** Every readable history file, newest first. */
export function loadHistory(dir: string): HistoryEntry[] {
  let names: string[];
  try {
    names = readdirSync(dir).filter((n) => n.endsWith('.json'));
  } catch {
    return [];
  }
  const out: HistoryEntry[] = [];
  for (const name of names) {
    try {
      out.push(schema.parse(readJson(path.join(dir, name))) as HistoryEntry);
    } catch {
      // Unreadable: skipped and left as it is.
    }
  }
  return out.sort((a, b) => b.endedAt - a.endedAt);
}
