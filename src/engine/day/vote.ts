// R21 accusation vote, R22 elimination vote, R24 visibility: live thresholds, God's vote sheet and its outcome.
// Counts are the counted hands God enters (D11); thresholds come from living and eligible players only.
import type { PlayerId } from '../ids.ts';
import { playerById } from '../night/abilities.ts';
import type { Chip, DayOutcome, Game } from '../types.ts';
import { addedToDefense, excludedFromAccusation, uncountedVoters } from './hooks.ts';
import { defenseOrder, livingFromStart } from './order.ts';

export type Thresholds = { living: number; eligible: number; accusation: number; elimination: number };

export type VoteSheet = {
  id: number;
  kind: 'accusation' | 'elimination';
  visibility: 'open' | 'closed';
  rows: { playerId: PlayerId; count: number; chips: Chip[] }[];
  /** Votes needed: the accusation threshold, or the one-accused elimination threshold; null for several accused. */
  needed: number | null;
  notEligible: PlayerId[];
  /** Dizzy voters whose hands God leaves out (R19, R21; S7 decision 1): a plain dot on their tile, no words. */
  uncounted: PlayerId[];
  /** The sum check of a several-accused elimination vote (a warning only, R22). */
  sum: { entered: number; expected: number } | null;
  outcome: DayOutcome;
  notes: Chip[];
};

/** R21, R22: ⌈living ÷ 2⌉ to send to defense, ⌈eligible ÷ 2⌉ to eliminate one accused. */
export function thresholds(state: Game): Thresholds {
  const living = livingFromStart(state).length;
  const eligible = living - defenseOrder(state).length;
  return { living, eligible, accusation: Math.ceil(living / 2), elimination: Math.ceil(eligible / 2) };
}

/** Who the accusation vote offers: every living player from the start seat, less a Green Path player (R21). */
export function accusationList(state: Game): PlayerId[] {
  const excluded = excludedFromAccusation(state);
  return livingFromStart(state).filter((id) => !excluded.has(id));
}

/** The default visibility of a vote (R24). */
export function defaultVisibility(state: Game, kind: 'accusation' | 'elimination', accused: PlayerId[]): 'open' | 'closed' {
  if (kind === 'accusation') return state.settings.accusationVisibility;
  return accused.length === 1 ? 'open' : 'closed';
}

/** God's sheet for the open vote, or null without one. */
export function voteSheet(state: Game): VoteSheet | null {
  const vote = state.day?.vote;
  if (!vote) return null;
  const t = thresholds(state);
  const count = (id: PlayerId) => vote.counts[id] ?? 0;
  const notes: Chip[] = [];
  // A listed player who left the table since the vote opened is neither shown nor counted.
  const accused = vote.accused.filter((id) => playerById(state, id)?.alive);
  const dizzy = uncountedVoters(state);

  if (vote.kind === 'accusation') {
    const needed = t.accusation;
    const sent = new Set([...accused.filter((id) => count(id) >= needed), ...addedToDefense(state)]);
    const players = livingFromStart(state).filter((id) => sent.has(id));
    const outcome: DayOutcome = players.length ? { kind: 'defense', players } : { kind: 'nobody' };
    notes.push({ key: 'threshold', params: { needed, voters: t.living }, tone: 'neutral' });
    if (!players.length) notes.push({ key: 'noDefense', tone: 'neutral' });
    const rows = accused.map((id) => ({
      playerId: id,
      count: count(id),
      chips: sent.has(id) ? [{ key: 'toDefense', tone: 'neutral' } as Chip] : [],
    }));
    const uncounted = livingFromStart(state).filter((id) => dizzy.has(id));
    return { id: vote.id, kind: vote.kind, visibility: vote.visibility, rows, needed, notEligible: [], uncounted, sum: null, outcome, notes };
  }

  const notEligible = defenseOrder(state);
  // Thresholds never change; a dizzy eligible voter lowers only the expected sum.
  const uncounted = livingFromStart(state).filter((id) => dizzy.has(id) && !notEligible.includes(id));
  let needed: number | null = null;
  let outcome: DayOutcome;
  let sum: VoteSheet['sum'] = null;
  if (!accused.length) {
    // Every defendant left the table: nobody is eliminated (R22).
    outcome = { kind: 'nobody' };
    notes.push({ key: 'noDefense', tone: 'neutral' });
  } else if (accused.length === 1) {
    const [only] = accused;
    needed = t.elimination;
    outcome = count(only) >= needed ? { kind: 'eliminated', playerId: only } : { kind: 'stays', playerId: only };
    notes.push({ key: 'threshold', params: { needed, voters: t.eligible }, tone: 'neutral' });
  } else {
    const top = Math.max(...accused.map(count));
    const tied = accused.filter((id) => count(id) === top);
    outcome = tied.length === 1 ? { kind: 'eliminated', playerId: tied[0] } : { kind: 'tie', players: tied };
    if (outcome.kind === 'tie') notes.push({ key: 'tie', tone: 'amber' });
    const entered = accused.reduce((n, id) => n + count(id), 0);
    sum = { entered, expected: t.eligible - uncounted.length };
    if (entered !== sum.expected) notes.push({ key: 'sumMismatch', params: { ...sum }, tone: 'amber' });
  }
  const rows = accused.map((id) => {
    const chips: Chip[] = [{ key: 'notEligible', tone: 'neutral' }];
    if (outcome.kind === 'eliminated' && outcome.playerId === id) chips.push({ key: 'eliminated', tone: 'amber' });
    else if (outcome.kind !== 'tie' || !outcome.players.includes(id)) chips.push({ key: 'stays', tone: 'neutral' });
    return { playerId: id, count: count(id), chips };
  });
  return { id: vote.id, kind: vote.kind, visibility: vote.visibility, rows, needed, notEligible, uncounted, sum, outcome, notes };
}
