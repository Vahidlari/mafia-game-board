// Card hooks the day calls (S6), filled by S7 from yesterday's draw (Green Path R17, Red Carpet R18) and today's
// dizzy players (Dizziness R19). The vote sheet, the defense order and the sum check use them.
import { cardFor, dizzyPlayersToday } from '../cards/effects.ts';
import type { PlayerId } from '../ids.ts';
import type { Game } from '../types.ts';

/** Players the accusation vote does not offer (Green Path). */
export const excludedFromAccusation = (state: Game): Set<PlayerId> => new Set(cardFor(state, 'greenPath'));

/** Players in defense without an accusation vote (Red Carpet). */
export const addedToDefense = (state: Game): Set<PlayerId> => new Set(cardFor(state, 'redCarpet'));

/** Voters whose hands are not counted today (Dizziness): they lower only the expected sum. */
export const uncountedVoters = (state: Game): Set<PlayerId> => new Set(dizzyPlayersToday(state));
