// The network-check room (D5): a demo timer God can start (60 s), pause, resume and extend (+15 s), and
// the count of connected devices. State is saved before each ack is sent.
import { z } from 'zod';
import type { Ack, NetcheckRefusalKey } from '../../protocol/frames.ts';
import {
  DEMO_DURATION_MS,
  DEMO_EXTEND_MS,
  type DemoTimer,
  type NetcheckView,
} from '../../protocol/netcheck.ts';
import type { Audience, Env, Room, RoomCommand, RoomCtx } from '../gateway/room.ts';

const MAX_ACKS = 500;

const ackSchema = z.union([
  z.object({ id: z.string(), ok: z.literal(true) }).strict(),
  z
    .object({
      id: z.string(),
      ok: z.literal(false),
      refused: z.object({ key: z.enum(['stale', 'notAllowed', 'badCommand', 'noTimer', 'timerRunning', 'timerPaused']) }).strict(),
    })
    .strict(),
]);

const stateSchema = z
  .object({
    run: z.number().int().nonnegative(),
    timer: z
      .object({
        durationMs: z.number(),
        endsAt: z.number().optional(),
        pausedRemainingMs: z.number().optional(),
        ended: z.boolean().optional(),
      })
      .strict()
      .nullable(),
    acks: z.array(z.tuple([z.string(), ackSchema])),
  })
  .strict();

type State = { run: number; timer: DemoTimer | null; acks: Map<string, Ack> };

export type NetcheckRoomDeps = {
  load: () => unknown;
  save: (data: unknown) => void;
  /** The join address, http://<lan>:<port>/, and its QR code as SVG, for the public view. */
  address: string;
  joinQrSvg: string;
};

const emptyPayload = (payload: unknown) =>
  payload === undefined ||
  (payload !== null && typeof payload === 'object' && !Array.isArray(payload) && Object.keys(payload).length === 0);

export function createNetcheckRoom(deps: NetcheckRoomDeps): Room {
  let state: State = { run: 0, timer: null, acks: new Map() };
  try {
    const parsed = stateSchema.safeParse(deps.load());
    if (parsed.success) {
      state = { run: parsed.data.run, timer: parsed.data.timer, acks: new Map(parsed.data.acks as [string, Ack][]) };
    }
  } catch {
    // An unreadable demo file starts a fresh demo: it holds nothing worth keeping.
  }

  const persist = () =>
    deps.save({ run: state.run, timer: state.timer, acks: [...state.acks.entries()] });

  const remember = (ack: Ack) => {
    state.acks.set(ack.id, ack);
    while (state.acks.size > MAX_ACKS) state.acks.delete(state.acks.keys().next().value as string);
  };

  const running = (t: DemoTimer | null): t is DemoTimer & { endsAt: number } =>
    !!t && !t.ended && t.endsAt !== undefined;
  const paused = (t: DemoTimer | null): t is DemoTimer & { pausedRemainingMs: number } =>
    !!t && !t.ended && t.pausedRemainingMs !== undefined;

  const apply = (command: RoomCommand, now: number): NetcheckRefusalKey | null => {
    if (!emptyPayload(command.payload)) return 'badCommand';
    const t = state.timer;
    switch (command.type) {
      case 'start':
        if (running(t)) return 'timerRunning';
        if (paused(t)) return 'timerPaused';
        state.run += 1;
        state.timer = { durationMs: DEMO_DURATION_MS, endsAt: now + DEMO_DURATION_MS };
        return null;
      case 'pause':
        if (paused(t)) return 'timerPaused';
        if (!running(t)) return 'noTimer';
        state.timer = { durationMs: t.durationMs, pausedRemainingMs: Math.max(0, t.endsAt - now) };
        return null;
      case 'resume':
        if (running(t)) return 'timerRunning';
        if (!paused(t)) return 'noTimer';
        state.timer = { durationMs: t.durationMs, endsAt: now + t.pausedRemainingMs };
        return null;
      case 'extend':
        if (running(t)) {
          state.timer = { durationMs: t.durationMs + DEMO_EXTEND_MS, endsAt: t.endsAt + DEMO_EXTEND_MS };
          return null;
        }
        if (paused(t)) {
          state.timer = {
            durationMs: t.durationMs + DEMO_EXTEND_MS,
            pausedRemainingMs: t.pausedRemainingMs + DEMO_EXTEND_MS,
          };
          return null;
        }
        return 'noTimer';
      default:
        return 'badCommand';
    }
  };

  return {
    stepKey: () => `run:${state.run}`,

    viewFor(audience: Audience, ctx: RoomCtx): NetcheckView {
      // Built field by field for each audience; nothing is copied from state wholesale.
      const timer = state.timer ? { ...state.timer } : null;
      const connected = { god: ctx.connected.god, player: ctx.connected.player, public: ctx.connected.public };
      switch (audience.kind) {
        case 'god':
          return {
            kind: 'netcheck',
            audience: 'god',
            timer,
            connected,
            step: `run:${state.run}`,
            pairRequests: ctx.pairRequests.map((r) => ({ requestId: r.requestId, since: r.since })),
          };
        case 'player':
          return { kind: 'netcheck', audience: 'player', timer, connected };
        case 'public':
          return { kind: 'netcheck', audience: 'public', timer, connected, address: deps.address, joinQrSvg: deps.joinQrSvg };
      }
    },

    handle(command: RoomCommand, env: Env): Ack {
      const refusal = apply(command, env.now);
      const ack: Ack = refusal ? { id: command.id, ok: false, refused: { key: refusal } } : { id: command.id, ok: true };
      remember(ack);
      persist();
      return ack;
    },

    join: (frame) => ({ ack: { id: frame.id, ok: false, refused: { key: 'noGame' } } }),

    storedAck: (id) => state.acks.get(id),

    runningTimer: () => (running(state.timer) ? { endsAt: state.timer.endsAt } : null),

    elapse(env: Env) {
      const t = state.timer;
      if (!running(t) || t.endsAt > env.now) return;
      state.timer = { durationMs: t.durationMs, endsAt: t.endsAt, ended: true };
      persist();
    },
  };
}
