// Day fixture helpers (S6): speaking, votes and timers with real commands, the clock through env(seed, now).
import { decide, thresholds, type Command, type GameEvent, type PlayerId } from '../../src/engine/index.ts';
import { cmd, env, more, T0 } from './engine.ts';
import type { G } from './night.ts';

/** The clock `ms` after T0. */
export const atMs = (ms: number) => T0 + ms;

/** Runs commands at a time (ms after T0). */
export const at = (g: G, ms: number, commands: Command[], seed = 1): G => more(g, commands, env(seed, atMs(ms)));

/** decide at a time, without applying. */
export const tryAt = (g: G, ms: number, c: Command, actor: Command['actor'] = 'god:test') =>
  decide(g.state, { ...c, actor } as Command, env(1, atMs(ms)));

/** God starts a speaker's turn (long turn while speaking, defense turn in defense). */
export const speak = (g: G, id: PlayerId, now = 0): G => at(g, now, [cmd('startSpeaker', { playerId: id })]);

/** Opens the accusation vote, enters the counts and applies it. */
export const accuse = (g: G, counts: Record<PlayerId, number>): G =>
  more(g, [cmd('openVote', { kind: 'accusation' }), cmd('setVoteCounts', { counts }), cmd('applyVote', {})]);

/** Sends exactly these players to defense: each gets the accusation threshold. */
export function toDefense(g: G, ids: PlayerId[]): G {
  const needed = thresholds(g.state).accusation;
  return accuse(g, Object.fromEntries(ids.map((id) => [id, needed])));
}

/** Opens the elimination vote, enters the counts and applies it. */
export const vote = (g: G, counts: Record<PlayerId, number>): G =>
  more(g, [cmd('openVote', { kind: 'elimination' }), cmd('setVoteCounts', { counts }), cmd('applyVote', {})]);

/** A player leaves the table (cause `other`): for the head counts some examples need. */
export const leave = (g: G, id: PlayerId): G => more(g, [cmd('eliminate', { playerId: id, cause: 'other' })]);

/** The event types written since a point in the log. */
export const typesSince = (g: G, from: number) => g.events.slice(from).map((e: GameEvent) => e.type);
