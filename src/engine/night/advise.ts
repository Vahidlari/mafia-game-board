// What God sees on a night step (spec 6A): valid targets, greyed tiles with a reason, advisor chips, the fake
// wake and its pause, and the Detective's answer. Follows action kinds and passives, never role ids.
import { CARD_DATA } from '../cards/data.ts';
import { finalShotTonight } from '../cards/effects.ts';
import type { PlayerId } from '../ids.ts';
import { ROLES } from '../roles.ts';
import type { Choice, Chip, Game, Player, Reason, StepKey } from '../types.ts';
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
    const target = validInputAt(state, i, roles)?.target;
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

type Offer = { player: Player; disabled?: Reason };

/**
 * The players offered on step i and why a tile is greyed, without chips; reads no input except whether the
 * step is a fake wake and the card step. A fake step offers every living player with nothing disabled; a dizzy
 * step offers its real targets, greyed tiles included (S7 decision 6). The card step offers every living player;
 * on a Final Shot night the mafia step offers none, even on a Sleepwalker night (S7 decision 5).
 */
function offers(state: Game, i: number, roles: Roles): Offer[] {
  const step = state.night?.steps[i];
  if (!step || step.kind === 'introMafia' || step.kind === 'introRole') return [];
  const living = livingBySeat(state);
  if (step.kind === 'card') return living.map((player) => ({ player }));
  if (step.kind === 'mafia' && finalShotTonight(state)) return [];
  const status = stepStatus(state, i, roles);
  if (status && status.key !== 'dizzy') return living.map((player) => ({ player }));
  const side = (p: Player) => sideIn(state, p.id, roles);
  if (step.kind === 'mafia') return living.filter((p) => side(p) === 'citizen').map((player) => ({ player }));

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
  return offered.map((p) => {
    let disabled: Reason | undefined;
    if (typeof action.selfUses === 'number' && action.selfUses > 0 && p.id === holder?.id && (p.uses.self ?? 0) >= action.selfUses) {
      disabled = { key: 'selfSaveUsed' };
    }
    if (action.kind === 'mark') {
      if (side(p) === 'mafia' && (holder?.uses.markMafia ?? 0) >= 1) disabled = { key: 'mafiaMarkUsed' };
      if (side(p) === 'citizen' && (holder?.uses.markCitizen ?? 0) >= 1) disabled = { key: 'citizenMarkUsed' };
    }
    return disabled ? { player: p, disabled } : { player: p };
  });
}

/**
 * Step i's stored input if it is still one God could set now, else undefined. An earlier step can change
 * whether a step is a fake wake (the Sleepwalker's sacrifice set or taken back, R13), and with it the offered
 * targets: an input that no longer fits counts as no input.
 */
export function validInputAt(state: Game, i: number, roles: Roles = ROLES): Choice | undefined {
  const input = inputAt(state, i);
  if (!input || input.target === null) return input;
  const offer = offers(state, i, roles).find((o) => o.player.id === input.target);
  return offer && !offer.disabled ? input : undefined;
}

/**
 * The tiles offered on step i; a fake step offers every living player with nothing disabled, a dizzy step its
 * real targets without chips (its choice has no effect).
 */
export function offeredTiles(state: Game, i: number, roles: Roles = ROLES): Tile[] {
  const step = state.night?.steps[i];
  const list = offers(state, i, roles);
  const tiles = (): Tile[] => list.map(({ player, disabled }) => (disabled ? { playerId: player.id, disabled, chips: [] } : { playerId: player.id, chips: [] }));
  if (!step || step.kind === 'introMafia' || step.kind === 'introRole' || stepStatus(state, i, roles)) return tiles();
  const side = (p: Player) => sideIn(state, p.id, roles);

  // The mafia shot and the Final Shot follow the same Die-hard shield rule (R6, R14).
  if (step.kind === 'mafia' || (step.kind === 'card' && CARD_DATA[step.card].effect === 'shot')) {
    return list.map(({ player: p }) => {
      const t: Tile = { playerId: p.id, chips: [] };
      if (activePassive(state, p, 'mafiaShotShield', roles)) {
        t.chips.push(p.shieldBroken ? amber({ key: 'dieHardShieldBroken' }) : amber({ key: 'dieHardShieldWhole' }));
      }
      return t;
    });
  }
  if (step.kind === 'card') return tiles();

  const action = roles[step.roleId].action;
  if (!action) return [];
  const lecter = realTargets(state, 'saveMafia', roles);
  return list.map(({ player: p, disabled }) => {
    const t: Tile = disabled ? { playerId: p.id, disabled, chips: [] } : { playerId: p.id, chips: [] };
    switch (action.kind) {
      case 'mark':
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
  const input = validInputAt(state, i, roles);
  // A Final Shot night: the mafia wake without a shot (R14), Sleepwalker night or not.
  if (step.kind === 'mafia' && finalShotTonight(state)) {
    advice.notes.push(neutral({ key: 'noMafiaShot' }));
    return advice;
  }
  // A dizzy Detective: God shows a fixed "citizen", the console notes it is not real (R19).
  if (fake?.key === 'dizzy' && step.kind === 'role' && roles[step.roleId].action?.kind === 'ask') {
    advice.notes.push(amber({ key: 'answerNotReal' }));
    if (input?.target) advice.answer = input.answer ?? 'citizen';
    return advice;
  }
  if (fake || step.kind === 'introMafia' || step.kind === 'introRole' || step.kind === 'card') return advice;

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
        // The answer already given stays (plan decision 6); computed only for an input without one.
        advice.answer = input.answer ?? detectiveAnswer(state, input.target, roles);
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
