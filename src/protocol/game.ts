// Strict schemas for every God command of the game room (S8 decision 10). Engine commands carry the engine's payload,
// except `createGame` and `addPlayer`, whose ids the server fills in. The engine still checks every value.
import { z } from 'zod';
import type {
  CardId,
  CommandPayloads,
  CommandType,
  EliminationCause,
  MorningItem,
  NightSlot,
  RoleId,
  ThemeId,
} from '../engine/index.ts';

/** True when A and B are the same union of literals (checked at compile time below). */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const same = <A, B>(ok: Same<A, B>) => ok;

const ROLES = [
  'simpleCitizen',
  'doctor',
  'detective',
  'professional',
  'dieHard',
  'mayor',
  'psychiatrist',
  'seller',
  'sleepwalker',
  'godfather',
  'drLecter',
  'joker',
  'simpleMafia',
  'bodyguard',
] as const;
const CARDS = ['greenPath', 'redCarpet', 'beautifulMind', 'insomnia', 'dizziness', 'finalShot'] as const;
const THEMES = ['a', 'b', 'c'] as const;
const ITEMS = ['end', 'dead', 'silenced', 'bought', 'inquiry'] as const;
const CAUSES = ['vote', 'mayor', 'lottery', 'card', 'other'] as const;
same<(typeof ROLES)[number], RoleId>(true);
same<(typeof CARDS)[number], CardId>(true);
same<(typeof THEMES)[number], ThemeId>(true);
same<(typeof ITEMS)[number], MorningItem>(true);
same<(typeof CAUSES)[number], EliminationCause>(true);
same<(typeof ROLES)[number] | 'mafia', NightSlot>(true);

const id = z.string().min(1).max(64);
const role = z.enum(ROLES);
const theme = z.enum(THEMES);
const count = z.number().int().nonnegative().max(100);
const seat = z.number().int().positive().max(100);
/** An emblem avatar (`set:<id>`) or an uploaded photo (`photo:<profileId>-<n>.<jpg|webp>`). */
export const AVATAR = /^(set:[a-z0-9-]{1,32}|photo:[A-Za-z0-9_-]{1,64}-\d{1,6}\.(jpg|webp))$/;
const avatar = z.string().regex(AVATAR).nullable();
export const MAX_NAME = 12;
/** A profile name as typed: trimmed, 1 to 12 characters (UX9); the length is checked by the room. */
const name = z.string().max(64);
const empty = z.object({}).strict();
const obj = <T extends z.ZodRawShape>(shape: T) => z.object(shape).strict();

const settingsPatch = obj({
  roleList: z.array(role).max(20).optional(),
  dealing: z.enum(['auto', 'manual']).optional(),
  nightOrder: z.array(z.enum([...ROLES, 'mafia'])).max(20).optional(),
  firstNight: z.enum(['intro', 'full', 'introDay']).optional(),
  cards: z.array(z.enum(CARDS)).max(6).optional(),
  timersSec: obj({ long: seat.max(600), challenge: seat.max(600), defense: seat.max(600) }).optional(),
  accusationVisibility: z.enum(['open', 'closed']).optional(),
  fastMode: z.boolean().optional(),
});

/** Engine commands whose payload the server completes (S8 decision 10). */
export const FILLED_COMMANDS = ['createGame', 'addPlayer'] as const;
type Filled = (typeof FILLED_COMMANDS)[number];
export type EngineCommandType = Exclude<CommandType, Filled>;

