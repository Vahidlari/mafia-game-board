// Client <-> server frames over the one WebSocket at /ws (architecture "Protocol", A4).
// Every frame is a JSON object; `frame` names its kind.

/** Which page the socket was opened from. It only picks among views that need no privilege. */
export type Entry = 'player' | 'god' | 'screen';

// ---- Client -> server ----

export type HelloFrame = {
  frame: 'hello';
  clientId: string;
  entry: Entry;
  token?: string;
  /** Six digits, from the QR URL /god#pair=<code> or typed as a PIN. */
  pairCode?: string;
};

export type CommandFrame = {
  frame: 'command';
  /** UUID made on the client; a resend with the same id gets the stored ack. */
  id: string;
  type: string;
  payload: unknown;
  /** The step the tap was made on; a mismatch is refused with `stale`. */
  at: string;
};

/** A phone claims a saved profile, or makes a new one, for the current game (UX8). Answered by `ack` + `session`. */
export type JoinFrame =
  | { frame: 'join'; id: string; profileId: string }
  | { frame: 'join'; id: string; newProfile: { name: string; avatar: string | null } };

export type PairRequestFrame = { frame: 'pairRequest' };
export type PairDecisionFrame = { frame: 'pairDecision'; requestId: string; allow: boolean };
export type PingFrame = { frame: 'ping'; t0: number };

export type ClientFrame = HelloFrame | CommandFrame | JoinFrame | PairRequestFrame | PairDecisionFrame | PingFrame;

// ---- Server -> client ----

export type ViewFrame<V = unknown> = {
  frame: 'view';
  /** Counts this socket's own views only. */
  v: number;
  view: V;
  serverNow: number;
};

/** The netcheck room's refusal keys (S1). The game room also uses the engine's keys and `SERVER_KEYS` (keys.ts). */
export const REFUSAL_KEYS = ['stale', 'notAllowed', 'badCommand', 'noTimer', 'timerRunning', 'timerPaused'] as const;
export type NetcheckRefusalKey = (typeof REFUSAL_KEYS)[number];
/** Any refusal key (S8 widened `ack.refused`): the netcheck room's, the engine's, or `SERVER_KEYS`. */
export type RefusalKey = string;

/** A refusal: `fa.json` turns `refusal.<key>` into Persian, filled with `params`. */
export type Refusal = { key: RefusalKey; params?: Record<string, string | number> };

export type Ack = { id: string; ok: true } | { id: string; ok: false; refused: Refusal };
export type AckFrame = { frame: 'ack' } & Ack;

export type PongFrame = { frame: 'pong'; t0: number; serverNow: number };

/** Delivers a token to store, or `null` to forget the stored one. */
export type SessionFrame = { frame: 'session'; token: string | null };

export type ServerFrame = ViewFrame | AckFrame | PongFrame | SessionFrame;

// ---- Views that the gateway itself builds ----

export type UnpairedStatus = 'idle' | 'badCode' | 'pending' | 'rejected' | 'locked';
export type UnpairedView = { kind: 'unpaired'; status: UnpairedStatus };

export type PairRequest = { requestId: string; since: number };

/** WebSocket close code for a frame that breaks the protocol. */
export const CLOSE_PROTOCOL = 4400;
/** Largest inbound frame, in bytes. */
export const MAX_PAYLOAD = 64 * 1024;
