// Game state (architecture "Game state"), with the deltas reported in plans/S3/plan.md: `seq`, `confirmed`,
// night order slots that include the mafia team step. S4 adds the morning phase, the night action steps and
// the resolution lines (plans/S4/plan.md); S6 the day record, outcomes and timers (plans/S6/plan.md); S7 the
// last-move draws, the card step and the Insomnia night (plans/S7/plan.md).
import type { CardId, PlayerId, ProfileId, RoleId, Side, ThemeId } from './ids.ts';
import type { NightEffects } from './events.ts';
import type { NightSlot } from './roles.ts';

/** A reason, warning or note: `fa.json` turns the key into Persian; role params hold role ids. */
export type Reason = { key: string; params?: Record<string, string | number> };

/** `morning`: the night is confirmed and its morning items are being published (S4). */
export type Phase = 'lobby' | 'dealt' | 'night' | 'morning' | 'day';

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

/**
 * One step of God's night script. Introduction steps take no input. Action steps carry their static fake-wake
 * reason (`dead`, `noUses`, `abilitySold`) or null; `stepStatus` adds `sleepwalkerNight` during the night.
 */
export type ScriptStep =
  | { kind: 'introMafia' }
  /** The first step of a Final Shot or Dizziness night: the drawer wakes alone (R14, R19); never a fake wake. */
  | { kind: 'card'; card: CardId; playerId: PlayerId }
  | { kind: 'introRole'; roleId: RoleId }
  | { kind: 'mafia'; fake: Reason | null }
  | { kind: 'role'; roleId: RoleId; fake: Reason | null };

/** `<index>:<roleId | mafia | card | introMafia | introRole>` of a script step. */
export type StepKey = string;
/** A night choice: a target, or null for "no action"; `option: 'use'` for steps without targets. */
/** `answer`: on the Detective's step, the answer God gave by gesture when the input was set (plan decision 6). */
export type Choice = { target: PlayerId | null; option?: string; answer?: 'mafia' | 'citizen' };
/** `death:<id>`, `shield:<id>`, `silence:<id>`, `purchase:<id>`, `inquiry:<id>`, `answer:<id>` or `dizzy:<id>`. */
export type LineKey = string;
/** A line's outcome: `outcome.<key>` in fa.json. */
export type Outcome = { key: string; params?: Record<string, string | number> };
/** One resolution line God sees before confirming: who, what happens, and why (`line.<key>`). */
export type Line = { key: LineKey; subject: PlayerId; outcome: Outcome; reason: Reason };
/** An advisor chip on a tile or step (`chip.<key>`). */
export type Chip = Reason & { tone: 'neutral' | 'amber' };

export type NightRecord = {
  /** 0 = the introduction night. */
  n: number;
  steps: ScriptStep[];
  cursor: number;
  inputs: Record<StepKey, Choice>;
  overrides: Record<LineKey, Outcome>;
  /** One suggested pause per step, 5000–9000 ms. */
  fakeWakePausesMs: number[];
  /** Set when God confirms the night: the effects applied and the lines as confirmed. */
  confirmed?: { effects: NightEffects; lines: Line[] };
  /** An Insomnia night (R15): no steps, confirmed with the call. */
  insomnia?: boolean;
};

/** The drawer's choice: a living player, and for Beautiful Mind the role named (R17, R18, R20). */
export type CardChoice = { target: PlayerId; role?: RoleId };

/** One day's draw (S7 decision 9): God-only until S8 builds the views. */
export type LastMove = { day: number; playerId: PlayerId; card: CardId; choice?: CardChoice; published: boolean };

/** The day's stage (S6 decision 2). Out-of-order commands are refused `wrongStage`. */
export type DayStage = 'speaking' | 'accusation' | 'defense' | 'elimination' | 'lottery' | 'over';

/** The result of a vote or of an effective Mayor call (S6 decisions 3, 6). */
export type DayOutcome =
  | { kind: 'defense'; players: PlayerId[] }
  | { kind: 'nobody' }
  | { kind: 'eliminated' | 'stays'; playerId: PlayerId }
  | { kind: 'tie'; players: PlayerId[] }
  | { kind: 'mayorEliminated'; playerId: PlayerId }
  | { kind: 'mayorCancel' };

export type MayorChoice = 'pass' | 'cancel' | { eliminate: PlayerId };

export type LotteryPick = { playerId: PlayerId; card: number | null; red: boolean };

export type DayVote = {
  /** The seq of its VoteOpened event. */
  id: number;
  kind: 'accusation' | 'elimination';
  visibility: 'open' | 'closed';
  accused: PlayerId[];
  /** Counted hands per accused, as God entered them. */
  counts: Record<PlayerId, number>;
  posted: boolean;
  applied: boolean;
};

export type DayRecord = {
  n: number;
  startSeat: number;
  /** The introduction day (R30): speaking and challenges only. */
  intro: boolean;
  stage: DayStage;
  /** The current or last speaker (long turn or defense turn). Since S22 challenges do not belong to him. */
  speaker?: PlayerId;
  /** Long turns given. */
  spoke: PlayerId[];
  /** Unused since S22 (challenges are one per player per round, not one per speaker): always empty. */
  granted: PlayerId[];
  /** Players who took a challenge this round. */
  taken: PlayerId[];
  vote?: DayVote;
  /** Sent to defense by the accusation vote (with any player added by a card), seat order from the start seat. */
  defense: PlayerId[];
  /** Defense turns given. */
  defended: PlayerId[];
  mayor?: { choice: MayorChoice; effective: boolean };
  lottery?: { tied: PlayerId[]; redIndex?: number; picks: LotteryPick[] };
  /** The day elimination (vote, lottery or Mayor) that S7 draws the card for. */
  eliminated?: { playerId: PlayerId; cause: 'vote' | 'lottery' | 'mayor' };
};

export type MorningItem = 'end' | 'dead' | 'silenced' | 'bought' | 'inquiry';

/** What the public may see (S8 builds the views from it): the tally only after God posts it, never `redIndex`. */
export type Published = {
  morning: MorningItem[];
  tally?: Record<PlayerId, number>;
  outcome?: DayOutcome;
  card?: CardId;
  lottery?: { tied: PlayerId[]; picks: LotteryPick[] };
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
  /** Every draw of the game, in order (S7 decision 9). */
  lastMoves: LastMove[];
  publicRoles: Record<PlayerId, RoleId>;
  inquiryLists: RoleId[][];
  night?: NightRecord;
  day?: DayRecord;
  timer?: Timer;
  published: Published;
  winHint?: Side;
  /** `revealed`: God showed the full recap to every screen (S23). */
  ended?: { winner: Side; revealed?: true };
};
