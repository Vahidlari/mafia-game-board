// Game state (architecture "Game state"), with the deltas reported in plans/S3/plan.md: `seq`, `confirmed`,
// night order slots that include the mafia team step. S4, S6 and S7 extend the phase, script and day types.
import type { CardId, PlayerId, ProfileId, RoleId, Side, ThemeId } from './ids.ts';
import type { NightSlot } from './roles.ts';

/** A reason, warning or note: `fa.json` turns the key into Persian; role params hold role ids. */
export type Reason = { key: string; params?: Record<string, string | number> };

export type Phase = 'lobby' | 'dealt' | 'night' | 'day';

export type Settings = {
  /** Special roles and any Simple mafia; the remaining seats are Simple citizens. */
  roleList: RoleId[];
  dealing: 'auto' | 'manual';
  nightOrder: NightSlot[];
  firstNight: 'intro' | 'full' | 'introDay';
  /** Enabled last-move cards; empty = deck off. */
  cards: CardId[];
  timersSec: { long: number; challenge: number; defense: number };
  accusationVisibility: 'open' | 'closed';
  fastMode: boolean;
};

/** Settings as confirmed: with the lobby's player count at that moment. */
export type ConfirmedSettings = Settings & { playerCount: number };

export type Player = {
  id: PlayerId;
  profileId: ProfileId;
  name: string;
  avatar: string | null;
  hasPhone: boolean;
  /** Seat number from 1, or null while unseated. */
  seat: number | null;
  /** Dealt (automatic) or registered (manual) role. */
  role?: RoleId;
  alive: boolean;
  uses: Record<string, number>;
  shieldBroken: boolean;
  bought: boolean;
  silencedDay?: number;
  dizzyUntil?: { night: number; day: number };
};

/** One step of God's night script. S3: the introduction night; S4 adds the action steps. */
export type ScriptStep = { kind: 'introMafia' } | { kind: 'introRole'; roleId: RoleId };

/** `<cursor>:<kind>` of a script step. */
export type StepKey = string;
/** A night choice: a target, or null for "no action" (S4 refines). */
export type Choice = { target: PlayerId | null; option?: string };
/** A resolution line of the morning (S4 refines). */
export type LineKey = string;
export type Outcome = { key: string; params?: Record<string, string | number> };

export type NightRecord = {
  /** 0 = the introduction night. */
  n: number;
  steps: ScriptStep[];
  cursor: number;
  inputs: Record<StepKey, Choice>;
  overrides: Record<LineKey, Outcome>;
  fakeWakePausesMs: number[];
};

export type DayRecord = { n: number; startSeat: number };

export type MorningItem = 'end' | 'dead' | 'silenced' | 'bought' | 'inquiry';

export type Published = {
  morning: MorningItem[];
  tally?: Record<PlayerId, number>;
  outcome?: Outcome;
  card?: CardId;
  lottery?: { picked: PlayerId[] };
};

export type TimerKind = 'long' | 'challenge' | 'defense';
export type Timer = {
  kind: TimerKind;
  playerId: PlayerId;
  durationMs: number;
  endsAt?: number;
  pausedRemainingMs?: number;
  /** The paused long turn during a challenge (R26). */
  resumes?: Timer;
};

export type Game = {
  id: string;
  /** Number of events applied; the next event's seq. */
  seq: number;
  theme: ThemeId;
  settings: Settings;
  phase: Phase;
  /** Present while the setup is confirmed; any lobby or settings change drops it. */
  confirmed?: { warnings: Reason[]; playerCount: number };
  players: Player[];
  /** Seat order, seat 1 first. */
  seats: PlayerId[];
  deck: CardId[];
  drawn: CardId[];
  publicRoles: Record<PlayerId, RoleId>;
  inquiryLists: RoleId[][];
  night?: NightRecord;
  day?: DayRecord;
  timer?: Timer;
  published: Published;
  winHint?: Side;
  ended?: { winner: Side };
};
