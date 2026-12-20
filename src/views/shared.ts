// Pieces every audience's view is built from, field by field (S8 decisions 5, 6, 11).
import { morningItems, roleOf, type Game, type Player, type Timer } from '../engine/index.ts';
import type { MorningView, RosterEntry, TimerView } from './types.ts';

/** Decision 6: the night's dead stay alive on phones and the public screen until God publishes "dead". */
export function visibleAlive(game: Game, player: Player): boolean {
  if (game.phase !== 'morning' || game.published.morning.includes('dead')) return player.alive;
  const deaths = game.night?.confirmed?.effects.deaths ?? [];
  return deaths.includes(player.id) ? true : player.alive;
}

/** The current morning's items that God has published, in order (decision 6). */
export function publishedMorning(game: Game): MorningView[] {
  if (game.phase !== 'morning' && game.phase !== 'day') return [];
  const out: MorningView[] = [];
  for (const entry of morningItems(game)) {
    if (!game.published.morning.includes(entry.item)) continue;
    const item: MorningView = { item: entry.item };
    if (entry.players) item.players = [...entry.players];
    if (entry.roles) item.roles = [...entry.roles];
    out.push(item);
  }
  return out;
}

export function timerView(t: Timer): TimerView {
  const view: TimerView = { kind: t.kind, playerId: t.playerId, durationMs: t.durationMs };
  if (t.endsAt !== undefined) view.endsAt = t.endsAt;
  if (t.pausedRemainingMs !== undefined) view.pausedRemainingMs = t.pausedRemainingMs;
  return view;
}

/** The player's own timer: the running one if it is his, else his long turn paused by a challenge (R26). */
export function ownTimer(game: Game, playerId: string): TimerView | undefined {
  const t = game.timer;
  if (!t) return undefined;
  if (t.playerId === playerId) return timerView(t);
  if (t.resumes?.playerId === playerId) return timerView(t.resumes);
  return undefined;
}

/** Players by seat (unseated last, in joining order). Roles: the public ones, and every role after the end (R34). */
export function roster(game: Game): RosterEntry[] {
  const bySeat = game.players.slice().sort((a, b) => (a.seat ?? Infinity) - (b.seat ?? Infinity));
  return bySeat.map((p) => {
    const entry: RosterEntry = { id: p.id, name: p.name, avatar: p.avatar, seat: p.seat, alive: visibleAlive(game, p) };
    const publicRole = game.ended ? roleOf(game, p.id) : game.publicRoles[p.id];
    if (publicRole) entry.publicRole = publicRole;
    return entry;
  });
}

/**
 * The public day and night numbers (S19 decision 2): night: the night; morning: the night just ended and the day it
 * opens; day: the day; lobby and dealt: neither. The introduction night is 0.
 */
export function phaseNumbers(game: Game): { dayNumber?: number; nightNumber?: number } {
  const out: { dayNumber?: number; nightNumber?: number } = {};
  if (game.phase === 'night' || game.phase === 'morning') out.nightNumber = game.night?.n ?? 0;
  if (game.phase === 'morning') out.dayNumber = (game.day?.n ?? 0) + 1;
  if (game.phase === 'day') out.dayNumber = game.day?.n ?? 1;
  return out;
}
