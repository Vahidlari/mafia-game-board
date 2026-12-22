// Every event of the architecture "Events" table. An event records what was decided, results included (A1).
// S3 emits the lobby, setup, dealing and introduction-night events; S4 the night, S6 the day, S7 the cards.
import type { CardId, PlayerId, ProfileId, RoleId, Side, ThemeId } from './ids.ts';
import type {
  CardChoice,
  Choice,
  ConfirmedSettings,
  DayOutcome,
  Line,
  LineKey,
  MayorChoice,
  MorningItem,
  Outcome,
  Reason,
  ScriptStep,
  Settings,
  StepKey,
  TimerKind,
} from './types.ts';

export type Actor = 'system' | `god:${string}`;

export type Profile = { profileId: ProfileId; name: string; avatar: string | null };

/** Night effects as God confirmed them; `spentUses` kinds are `Player.uses` keys. */
export type NightEffects = {
  deaths: PlayerId[];
  shieldBreaks: PlayerId[];
  spentUses: { playerId: PlayerId; kind: string; count: number }[];
  silenced: PlayerId[];
  purchase: PlayerId | null;
  dizziness: PlayerId | null;
  inquiry: RoleId[] | null;
};

export type VoteKind = 'accusation' | 'elimination';
export type Visibility = 'open' | 'closed';
export type EliminationCause = 'vote' | 'mayor' | 'lottery' | 'card' | 'other';
/** The cause of an elimination by the day power (R27); day/ code names no role id, so it uses this constant. */
export const DAY_POWER_CAUSE = 'mayor' as const satisfies EliminationCause;

export type EventPayloads = {
  // Lobby, setup
  GameCreated: { gameId: string; theme: ThemeId };
  ThemeChanged: { theme: ThemeId };
  PlayerAdded: { playerId: PlayerId; profile: Profile; hasPhone: boolean };
  PlayerRemoved: { playerId: PlayerId };
  ClaimReleased: { playerId: PlayerId };
  AvatarChanged: { playerId: PlayerId; avatar: string | null };
  SettingsChanged: { patch: Partial<Settings> };
  SetupConfirmed: { settings: ConfirmedSettings; warnings: Reason[] };
  SeatsSet: { order: PlayerId[] };
  // Dealing
  RolesDealt: { assignments: Record<PlayerId, RoleId> };
  RoleRegistered: { playerId: PlayerId; roleId: RoleId | null };
  DeckShuffled: { order: CardId[] };
  // Night
  NightStarted: { n: number; script: ScriptStep[]; fakeWakePausesMs: number[]; insomnia?: true };
  NightInputSet: { step: StepKey; choice: Choice };
  NightStepAdvanced: Record<string, never>;
  OutcomeOverridden: { line: LineKey; outcome: Outcome; original: Line };
  NightConfirmed: { effects: NightEffects; lines: Line[] };
  // Morning
  MorningItemPublished: { item: MorningItem };
  // Day
  DayStarted: { startSeat: number };
  SpeakerStarted: { playerId: PlayerId };
  ChallengeStarted: { playerId: PlayerId };
  TimerPaused: Record<string, never>;
  TimerResumed: Record<string, never>;
  TimerExtended: { ms: number };
  TimerElapsed: { kind: TimerKind };
  VoteOpened: { kind: VoteKind; visibility: Visibility; accused: PlayerId[] };
  VoteCountsSet: { counts: Record<PlayerId, number> };
  VoteApplied: { outcome: DayOutcome };
  TallyPosted: Record<string, never>;
  /** `spent`: a dizzy Mayor's cancel or elimination: no effect, the power is spent (R19). */
  MayorCalled: { choice: MayorChoice; effective: boolean; spent?: true };
  LotteryShuffled: { redIndex: number };
  /** `card`: the number called (app cards) or null (physical cards: God taps the eliminated player). */
  LotteryPicked: { playerId: PlayerId; card: number | null; red: boolean };
  Eliminated: { playerId: PlayerId; cause: EliminationCause };
  CardDrawn: { playerId: PlayerId; card: CardId };
  CardChoiceSet: { choice: CardChoice };
  /** A right Beautiful Mind guess: the drawer returns and the named player's role becomes public (R20). */
  CardPublished: { returns?: PlayerId; reveals?: { playerId: PlayerId; role: RoleId } };
  NightCalled: Record<string, never>;
  // End
  GameEnded: { winner: Side };
  /** God revealed the full recap to every screen (S23). */
  RecapRevealed: Record<string, never>;
};

export type EventType = keyof EventPayloads;

export type Envelope<T extends EventType> = {
  seq: number;
  /** Server time in ms (env.now). */
  at: number;
  type: T;
  payload: EventPayloads[T];
  commandId: string;
  actor: Actor;
};

export type GameEvent = { [T in EventType]: Envelope<T> }[EventType];
