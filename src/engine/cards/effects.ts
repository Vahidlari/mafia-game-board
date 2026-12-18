// What the drawn cards do after the day of the draw: Green Path and Red Carpet on the next day's votes (R17,
// R18), the card step of the coming night (R14, R19) and a dizzy player that night and the next day (R19).
import type { PlayerId } from '../ids.ts';
import { holderOf, livingBySeat, playerById } from '../night/abilities.ts';
import type { Game, Player, ScriptStep } from '../types.ts';
import { CARD_DATA, type CardData } from './data.ts';
import { drawOn, todaysDraw } from './deck.ts';

/** The living player chosen on yesterday's draw of this card, if any (the card acts on the next day only). */
export function cardFor(state: Game, card: 'greenPath' | 'redCarpet'): PlayerId[] {
  const day = state.day;
  if (!day) return [];
  const draw = drawOn(state, day.n - 1);
  if (!draw || draw.card !== card || !draw.choice) return [];
  return playerById(state, draw.choice.target)?.alive ? [draw.choice.target] : [];
}

/** The card step to put first in the coming night: the day's draw of a night card (R14, R19). */
export function nightCardStep(state: Game): ScriptStep | null {
  const draw = todaysDraw(state);
  if (!draw || CARD_DATA[draw.card].when !== 'night') return null;
  return { kind: 'card', card: draw.card, playerId: draw.playerId };
}

/** Tonight's card step index with this effect, or -1. */
export function cardStepTonight(state: Game, effect: CardData['effect']): number {
  return (state.night?.steps ?? []).findIndex((s) => s.kind === 'card' && CARD_DATA[s.card].effect === effect);
}

/** The Insomnia night is due: the day's draw skips the night (R15). */
export function noNightTonight(state: Game): boolean {
  const draw = todaysDraw(state);
  return !!draw && CARD_DATA[draw.card].when === 'skipNight';
}

/** A Final Shot night: the mafia have no shot (R14). */
export const finalShotTonight = (state: Game): boolean => cardStepTonight(state, 'shot') >= 0;

/** The player made dizzy on tonight's card step (the step-0 input), or null. */
export function dizzyTonight(state: Game): PlayerId | null {
  const i = cardStepTonight(state, 'dizzy');
  if (i < 0) return null;
  return state.night?.inputs[`${i}:card`]?.target ?? null;
}

/** A role step whose holder is dizzy tonight. */
export function dizzyStep(state: Game, step: ScriptStep | undefined): boolean {
  if (step?.kind !== 'role') return false;
  const dizzy = dizzyTonight(state);
  return !!dizzy && holderOf(state, step.roleId)?.id === dizzy;
}

/** Dizzy today: the day after the night he was made dizzy (R19). */
export const dizzyToday = (state: Game, player: Player): boolean => !!state.day && player.dizzyUntil?.day === state.day.n;

/** Living players dizzy today, in seat order. */
export const dizzyPlayersToday = (state: Game): PlayerId[] =>
  livingBySeat(state)
    .filter((p) => dizzyToday(state, p))
    .map((p) => p.id);
