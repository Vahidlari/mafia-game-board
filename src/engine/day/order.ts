// R26 speaking order, R22 defense order, and the God console's day tiles with their challenge icons.
import type { PlayerId } from '../ids.ts';
import { playerById } from '../night/abilities.ts';
import type { Chip, Game, Player, Reason } from '../types.ts';
import { addedToDefense } from './hooks.ts';

export type DayTile = {
  playerId: PlayerId;
  spoke: boolean;
  challengeUsed: boolean;
  silenced: boolean;
  /** Tile chips: a silenced player's skipped turn or silent defense. */
  chips: Chip[];
  challenge: { disabled?: Reason; chips: Chip[] };
};

/** Silenced for the current day (the night before silenced him, R25). */
export const silencedToday = (state: Game, player: Player): boolean =>
  !!state.day && player.silencedDay === state.day.n;

/** Living players clockwise from the day's start seat (which may be an empty seat). */
export function livingFromStart(state: Game): PlayerId[] {
  const seats = state.seats;
  const start = Math.min(Math.max((state.day?.startSeat ?? 1) - 1, 0), Math.max(seats.length - 1, 0));
  const rotated = [...seats.slice(start), ...seats.slice(0, start)];
  return rotated.filter((id) => playerById(state, id)?.alive);
}

/** R26: living players not silenced today, clockwise from the start seat. */
export function speakingOrder(state: Game): PlayerId[] {
  return livingFromStart(state).filter((id) => {
    const p = playerById(state, id);
    return !!p && !silencedToday(state, p);
  });
}

/** R22: the defense list and any player a card adds, in seat order from the start seat. */
export function defenseOrder(state: Game): PlayerId[] {
  const inDefense = new Set([...(state.day?.defense ?? []), ...addedToDefense(state)]);
  return livingFromStart(state).filter((id) => inDefense.has(id));
}

/** The next player without his turn in the stage's order (speaking or defense), or null. */
export function nextSpeaker(state: Game): PlayerId | null {
  const day = state.day;
  if (state.phase !== 'day' || !day) return null;
  if (day.stage === 'speaking') return speakingOrder(state).find((id) => !day.spoke.includes(id)) ?? null;
  if (day.stage === 'defense') return defenseOrder(state).find((id) => !day.defended.includes(id)) ?? null;
  return null;
}

/**
 * The player whose long turn is in progress (S22 decision 1): the running or paused `long` timer, or the one a
 * challenge holds in `resumes`. Once that turn has ended (time up or skipped) nobody's is.
 */
export function longTurnOf(state: Game): PlayerId | undefined {
  const t = state.timer;
  if (!t) return undefined;
  if (t.kind === 'long') return t.playerId;
  if (t.kind === 'challenge' && t.resumes?.kind === 'long') return t.resumes.playerId;
  return undefined;
}

/** The challenge icon of a player: why it is disabled, if it is (R25, R26). Any time in the speaking stage. */
function challengeDisabled(state: Game, player: Player): Reason | undefined {
  const day = state.day;
  if (state.phase !== 'day' || !day || day.stage !== 'speaking') return { key: 'wrongStage' };
  if (player.id === longTurnOf(state)) return { key: 'isSpeaker' };
  if (silencedToday(state, player)) return { key: 'silencedToday' };
  if (day.taken.includes(player.id)) return { key: 'challengeTaken' };
  return undefined;
}

/** One tile per living player, clockwise from the start seat. */
export function dayTiles(state: Game): DayTile[] {
  const day = state.day;
  const defense = defenseOrder(state);
  return livingFromStart(state).flatMap((id) => {
    const p = playerById(state, id);
    if (!p || !day) return [];
    const silenced = silencedToday(state, p);
    const spoke = day.spoke.includes(id);
    const chips: Chip[] = [];
    if (silenced && day.stage === 'speaking') chips.push({ key: 'silencedSkip', tone: 'neutral' });
    if (silenced && day.stage === 'defense' && defense.includes(id)) chips.push({ key: 'silentDefense', tone: 'neutral' });
    const disabled = challengeDisabled(state, p);
    const challengeChips: Chip[] = day.stage === 'speaking' && spoke ? [{ key: 'challengeAfterSpoke', tone: 'amber' }] : [];
    const challenge = disabled ? { disabled, chips: challengeChips } : { chips: challengeChips };
    return [{ playerId: id, spoke, challengeUsed: day.taken.includes(id), silenced, chips, challenge }];
  });
}
