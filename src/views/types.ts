// View types (architecture "Audience filtering", S8). Player and public views hold roles only in `ownRole` and
// `publicRole`, so a leak would need a typed field added on purpose.
import type {
  CardId,
  DayOutcome,
  DayStage,
  Game,
  GameEvent,
  LotteryPick,
  MorningItem,
  Phase,
  PlayerId,
  ProfileId,
  RoleId,
  Side,
  ThemeId,
  TimerKind,
} from '../engine/index.ts';
import type { Recap } from '../engine/recap.ts';

/** The recap after the end (S17), as views send it: theme, player and public code may not import the engine. */
export type RecapItemView =
  | { kind: 'act'; act: 'mafiaShot' | 'finalShot' | 'dizziness' | 'save' | 'mark' | 'ask' | 'shoot' | 'silence' | 'buy' | 'sacrifice' | 'inquiry'; by?: PlayerId; target?: PlayerId; answer?: Side; void?: true }
  | { kind: 'died'; who: PlayerId }
  | { kind: 'saved'; who: PlayerId; how: 'save' | 'lecter' | 'shield' | 'sacrifice' | 'god' }
  | { kind: 'challenge'; who: PlayerId }
  | { kind: 'defense'; who: PlayerId[] }
  | { kind: 'stays'; who: PlayerId }
  | { kind: 'tie'; who: PlayerId[] }
  | { kind: 'noElimination' }
  | { kind: 'out'; who: PlayerId; cause: 'vote' | 'power' | 'lottery' | 'card' | 'other' }
  | { kind: 'mayorCall'; pick: 'pass' | 'cancel' | 'eliminate'; target?: PlayerId; void?: true }
  | { kind: 'card'; who: PlayerId; card: CardId; target?: PlayerId; right?: boolean };
export type RecapRoundView = { phase: 'night' | 'day'; n: number; insomnia?: true; items: RecapItemView[] };
export type RecapView = { winner: Side | null; rounds: RecapRoundView[] };

/** A finished game in God's history list (S17). */
export type HistoryView = {
  gameId: string;
  endedAt: number;
  theme: ThemeId;
  winner: Side;
  players: { name: string; avatar: string | null; seat: number | null; alive: boolean; role: RoleId | null }[];
};

/** A history file as the room keeps it: the fields of `HistoryView` and more; views copy only the allowed ones. */
export type HistoryCtxEntry = HistoryView & { players: (HistoryView['players'][number] & Record<string, unknown>)[] };

/** Who a socket is; `playerId` null is a phone that has not joined. */
export type ViewAudience = { kind: 'god' } | { kind: 'player'; playerId: string | null } | { kind: 'public' };

export type ProfileEntry = { profileId: ProfileId; name: string; avatar: string | null };
/** A saved profile in God's view; `games`: his finished games, when any (S17). */
export type GodProfileEntry = ProfileEntry & { games?: number };

/** What the server knows besides the game: the room's address, saved profiles, claims and connections. */
export type ViewCtx = {
  address: string;
  joinQrSvg: string;
  profiles: ProfileEntry[];
  /** Player ids of the current game claimed by a phone (S8 decision 4). */
  claimed: ReadonlySet<string>;
  lastTheme: ThemeId;
  pairRequests: { requestId: string; since: number }[];
  connected: { god: number; player: number; public: number };
  /** The game's events (God's log shows the last 30). */
  log: readonly GameEvent[];
  /** What undo would remove now, or null. */
  undoable: { commandId: string; type: string } | null;
  /** The game's recap once it has ended (S17); views add it only after the end. */
  recap?: Recap;
  /** Finished games, newest first (God's view, only with no game open). */
  history?: readonly HistoryCtxEntry[];
  /** Finished games per profile id. */
  gamesByProfile?: Readonly<Record<string, number>>;
};

export type RosterEntry = { id: PlayerId; name: string; avatar: string | null; seat: number | null; alive: boolean; publicRole?: RoleId };

export type TimerView = { kind: TimerKind; playerId: PlayerId; durationMs: number; endsAt?: number; pausedRemainingMs?: number };

/** A published morning item: who (dead, silenced, bought) or which roles (inquiry, no names). */
export type MorningView = { item: MorningItem; players?: PlayerId[]; roles?: RoleId[] };

export type PlayerView = {
  kind: 'game';
  audience: 'player';
  theme: ThemeId;
  phase: Phase;
  /** By day the current day; in the morning the day it opens (S19). */
  dayNumber?: number;
  /** At night the current night (0 = the introduction night); in the morning the night just ended (S19). */
  nightNumber?: number;
  me?: { id: PlayerId; name: string; avatar: string | null; seat: number | null; alive: boolean; ownRole?: RoleId };
  roster?: RosterEntry[];
  speaker?: PlayerId;
  timer?: TimerView;
  card?: { card: CardId; published: boolean };
  morning?: MorningView[];
  ended?: { winner: Side };
  /** After the end only (S17). */
  recap?: RecapView;
};

export type PublicView = {
  kind: 'game';
  audience: 'public';
  theme: ThemeId;
  /** `none`: no game (the join address and QR). */
  phase: Phase | 'none';
  /** Kept for theme B's board: equals `nightNumber` at night and in the morning, `dayNumber` by day. */
  n?: number;
  /** By day the current day; in the morning the day it opens (S19). */
  dayNumber?: number;
  /** At night the current night (0 = the introduction night); in the morning the night just ended (S19). */
  nightNumber?: number;
  address?: string;
  joinQrSvg?: string;
  roster?: RosterEntry[];
  day?: {
    n: number;
    stage: DayStage;
    speaker?: PlayerId;
    challenged?: PlayerId;
    /** The player whose long turn waits during the running challenge (S22). */
    waiting?: PlayerId;
    queue: PlayerId[];
    vote?: { kind: 'accusation' | 'elimination'; visibility: 'open' | 'closed'; accused: PlayerId[] };
  };
  timer?: TimerView;
  morning?: MorningView[];
  tally?: Record<PlayerId, number>;
  outcome?: DayOutcome;
  lottery?: { tied: PlayerId[]; picks: LotteryPick[] };
  /** The card God published today; by day only (S20). */
  card?: CardId;
  ended?: { winner: Side };
  /** After the end only (S17). */
  recap?: RecapView;
};

export type JoinView = {
  kind: 'join';
  theme: ThemeId;
  game: 'none' | 'lobby' | 'running';
  profiles: { profileId: ProfileId; name: string; avatar: string | null; claimed: boolean }[];
};

export type GodView = {
  kind: 'game';
  audience: 'god';
  /** The step key that `command.at` must name (S8 decision 7). */
  step: string;
  game: Game | null;
  profiles: GodProfileEntry[];
  claimed: PlayerId[];
  lastTheme: ThemeId;
  pairRequests: { requestId: string; since: number }[];
  connected: { god: number; player: number; public: number };
  undo: { commandId: string; type: string } | null;
  log: GameEvent[];
  address: string;
  /** The full recap, after the end only (S17). */
  recap?: RecapView;
  /** Finished games, newest first, the last 50; only with no game open (S17). */
  history?: HistoryView[];
};

export type View = PlayerView | PublicView | JoinView | GodView;
