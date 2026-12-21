// The stages of the recorded game, in order, and the four screens that are filmed (S21).
export const STAGES = [
  'lobby',
  'role-card',
  'intro-night',
  'day-start',
  'turn',
  'challenge',
  'last-ten',
  'phoneless',
  'tally',
  'defense',
  'midday',
  'closed-vote',
  'lottery',
  'card-drawn',
  'card-published',
  'night',
  'morning',
  'day-two',
  'win',
  'end',
] as const;

export type StageId = (typeof STAGES)[number];

export const SCREENS = ['god', 'phone-1', 'phone-2', 'screen'] as const;
export type ScreenId = (typeof SCREENS)[number];

export type RunJson = {
  theme: 'a' | 'b';
  seed: number;
  startedAt: number;
  players: Record<'phone-1' | 'phone-2', string>;
  screens: { id: ScreenId; video: string; startMs: number }[];
  stages: { id: StageId; atMs: number }[];
};
