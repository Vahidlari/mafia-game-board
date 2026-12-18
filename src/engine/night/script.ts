// R29 night script: every dealt role with a night step, in night order; fake wakes with their reason; the
// suggested pauses. No role id is named here.
import { dizzyStep } from '../cards/effects.ts';
import type { RoleId } from '../ids.ts';
import { ROLES } from '../roles.ts';
import { dealList } from '../setup.ts';
import type { Choice, Game, Reason, ScriptStep, StepKey } from '../types.ts';
import { holderOf, isPublicDead, sideIn, usesLeft, type Roles } from './abilities.ts';

const PAUSE_MIN_MS = 5000;
const PAUSE_SPREAD_MS = 4001;

/** A suggested fake-wake pause: 5000 to 9000 ms. */
export const drawPause = (random: () => number) => PAUSE_MIN_MS + Math.floor(random() * PAUSE_SPREAD_MS);

export const stepKey = (i: number, step: ScriptStep): StepKey => `${i}:${step.kind === 'role' ? step.roleId : step.kind}`;

/** Mafia-side players still in play: the deal list's mafia less the dead mafia-side players. */
function mafiaTeamLives(state: Game, roles: Roles): boolean {
  const dead = state.players.filter((p) => !p.alive && sideIn(state, p.id, roles) === 'mafia').length;
  const dealt = dealList(state.settings, state.players.length).filter((r) => roles[r].side === 'mafia').length;
  return dead < dealt;
}

/** The static fake-wake reason of a role step at night start, or null. */
function staticFake(state: Game, roleId: RoleId, roles: Roles): Reason | null {
  const holder = holderOf(state, roleId);
  const action = roles[roleId].action;
  if (!holder || !action) return null;
  if (!holder.alive) return { key: 'dead' };
  if (holder.bought) return { key: 'abilitySold' };
  if (usesLeft(holder, action) <= 0) return { key: 'noUses' };
  return null;
}

/** The action steps of a night, in night order. */
export function nightScript(state: Game, roles: Roles = ROLES): ScriptStep[] {
  const dealt = new Set(dealList(state.settings, state.players.length));
  const steps: ScriptStep[] = [];
  for (const slot of state.settings.nightOrder) {
    if (slot === 'mafia') {
      if (mafiaTeamLives(state, roles)) steps.push({ kind: 'mafia', fake: null });
      continue;
    }
    const data = roles[slot];
    if (!dealt.has(slot) || data.nightStep === null || !data.action) continue;
    if (isPublicDead(state, slot)) continue;
    steps.push({ kind: 'role', roleId: slot, fake: staticFake(state, slot, roles) });
  }
  return steps;
}

export const inputAt = (state: Game, i: number): Choice | undefined => {
  const step = state.night?.steps[i];
  return step ? state.night?.inputs[stepKey(i, step)] : undefined;
};

const isMafiaSideStep = (step: ScriptStep, roles: Roles) =>
  step.kind === 'mafia' || (step.kind === 'role' && roles[step.roleId].side === 'mafia');

/** A real sacrifice step holds "use" tonight (R13); a dizzy Sleepwalker's sacrifice has no effect (R19). */
export function sacrificeTonight(state: Game, roles: Roles = ROLES): boolean {
  return (state.night?.steps ?? []).some(
    (s, i) =>
      s.kind === 'role' &&
      s.fake === null &&
      !dizzyStep(state, s) &&
      roles[s.roleId].action?.kind === 'sacrifice' &&
      inputAt(state, i)?.option === 'use',
  );
}

/**
 * The step's fake-wake reason now, or null for a real step (introduction steps are real, without input; the card
 * step is never fake). A dizzy holder's step is `dizzy` (R19): it offers its real targets and spends what he
 * chooses, with no effect; dizziness takes precedence over a Sleepwalker night (decision 6).
 */
export function stepStatus(state: Game, i: number, roles: Roles = ROLES): Reason | null {
  const step = state.night?.steps[i];
  if (!step || step.kind === 'introMafia' || step.kind === 'introRole' || step.kind === 'card') return null;
  if (step.fake) return step.fake;
  if (dizzyStep(state, step)) return { key: 'dizzy' };
  if (isMafiaSideStep(step, roles) && sacrificeTonight(state, roles)) return { key: 'sleepwalkerNight' };
  return null;
}
