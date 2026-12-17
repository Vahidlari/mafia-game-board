// Clock offset between this device and the server (A5), and the remaining time of a server-owned timer.

export type ClockSample = { offsetMs: number; rttMs: number };

/** Median offset of the 5 samples with the lowest round-trip time; `null` with no samples. */
export function clockOffset(samples: readonly ClockSample[]): number | null {
  if (!samples.length) return null;
  const best = [...samples]
    .sort((a, b) => a.rttMs - b.rttMs)
    .slice(0, 5)
    .map((s) => s.offsetMs)
    .sort((a, b) => a - b);
  const mid = Math.floor(best.length / 2);
  return best.length % 2 ? best[mid] : (best[mid - 1] + best[mid]) / 2;
}

/** One ping/pong: the server's clock was `serverNow` halfway between sending at `t0` and receiving at `t1`. */
export function sampleOf(t0: number, t1: number, serverNow: number): ClockSample {
  return { offsetMs: serverNow - (t0 + t1) / 2, rttMs: t1 - t0 };
}

export type TimerLike = { endsAt?: number; pausedRemainingMs?: number; ended?: boolean };

/** Milliseconds left on a server timer, drawn from the local clock plus the offset. */
export function remainingMs(timer: TimerLike, offsetMs: number, now: number): number {
  if (timer.ended) return 0;
  if (timer.pausedRemainingMs !== undefined) return timer.pausedRemainingMs;
  if (timer.endsAt !== undefined) return Math.max(0, timer.endsAt - (now + offsetMs));
  return 0;
}
