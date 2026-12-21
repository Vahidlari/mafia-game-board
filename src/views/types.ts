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

/** Who a socket is; `playerId` null is a phone that has not joined. */
export type ViewAudience = { kind: 'god' } | { kind: 'player'; playerId: string | null } | { kind: 'public' };

export type ProfileEntry = { profileId: ProfileId; name: string; avatar: string | null };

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
  profiles: ProfileEntry[];
  claimed: PlayerId[];
  lastTheme: ThemeId;
  pairRequests: { requestId: string; since: number }[];
  connected: { god: number; player: number; public: number };
  undo: { commandId: string; type: string } | null;
  log: GameEvent[];
  address: string;
};

export type View = PlayerView | PublicView | JoinView | GodView;
