// The six last-move cards as typed data (R16 to R20). The engine switches on these fields, never on scattered
// card ids. Persian names and effects live in the content files under the same ids.
import type { CardId } from '../ids.ts';

export type CardData = {
  /** When the card acts: the next day's votes, the coming night's first step, or no night at all. */
  when: 'day' | 'night' | 'skipNight';
  /** What God enters by day after the draw: a living player, a player and a role, or nothing. */
  choice: 'target' | 'guess' | 'none';
  /** The card's effect, for the code that applies it. */
  effect: 'notAccused' | 'toDefense' | 'guess' | 'noNight' | 'dizzy' | 'shot';
};

export const CARD_DATA: Readonly<Record<CardId, CardData>> = {
  greenPath: { when: 'day', choice: 'target', effect: 'notAccused' },
  redCarpet: { when: 'day', choice: 'target', effect: 'toDefense' },
  beautifulMind: { when: 'day', choice: 'guess', effect: 'guess' },
  insomnia: { when: 'skipNight', choice: 'none', effect: 'noNight' },
  dizziness: { when: 'night', choice: 'none', effect: 'dizzy' },
  finalShot: { when: 'night', choice: 'none', effect: 'shot' },
};
