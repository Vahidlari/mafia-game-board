// Card hooks the day calls (S6): empty until S7 fills them from the drawn cards (Green Path R17, Red Carpet
// R18, Dizziness R19). The vote sheet, the defense order and the sum check already use them.
import type { PlayerId } from '../ids.ts';
import type { Game } from '../types.ts';

/** Players the accusation vote does not offer (Green Path). */
export const excludedFromAccusation: (state: Game) => Set<PlayerId> = () => new Set();

/** Players in defense without an accusation vote (Red Carpet). */
export const addedToDefense: (state: Game) => Set<PlayerId> = () => new Set();

/** Voters whose hands are not counted today (Dizziness): they lower only the expected sum. */
export const uncountedVoters: (state: Game) => Set<PlayerId> = () => new Set();
