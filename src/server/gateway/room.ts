// The Room interface (D5): what the gateway needs from the netcheck room and the game room.
import type { Ack, JoinFrame } from '../../protocol/frames.ts';

/** Who a socket is. `playerId` is null for a phone that has not joined (the join view). */
export type Audience = { kind: 'god' } | { kind: 'player'; playerId: string | null } | { kind: 'public' };

export type RoomCtx = {
  connected: { god: number; player: number; public: number };
  pairRequests: { requestId: string; since: number }[];
  /** Player ids that hold a token (S8 decision 4). */
  claimed: ReadonlySet<string>;
};

export type Env = { now: number };

export type RoomCommand = { id: string; type: string; payload: unknown; at: string };

/** A join's context: the phone's current player id (if any) and the claimed players. */
export type JoinCtx = { current: string | null; claimed: ReadonlySet<string> };

export interface Room {
  /** The step that `command.at` must name. */
  stepKey(): string;
  /** Builds the view this audience may see, from allowed fields only. */
  viewFor(audience: Audience, ctx: RoomCtx): unknown;
  /** Applies a God command (step already checked) and persists before returning its ack. `actor` is `god:<id>`. */
  handle(command: RoomCommand, env: Env, actor: string): Ack;
  /** A phone joins (UX8); `playerId` is set when the gateway must issue a player token for it. */
  join(frame: JoinFrame, env: Env, ctx: JoinCtx): { ack: Ack; playerId?: string };
  storedAck(id: string): Ack | undefined;
  runningTimer(): { endsAt: number } | null;
  /** Internal: the running timer reached its end. */
  elapse(env: Env): void;
}