export const ENGINE_PAYLOADS = {
  changeTheme: obj({ theme }),
  removePlayer: obj({ playerId: id }),
  releaseClaim: obj({ playerId: id }),
  changeAvatar: obj({ playerId: id, avatar }),
  changeSettings: obj({ patch: settingsPatch }),
  confirmSetup: empty,
  setSeats: obj({ order: z.array(id).max(20) }),
  moveSeat: obj({ playerId: id, toSeat: seat }),
  deal: empty,
  startNight: empty,
  advanceStep: empty,
  registerRole: obj({ playerId: id, roleId: role.nullable() }),
  startDay: obj({ startSeat: seat }),
  setNightInput: obj({
    step: z.string().min(1).max(64),
    choice: obj({ target: id.nullable(), option: z.string().max(32).optional(), answer: z.enum(['mafia', 'citizen']).optional() }),
  }),
  overrideOutcome: obj({
    line: z.string().min(1).max(64),
    outcome: obj({ key: z.string().min(1).max(64), params: z.record(z.string(), z.union([z.string(), z.number()])).optional() }),
  }),
  confirmNight: empty,
  publishMorningItem: obj({ item: z.enum(ITEMS) }),
  startSpeaker: obj({ playerId: id }),
  startChallenge: obj({ playerId: id }),
  pauseTimer: empty,
  resumeTimer: empty,
  extendTimer: obj({ ms: z.number().int().positive().max(600_000) }),
  timerElapsed: empty,
  openVote: obj({ kind: z.enum(['accusation', 'elimination']), visibility: z.enum(['open', 'closed']).optional() }),
  setVoteCounts: obj({ counts: z.record(id, count) }),
  applyVote: empty,
  postTally: empty,
  callMayor: obj({ choice: z.union([z.literal('pass'), z.literal('cancel'), obj({ eliminate: id })]) }),
  shuffleLottery: empty,
  pickLottery: obj({ playerId: id, card: seat.optional() }),
  eliminate: obj({ playerId: id, cause: z.enum(CAUSES) }),
  callNight: empty,
  drawCard: obj({ playerId: id, card: z.enum(CARDS).optional() }),
  setCardChoice: obj({ choice: obj({ target: id, role: role.optional() }) }),
  publishCard: empty,
  endGame: empty,
  revealRecap: empty,
} satisfies Record<EngineCommandType, z.ZodType>;

const newProfile = obj({ name, avatar });

/** God-only commands the server runs itself, and the engine commands whose ids it fills in. */
export const SERVER_PAYLOADS = {
  createGame: obj({ theme }),
  addPlayer: z.union([obj({ profileId: id }), obj({ newProfile })]),
  undo: empty,
  closeGame: empty,
  editProfile: obj({ profileId: id, name: name.optional(), avatar: avatar.optional() }),
  deleteProfile: obj({ profileId: id }),
};

export type ServerCommandType = keyof typeof SERVER_PAYLOADS;
export type GodCommandType = EngineCommandType | ServerCommandType;

/** The payload types: for engine commands these equal the engine's (see tests/protocol/game-schemas.test.ts). */
export type EnginePayloads = { [T in EngineCommandType]: z.infer<(typeof ENGINE_PAYLOADS)[T]> };
export type ServerPayloads = { [T in ServerCommandType]: z.infer<(typeof SERVER_PAYLOADS)[T]> };

export type GodCommand =
  | { [T in EngineCommandType]: { kind: 'engine'; type: T; payload: CommandPayloads[T] } }[EngineCommandType]
  | { [T in ServerCommandType]: { kind: 'server'; type: T; payload: ServerPayloads[T] } }[ServerCommandType];

const isEngine = (t: string): t is EngineCommandType => Object.hasOwn(ENGINE_PAYLOADS, t);
const isServer = (t: string): t is ServerCommandType => Object.hasOwn(SERVER_PAYLOADS, t);

/** Parses a God command; null when the type is unknown or the payload is malformed. */
export function parseGodCommand(type: string, payload: unknown): GodCommand | null {
  const data = payload === undefined ? {} : payload;
  if (isEngine(type)) {
    const r = ENGINE_PAYLOADS[type].safeParse(data);
    return r.success ? ({ kind: 'engine', type, payload: r.data } as GodCommand) : null;
  }
  if (isServer(type)) {
    const r = SERVER_PAYLOADS[type].safeParse(data);
    return r.success ? ({ kind: 'server', type, payload: r.data } as GodCommand) : null;
  }
  return null;
}
