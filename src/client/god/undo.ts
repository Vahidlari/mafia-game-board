// What the laptop or the phones already show needs the hold to take back (UX5, decision 6): the commands for the
// toast, their first events for the log.
import type { GameEvent } from '../../engine/index.ts';
import type { GodCommandType } from './types.ts';

export const HOLD_COMMANDS: readonly GodCommandType[] = [
  'deal',
  'startNight',
  'confirmNight',
  'publishMorningItem',
  'startDay',
  // The day (S13): what the laptop, the phones or the night already show.
  'callNight',
  'postTally',
  'applyVote',
  'callMayor',
  'pickLottery',
  'drawCard',
  'publishCard',
  'endGame',
  // S23: the full recap, once on every screen.
  'revealRecap',
];

/** `DeckShuffled` is the only event of a paper-card deal. */
export const HOLD_EVENTS: readonly string[] = [
  'RolesDealt',
  'DeckShuffled',
  'NightStarted',
  'NightConfirmed',
  'MorningItemPublished',
  'DayStarted',
  'NightCalled',
  'TallyPosted',
  'VoteApplied',
  'MayorCalled',
  'LotteryPicked',
  'CardDrawn',
  'CardPublished',
  'GameEnded',
  'RecapRevealed',
] satisfies GameEvent['type'][];
