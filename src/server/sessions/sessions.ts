// God sessions, player tokens and God pairing (A10). The pairing code lives in memory only: a new one
// at each start and on `g`; it works once; too many wrong tries void it.
import { randomBytes as nodeRandomBytes, randomInt as nodeRandomInt, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { PairRequest } from '../../protocol/frames.ts';

export const MAX_WRONG_CODES = 10;

const persistedSchema = z
  .object({
    godTokens: z.array(z.string().min(1)),
    playerTokens: z.array(z.object({ token: z.string().min(1), playerId: z.string().min(1) }).strict()),
  })
  .strict();
export type PersistedSessions = z.infer<typeof persistedSchema>;

export type TokenAudience = { kind: 'god' } | { kind: 'player'; playerId: string };

export type CodeResult = { kind: 'paired'; token: string } | { kind: 'badCode' } | { kind: 'locked'; justLocked: boolean };

export type SessionDeps = {
  /** Returns the stored data, `undefined` when there is none; may throw when it is unreadable. */
  load: () => unknown;
  save: (data: PersistedSessions) => void;
  randomBytes?: (n: number) => Uint8Array;
  randomInt?: (max: number) => number;
};

export type Sessions = {
  /** True when stored sessions existed but could not be read, so everyone must pair or join again. */
  readonly wasReset: boolean;
  readonly locked: boolean;
  audienceOf(token: string): TokenAudience | null;
  /** The current pairing code, or `null` once used. */
  code(): string | null;
  newCode(): string;
  tryCode(code: string): CodeResult;
  issueGodToken(): string;
  issuePlayerToken(playerId: string): string;
  /** Drops every token of this player (God released the claim). */
  revokePlayer(playerId: string): void;
  /** Player ids that hold a token (S8 decision 4: claims live here, not in the engine). */
  claimed(): Set<string>;
  /** Keeps only the tokens of these players (a new or closed game, a removed or undone player). */
  prune(playerIds: Iterable<string>): void;
  addRequest(now: number): PairRequest;
  hasRequest(requestId: string): boolean;
  dropRequest(requestId: string): void;
  requests(): PairRequest[];
};

export function createSessions(deps: SessionDeps): Sessions {
  const bytes = deps.randomBytes ?? ((n: number) => nodeRandomBytes(n));
  const int = deps.randomInt ?? ((max: number) => nodeRandomInt(max));
  const token = () => Buffer.from(bytes(24)).toString('base64url');

  let wasReset = false;
  let data: PersistedSessions = { godTokens: [], playerTokens: [] };
  try {
    const raw = deps.load();
    if (raw !== undefined) {
      const parsed = persistedSchema.safeParse(raw);
      if (parsed.success) data = parsed.data;
      else wasReset = true;
    }
  } catch {
    wasReset = true;
  }

  let code: string | null = null;
  let wrong = 0;
  let locked = false;
  const requests: PairRequest[] = [];
  let requestCounter = 0;

  const save = () => deps.save(data);

  const self: Sessions = {
    get wasReset() {
      return wasReset;
    },
    get locked() {
      return locked;
    },
    audienceOf(t) {
      if (data.godTokens.includes(t)) return { kind: 'god' };
      const player = data.playerTokens.find((p) => p.token === t);
      return player ? { kind: 'player', playerId: player.playerId } : null;
    },
    code: () => (locked ? null : code),
    newCode() {
      code = String(int(1_000_000)).padStart(6, '0');
      wrong = 0;
      locked = false;
      return code;
    },
    tryCode(attempt) {
      if (locked) return { kind: 'locked', justLocked: false };
      if (code !== null && equal(attempt, code)) {
        code = null;
        wrong = 0;
        return { kind: 'paired', token: self.issueGodToken() };
      }
      if (code === null) return { kind: 'badCode' };
      wrong += 1;
      if (wrong >= MAX_WRONG_CODES) {
        locked = true;
        code = null;
        return { kind: 'locked', justLocked: true };
      }
      return { kind: 'badCode' };
    },
    issueGodToken() {
      const t = token();
      data = { ...data, godTokens: [...data.godTokens, t] };
      save();
      return t;
    },
    issuePlayerToken(playerId) {
      const t = token();
      data = { ...data, playerTokens: [...data.playerTokens, { token: t, playerId }] };
      save();
      return t;
    },
    revokePlayer(playerId) {
      self.prune([...self.claimed()].filter((id) => id !== playerId));
    },
    claimed: () => new Set(data.playerTokens.map((p) => p.playerId)),
    prune(playerIds) {
      const keep = new Set(playerIds);
      const playerTokens = data.playerTokens.filter((p) => keep.has(p.playerId));
      if (playerTokens.length === data.playerTokens.length) return;
      data = { ...data, playerTokens };
      save();
    },
    addRequest(now) {
      requestCounter += 1;
      const request = { requestId: `r${requestCounter}-${Buffer.from(bytes(6)).toString('base64url')}`, since: now };
      requests.push(request);
      return request;
    },
    hasRequest: (id) => requests.some((r) => r.requestId === id),
    dropRequest(id) {
      const i = requests.findIndex((r) => r.requestId === id);
      if (i >= 0) requests.splice(i, 1);
    },
    requests: () => requests.map((r) => ({ ...r })),
  };
  return self;
}

function equal(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
