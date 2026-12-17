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

export type PairRequestFrame = { frame: 'pairRequest' };
export type PairDecisionFrame = { frame: 'pairDecision'; requestId: string; allow: boolean };
export type PingFrame = { frame: 'ping'; t0: number };

export type ClientFrame = HelloFrame | CommandFrame | PairRequestFrame | PairDecisionFrame | PingFrame;

// ---- Server -> client ----

export type ViewFrame<V = unknown> = {
  frame: 'view';
  /** Counts this socket's own views only. */
  v: number;
  view: V;
  serverNow: number;
};

export const REFUSAL_KEYS = ['stale', 'notAllowed', 'badCommand', 'noTimer', 'timerRunning', 'timerPaused'] as const;
export type RefusalKey = (typeof REFUSAL_KEYS)[number];

export type Ack = { id: string; ok: true } | { id: string; ok: false; refused: { key: RefusalKey } };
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
