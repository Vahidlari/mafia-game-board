// fold(events): the state after every event, from nothing (A1).
import type { GameEvent } from './events.ts';
import { evolve } from './evolve.ts';
import type { Game } from './types.ts';

export function fold(events: readonly GameEvent[]): Game | null {
  let state: Game | null = null;
  for (const event of events) state = evolve(state, event);
  return state;
}
