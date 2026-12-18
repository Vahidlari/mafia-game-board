// Night and morning commands (S4): start a night, walk its steps, set inputs, override outcomes, confirm,
// publish the morning. Returns event drafts or a refusal; decide.ts adds the envelopes.
import { nightCardStep } from '../cards/effects.ts';
import type { Command } from '../commands.ts';
import type { EventPayloads, EventType } from '../events.ts';
import { introScript } from '../intro.ts';
import { ROLES } from '../roles.ts';
import type { Game, Outcome, Reason } from '../types.ts';
import { detectiveAnswer, offeredTiles } from './advise.ts';
import { MORNING_ITEMS, morningItems } from './morning.ts';
import { emptyEffects, lineKind, resolveNight } from './resolve.ts';
import { drawPause, nightScript, stepKey, stepStatus } from './script.ts';

export type Draft = { [T in EventType]: { type: T; payload: EventPayloads[T] } }[EventType];
type NightEnv = { random: () => number };

const draft = <T extends EventType>(type: T, payload: EventPayloads[T]) => ({ type, payload }) as Draft;
const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Outcomes God may give each line kind (plan decision 6); the Detective's answer is not overridable. */
const ALLOWED: Record<string, Outcome[]> = {
  death: [{ key: 'dies' }, { key: 'lives' }],
  shield: [{ key: 'shieldBreaks' }, { key: 'shieldHolds' }],
  silence: [{ key: 'silenced' }, { key: 'none' }],
  purchase: [{ key: 'bought' }, { key: 'none' }],
  inquiry: [{ key: 'inquiryGiven' }, { key: 'none' }],
};

/**
 * The next night (n + 1). The first night with actions (no night before it: a full first night, or night 1 after
 * an introduction day) adds the registration steps first with manual dealing (R30). The day's Final Shot or
 * Dizziness puts the drawer's step before the action steps (R14, R19).
 */
export function nightStarted(state: Game, env: NightEnv): Draft {
  const n = (state.night?.n ?? 0) + 1;
  const card = nightCardStep(state);
  const script = [
    ...(!state.night && state.settings.dealing === 'manual' ? introScript(state) : []),
    ...(card ? [card] : []),
    ...nightScript(state),
  ];
  return draft('NightStarted', { n, script, fakeWakePausesMs: script.map(() => drawPause(env.random)) });
}

/** An Insomnia night (R15, S7 decision 7): no steps, confirmed with no effect in the same tap. */
export function insomniaNight(state: Game): Draft[] {
  const n = (state.night?.n ?? 0) + 1;
  return [
    draft('NightStarted', { n, script: [], fakeWakePausesMs: [], insomnia: true }),
    draft('NightConfirmed', { effects: emptyEffects(), lines: [] }),
  ];
}

/** From dealing with a full first night only: later nights are called from the day (`callNight`, S6). */
function startNight(state: Game, env: NightEnv): Draft[] | Reason {
  if (state.phase !== 'dealt' || state.settings.firstNight !== 'full') return { key: 'wrongPhase' };
  return [nightStarted(state, env)];
}

function setNightInput(state: Game, payload: Record<string, unknown>): Draft[] | Reason {
  const night = state.night;
  if (state.phase !== 'night' || !night) return { key: 'wrongPhase' };
  const { step, choice } = payload;
  if (typeof step !== 'string') return { key: 'badCommand' };
  const i = Number(step.slice(0, step.indexOf(':')));
  const s = Number.isInteger(i) ? night.steps[i] : undefined;
  if (!s || stepKey(i, s) !== step) return { key: 'badCommand' };
  if (i > night.cursor) return { key: 'stepNotReached' };
  if (s.kind === 'introMafia' || s.kind === 'introRole') return { key: 'stepHasNoInput' };
  if (!isObject(choice)) return { key: 'badCommand' };
  const { target, option } = choice;
  if (target !== null && typeof target !== 'string') return { key: 'badCommand' };
  const noTargets = s.kind === 'role' && ROLES[s.roleId].action?.targets === 'none';
  if (option !== undefined && (option !== 'use' || !noTargets || target !== null)) return { key: 'badCommand' };
  if (target !== null) {
    if (noTargets) return { key: 'notATarget' };
    const tile = offeredTiles(state, i).find((t) => t.playerId === target);
    if (!tile) return { key: 'notATarget' };
    if (tile.disabled) return { key: 'tileDisabled' };
  }
  if (option === 'use') return [draft('NightInputSet', { step, choice: { target: null, option } })];
  // The Detective's answer is given by gesture now and recorded with the input (plan decision 6); a dizzy
  // Detective is given a fixed "citizen" (R19).
  const asks = s.kind === 'role' && ROLES[s.roleId].action?.kind === 'ask' && target !== null;
  const answer = stepStatus(state, i)?.key === 'dizzy' ? 'citizen' : asks ? detectiveAnswer(state, target) : undefined;
  return [draft('NightInputSet', { step, choice: asks && answer ? { target, answer } : { target } })];
}

function overrideOutcome(state: Game, payload: Record<string, unknown>): Draft[] | Reason {
  if (state.phase !== 'night' || !state.night || state.night.n === 0) return { key: 'wrongPhase' };
  const { line, outcome } = payload;
  if (typeof line !== 'string' || !isObject(outcome) || typeof outcome.key !== 'string') return { key: 'badCommand' };
  const original = resolveNight(state).raw.find((l) => l.key === line);
  if (!original) return { key: 'badOverride' };
  const allowed = ALLOWED[lineKind(line)]?.find((o) => o.key === outcome.key);
  if (!allowed) return { key: 'badOverride' };
  return [draft('OutcomeOverridden', { line, outcome: { ...allowed }, original })];
}

function confirmNight(state: Game): Draft[] | Reason {
  const night = state.night;
  if (state.phase !== 'night' || !night || night.n === 0) return { key: 'wrongPhase' };
  if (night.cursor < night.steps.length) {
    return { key: 'stepsNotDone', params: { done: night.cursor, total: night.steps.length } };
  }
  const { effects, lines } = resolveNight(state);
  return [draft('NightConfirmed', { effects, lines })];
}

function publishMorningItem(state: Game, payload: Record<string, unknown>): Draft[] | Reason {
  if (state.phase !== 'morning') return { key: 'wrongPhase' };
  const { item } = payload;
  const known = MORNING_ITEMS.find((m) => m === item);
  if (!known) return { key: 'badCommand' };
  const next = morningItems(state)[state.published.morning.length];
  if (!next || next.item !== known) return { key: 'notNextItem' };
  return [draft('MorningItemPublished', { item: known })];
}

/** The night and morning commands; null for any other command. */
export function planNight(state: Game, command: Command, env: NightEnv): Draft[] | Reason | null {
  const payload = command.payload as Record<string, unknown>;
  switch (command.type) {
    case 'startNight':
      return startNight(state, env);
    case 'advanceStep': {
      const night = state.night;
      if (state.phase !== 'night' || !night || night.cursor >= night.steps.length) return { key: 'wrongPhase' };
      return [draft('NightStepAdvanced', {})];
    }
    case 'setNightInput':
      return setNightInput(state, payload);
    case 'overrideOutcome':
      return overrideOutcome(state, payload);
    case 'confirmNight':
      return confirmNight(state);
    case 'publishMorningItem':
      return publishMorningItem(state, payload);
    default:
      return null;
  }
}
