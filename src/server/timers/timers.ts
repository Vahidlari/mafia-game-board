// The timer service (architecture "Timers"): at most one timeout, armed for the running timer's end.
// A timer that is already due (it ran out while the server was down) fires at once.

export type TimerDeps = {
  now: () => number;
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
};

export type TimerService = {
  /** Replaces any armed timeout. `null` disarms. */
  arm(endsAt: number | null, onFire: () => void): void;
  stop(): void;
};

export function createTimerService(deps: TimerDeps): TimerService {
  let handle: unknown = null;
  const disarm = () => {
    if (handle !== null) deps.clearTimeout(handle);
    handle = null;
  };
  return {
    arm(endsAt, onFire) {
      disarm();
      if (endsAt === null) return;
      const delay = endsAt - deps.now();
      if (delay <= 0) {
        onFire();
        return;
      }
      handle = deps.setTimeout(() => {
        handle = null;
        onFire();
      }, delay);
    },
    stop: disarm,
  };
}
