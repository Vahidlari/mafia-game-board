// What the laptop or the phones already show needs the hold to take back (UX5, decision 6): the commands for the
// toast, their first events for the log.
import type { GameEvent } from '../../engine/index.ts';
import type { GodCommandType } from './types.ts';

export const HOLD_COMMANDS: readonly GodCommandType[] = ['deal', 'startNight', 'confirmNight', 'publishMorningItem', 'startDay'];

/** `DeckShuffled` is the only event of a paper-card deal. */
export const HOLD_EVENTS: readonly string[] = [
  'RolesDealt',
  'DeckShuffled',
  'NightStarted',
  'NightConfirmed',
  'MorningItemPublished',
  'DayStarted',
] satisfies GameEvent['type'][];
