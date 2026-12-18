// Every event of the architecture "Events" table. An event records what was decided, results included (A1).
// S3 emits the lobby, setup, dealing and introduction-night events; S4, S6, S7 emit the rest.
import type { CardId, PlayerId, ProfileId, RoleId, Side, ThemeId } from './ids.ts';
import type {
  Choice,
  ConfirmedSettings,
  Line,
  LineKey,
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
  NightStarted: { n: number; script: ScriptStep[]; fakeWakePausesMs: number[] };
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
  TimerElapsed: { kind?: TimerKind };
  VoteOpened: { kind: VoteKind; visibility: Visibility; accused: PlayerId[] };
  VoteCountsSet: { counts?: Record<PlayerId, number>; hands?: Record<PlayerId, PlayerId[]> };
  VoteApplied: { outcome: Outcome };
  TallyPosted: Record<string, never>;
  MayorCalled: { choice: 'cancel' | { eliminate: PlayerId }; effective: boolean };
  LotteryShuffled: { redIndex: number };
  LotteryPicked: { playerId: PlayerId; card: 'red' | 'white' };
  Eliminated: { playerId: PlayerId; cause: EliminationCause };
  CardDrawn: { playerId: PlayerId; card: CardId };
  CardChoiceSet: { choice: Choice };
  CardPublished: Record<string, never>;
  NightCalled: Record<string, never>;
  // End
  GameEnded: { winner: Side };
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
