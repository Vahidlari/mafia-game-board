// What God sees on a night step (spec 6A): valid targets, greyed tiles with a reason, advisor chips, the fake
// wake and its pause, and the Detective's answer. Follows action kinds and passives, never role ids.
import type { PlayerId } from '../ids.ts';
import { ROLES } from '../roles.ts';
import type { Chip, Game, Player, Reason, StepKey } from '../types.ts';
import { activePassive, holderOf, livingBySeat, playerById, sideIn, type Roles } from './abilities.ts';
import { inputAt, stepKey, stepStatus } from './script.ts';

export type Tile = { playerId: PlayerId; disabled?: Reason; chips: Chip[] };
export type Advice = {
  key: StepKey;
  fake: Reason | null;
  pauseMs: number;
  tiles: Tile[];
  notes: Chip[];
  answer?: 'mafia' | 'citizen';
};

const amber = (key: Reason): Chip => ({ ...key, tone: 'amber' });
const neutral = (key: Reason): Chip => ({ ...key, tone: 'neutral' });

/** Targets of tonight's real steps of one action kind. */
export function realTargets(state: Game, kind: string, roles: Roles = ROLES): PlayerId[] {
  const out: PlayerId[] = [];
  (state.night?.steps ?? []).forEach((s, i) => {
    if (s.kind !== 'role' || roles[s.roleId].action?.kind !== kind || stepStatus(state, i, roles)) return;
    const target = inputAt(state, i)?.target;
    if (target) out.push(target);
  });
  return out;
}

/** The team leader the Bodyguard covers: the player with the final say, while he keeps his abilities (R12). */
const isCoveredLeader = (state: Game, p: Player | undefined, roles: Roles) => activePassive(state, p, 'finalSay', roles);

/** The Bodyguard who takes a Professional shot aimed at `target`, if the redirect applies (R10). */
export function redirectTo(state: Game, target: Player | undefined, roles: Roles = ROLES): Player | undefined {
  if (!isCoveredLeader(state, target, roles)) return undefined;
  return state.players.find((p) => p.id !== target?.id && activePassive(state, p, 'redirectFromGodfather', roles));
}

/** The answer to give when the Detective asks about `target` tonight (R11, R12, R13). */
export function detectiveAnswer(state: Game, target: PlayerId, roles: Roles = ROLES): 'mafia' | 'citizen' {
  const p = playerById(state, target);
  if (activePassive(state, p, 'readsCitizen', roles)) return 'citizen';
  const base = sideIn(state, target, roles) === 'mafia' ? 'mafia' : 'citizen';
  if (!realTargets(state, 'mark', roles).includes(target)) return base;
  return base === 'mafia' ? 'citizen' : 'mafia';
}

const answerChip = (answer: 'mafia' | 'citizen'): Chip =>
  answer === 'mafia' ? neutral({ key: 'answerMafia' }) : neutral({ key: 'answerCitizen' });

