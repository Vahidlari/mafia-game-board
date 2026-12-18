// The command union. S3 implements lobby, setup, seating, dealing and the introduction night; S4 the night
// and the morning; S6 the day and the end; the card commands are refused `notYet` until S7 implements them.
import type { Actor, EliminationCause, Profile, VoteKind, Visibility } from './events.ts';
import type { PlayerId, RoleId, ThemeId } from './ids.ts';
import type { Choice, LineKey, MayorChoice, MorningItem, Outcome, Settings, StepKey } from './types.ts';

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
  /** The engine fills the accused; `visibility` defaults per R24. */
  openVote: { kind: VoteKind; visibility?: Visibility };
  setVoteCounts: { counts: Record<PlayerId, number> };
  applyVote: Empty;
  postTally: Empty;
  callMayor: { choice: MayorChoice };
  shuffleLottery: Empty;
  /** With `card` (1..n) the app cards; without it physical cards (God taps the eliminated player). */
  pickLottery: { playerId: PlayerId; card?: number };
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
export const NOT_YET_COMMANDS = ['drawCard', 'setCardChoice', 'publishCard'] as const satisfies readonly CommandType[];
