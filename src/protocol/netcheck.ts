// Views of the network-check room (D5): a demo timer God can run, and connected-device counts.

/** A server-owned timer: `endsAt` (server ms) while running, `pausedRemainingMs` while paused. */
export type DemoTimer = {
  durationMs: number;
  endsAt?: number;
  pausedRemainingMs?: number;
  ended?: boolean;
};

export type ConnectedCounts = { god: number; player: number; public: number };

type NetcheckBase = { kind: 'netcheck'; timer: DemoTimer | null; connected: ConnectedCounts };

export type NetcheckGodView = NetcheckBase & {
  audience: 'god';
  /** The step key that `command.at` must name. */
  step: string;
  pairRequests: { requestId: string; since: number }[];
};

export type NetcheckPlayerView = NetcheckBase & { audience: 'player' };

export type NetcheckPublicView = NetcheckBase & {
  audience: 'public';
  /** The join address, http://<lan>:<port>/ */
  address: string;
  joinQrSvg: string;
};

export type NetcheckView = NetcheckGodView | NetcheckPlayerView | NetcheckPublicView;

export const NETCHECK_COMMANDS = ['start', 'pause', 'resume', 'extend'] as const;
export type NetcheckCommandType = (typeof NETCHECK_COMMANDS)[number];

export const DEMO_DURATION_MS = 60_000;
export const DEMO_EXTEND_MS = 15_000;