/** The tiles offered on step i; a fake step offers every living player with nothing disabled. */
export function offeredTiles(state: Game, i: number, roles: Roles = ROLES): Tile[] {
  const step = state.night?.steps[i];
  if (!step || step.kind === 'introMafia' || step.kind === 'introRole') return [];
  const living = livingBySeat(state);
  const tile = (p: Player): Tile => ({ playerId: p.id, chips: [] });
  if (stepStatus(state, i, roles)) return living.map(tile);
  const side = (p: Player) => sideIn(state, p.id, roles);

  if (step.kind === 'mafia') {
    return living
      .filter((p) => side(p) === 'citizen')
      .map((p) => {
        const t = tile(p);
        if (activePassive(state, p, 'mafiaShotShield', roles)) {
          t.chips.push(p.shieldBroken ? amber({ key: 'dieHardShieldBroken' }) : amber({ key: 'dieHardShieldWhole' }));
        }
        return t;
      });
  }

  const action = roles[step.roleId].action;
  if (!action) return [];
  const holder = holderOf(state, step.roleId);
  let offered: Player[];
  switch (action.targets) {
    case 'living':
      offered = living;
      break;
    case 'livingOthers':
      offered = living.filter((p) => p.id !== holder?.id);
      break;
    case 'livingMafia':
      offered = living.filter((p) => side(p) === 'mafia');
      break;
    default:
      return [];
  }
  const lecter = realTargets(state, 'saveMafia', roles);
  return offered.map((p) => {
    const t = tile(p);
    if (typeof action.selfUses === 'number' && action.selfUses > 0 && p.id === holder?.id && (p.uses.self ?? 0) >= action.selfUses) {
      t.disabled = { key: 'selfSaveUsed' };
    }
    switch (action.kind) {
      case 'mark':
        if (side(p) === 'mafia' && (holder?.uses.markMafia ?? 0) >= 1) t.disabled = { key: 'mafiaMarkUsed' };
        if (side(p) === 'citizen' && (holder?.uses.markCitizen ?? 0) >= 1) t.disabled = { key: 'citizenMarkUsed' };
        if (activePassive(state, p, 'readsCitizen', roles)) t.chips.push(amber({ key: 'markNoEffectGodfather' }));
        break;
      case 'shoot': {
        if (side(p) === 'citizen') {
          t.chips.push(amber({ key: 'professionalDiesOnCitizen' }));
          break;
        }
        const guard = redirectTo(state, p, roles);
        if (guard) {
          if (!lecter.includes(guard.id)) t.chips.push(amber({ key: 'bodyguardTakesShot' }));
        } else if (lecter.includes(p.id)) {
          t.chips.push(amber({ key: 'lecterSavedTarget' }));
        } else if (activePassive(state, p, 'professionalShield', roles) && !p.shieldBroken) {
          t.chips.push(amber({ key: 'bodyguardShieldWhole' }));
        }
        break;
      }
      case 'ask': {
        const answer = detectiveAnswer(state, p.id, roles);
        t.chips.push(answerChip(answer));
        if (realTargets(state, 'mark', roles).includes(p.id) && !activePassive(state, p, 'readsCitizen', roles)) {
          t.chips.push(neutral({ key: 'jokerFlipped' }));
        }
        break;
      }
    }
    return t;
  });
}

/** Everything God's console shows on step i of the current night. */
export function advise(state: Game, i: number, roles: Roles = ROLES): Advice {
  const night = state.night;
  const step = night?.steps[i];
  if (!night || !step) throw new Error(`advise: no step ${i}`);
  const fake = stepStatus(state, i, roles);
  const advice: Advice = {
    key: stepKey(i, step),
    fake,
    pauseMs: night.fakeWakePausesMs[i] ?? 0,
    tiles: offeredTiles(state, i, roles),
    notes: [],
  };
  if (fake || step.kind === 'introMafia' || step.kind === 'introRole') return advice;
  const input = inputAt(state, i);

  if (step.kind === 'mafia') {
    const leader = state.players.some((p) => activePassive(state, p, 'finalSay', roles));
    advice.notes.push(leader ? neutral({ key: 'godfatherDecides' }) : neutral({ key: 'mafiaAgree' }));
    return advice;
  }
  const action = roles[step.roleId].action;
  const holder = holderOf(state, step.roleId);
  switch (action?.kind) {
    case 'ask':
      if (input?.target) {
        advice.answer = detectiveAnswer(state, input.target, roles);
        advice.notes.push(answerChip(advice.answer));
      }
      break;
    case 'inquiry':
      if (holder && action.uses !== null) {
        const left = action.uses - (holder.uses.inquiry ?? 0);
        advice.notes.push(neutral({ key: 'inquiriesLeft', params: { left, total: action.uses } }));
      }
      break;
    case 'sacrifice':
      if (input?.option === 'use') advice.notes.push(amber({ key: 'mafiaCannotAct' }));
      break;
  }
  return advice;
}
