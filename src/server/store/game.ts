// The game file (S8 decision 3): data/games/<gameId>.json = { format: 1, events, undone, closedAt? }, rewritten
// atomically after every command. Undo (decision 2) drops the newest command and any timer end after it.
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { fold, type Game, type GameEvent } from '../../engine/index.ts';
import { readJson, writeJsonAtomic } from './json.ts';

export const GAME_FORMAT = 1;
/** How many undo ids the file keeps, so a resent undo after a restart is not applied again. */
export const MAX_UNDONE = 50;

export type GameFile = { format: typeof GAME_FORMAT; events: GameEvent[]; undone: string[]; closedAt?: number };
export type LoadedGame = { file: GameFile; game: Game };

const eventSchema = z
  .object({
    seq: z.number().int().nonnegative(),
    at: z.number(),
    type: z.string().min(1),
    payload: z.record(z.string(), z.unknown()),
    commandId: z.string().min(1),
    actor: z.string().min(1),
  })
  .strict();

const fileSchema = z
  .object({
    format: z.literal(GAME_FORMAT),
    events: z.array(eventSchema).min(1),
    undone: z.array(z.string()),
    closedAt: z.number().optional(),
  })
  .strict();

/** Reads and folds one game file; throws when it fails the schema or does not fold into a game. */
export function readGameFile(file: string): LoadedGame {
  const parsed = fileSchema.parse(readJson(file));
  const events = parsed.events as GameEvent[];
  events.forEach((e, i) => {
    if (e.seq !== i) throw new Error(`event ${i} has seq ${e.seq}`);
  });
  const game = fold(events);
  if (!game || typeof game.id !== 'string' || !Array.isArray(game.players) || game.seq !== events.length) {
    throw new Error('the events do not fold into a game');
  }
  return { file: { ...parsed, events } as GameFile, game };
}

/**
 * The unfinished game with the newest last event, and the names of files that could not be read (left untouched).
 * Ended and closed games are never reloaded.
 */
export function scanGames(dir: string): { current: LoadedGame | null; bad: string[] } {
  let names: string[];
  try {
    names = readdirSync(dir).filter((n) => n.endsWith('.json')).sort();
  } catch {
    return { current: null, bad: [] };
  }
  const bad: string[] = [];
  let current: LoadedGame | null = null;
  for (const name of names) {
    let loaded: LoadedGame;
    try {
      loaded = readGameFile(path.join(dir, name));
    } catch {
      bad.push(name);
      continue;
    }
    if (loaded.file.closedAt !== undefined || loaded.game.ended) continue;
    const at = (l: LoadedGame) => l.file.events.at(-1)?.at ?? 0;
    if (!current || at(loaded) > at(current)) current = loaded;
  }
  return { current, bad };
}

export const gamePath = (dir: string, gameId: string) => path.join(dir, `${gameId}.json`);

export function saveGame(dir: string, gameId: string, file: GameFile): void {
  writeJsonAtomic(gamePath(dir, gameId), file);
}

/** What undo removes now: the newest command's events plus any timer end after them. Null for nothing or creation. */
export function undoPlan(events: readonly GameEvent[]): { keep: GameEvent[]; removed: { commandId: string; type: string } } | null {
  let end = events.length;
  while (end > 0 && events[end - 1].type === 'TimerElapsed' && events[end - 1].actor === 'system') end -= 1;
  if (end === 0) return null;
  const commandId = events[end - 1].commandId;
  let start = end;
  while (start > 0 && events[start - 1].commandId === commandId) start -= 1;
  if (events.slice(start, end).some((e) => e.type === 'GameCreated')) return null;
  return { keep: events.slice(0, start), removed: { commandId, type: events[start].type } };
}
