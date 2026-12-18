// The command union. S3 implements lobby, setup, seating, dealing and the introduction night; every other
// command is declared here and refused `notYet` until S4, S6 or S7 implements it.
import type { Actor, EliminationCause, Profile, VoteKind, Visibility } from './events.ts';
import type { PlayerId, RoleId, ThemeId } from './ids.ts';
import type { Choice, LineKey, MorningItem, Outcome, Settings, StepKey } from './types.ts';

type Empty = Record<string, never>;

export type CommandPayloads = {
  // S3
  createGame: { gameId: string; theme: ThemeId };
  changeTheme: { theme: ThemeId };
  addPlayer: { playerId: PlayerId; profile: Profile; hasPhone: boolean };
  removePlayer: { playerId: PlayerId };
  releaseClaim: { playerId: PlayerId };
  changeAvatar: { playerId: PlayerId; avatar: string | null };
  changeSettings: { patch: Partial<Settings> };
  confirmSetup: Empty;
  setSeats: { order: PlayerId[] };
  moveSeat: { playerId: PlayerId; toSeat: number };
  deal: Empty;
  startNight: Empty;
  advanceStep: Empty;
  registerRole: { playerId: PlayerId; roleId: RoleId | null };
  startDay: { startSeat: number };
  // Night (S4)
  setNightInput: { step: StepKey; choice: Choice };
  overrideOutcome: { line: LineKey; outcome: Outcome };
  confirmNight: Empty;
  // Morning (S4)
  publishMorningItem: { item: MorningItem };
  // Day (S6)
  startSpeaker: { playerId: PlayerId };
  startChallenge: { playerId: PlayerId };
  pauseTimer: Empty;
  resumeTimer: Empty;
  extendTimer: { ms: number };
  timerElapsed: Empty;
  openVote: { kind: VoteKind; visibility: Visibility; accused: PlayerId[] };
  setVoteCounts: { counts?: Record<PlayerId, number>; hands?: Record<PlayerId, PlayerId[]> };
  applyVote: Empty;
  postTally: Empty;
  callMayor: { choice: 'cancel' | { eliminate: PlayerId } };
  shuffleLottery: Empty;
  pickLottery: { playerId: PlayerId };
  eliminate: { playerId: PlayerId; cause: EliminationCause };
  callNight: Empty;
  // Cards (S7)
  drawCard: { playerId: PlayerId };
  setCardChoice: { choice: Choice };
  publishCard: Empty;
  // End
  endGame: Empty;
};

export type CommandType = keyof CommandPayloads;

export type Command = {
  [T in CommandType]: { id: string; type: T; payload: CommandPayloads[T]; actor: Actor };
}[CommandType];

/** Declared commands that later steps implement; refused `notYet` until then. */
export const NOT_YET_COMMANDS = [
  'setNightInput',
  'overrideOutcome',
  'confirmNight',
  'publishMorningItem',
  'startSpeaker',
  'startChallenge',
  'pauseTimer',
  'resumeTimer',
  'extendTimer',
  'timerElapsed',
  'openVote',
  'setVoteCounts',
  'applyVote',
  'postTally',
  'callMayor',
  'shuffleLottery',
  'pickLottery',
  'eliminate',
  'callNight',
  'drawCard',
  'setCardChoice',
  'publishCard',
  'endGame',
] as const satisfies readonly CommandType[];
