// The Room interface (D5): what the gateway needs from the netcheck room now and the game room later.
import type { Ack } from '../../protocol/frames.ts';

/** Who a socket is. `playerId` is null for a phone that has not joined (the join view). */
export type Audience = { kind: 'god' } | { kind: 'player'; playerId: string | null } | { kind: 'public' };

export type RoomCtx = {
  connected: { god: number; player: number; public: number };
  pairRequests: { requestId: string; since: number }[];
};

export type Env = { now: number };

export type RoomCommand = { id: string; type: string; payload: unknown; at: string };

export interface Room {
  /** The step that `command.at` must name. */
  stepKey(): string;
  /** Builds the view this audience may see, from allowed fields only. */
  viewFor(audience: Audience, ctx: RoomCtx): unknown;
  /** Applies a God command (step already checked) and persists before returning its ack. */
  handle(command: RoomCommand, env: Env): Ack;
  storedAck(id: string): Ack | undefined;
  runningTimer(): { endsAt: number } | null;
  /** Internal: the running timer reached its end. */
  elapse(env: Env): void;
}
