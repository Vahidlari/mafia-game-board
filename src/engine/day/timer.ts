// Server timers (R26), pure: evolve applies them with each event's `at`. A running timer has `endsAt`; a paused
// one has `pausedRemainingMs`. A challenge keeps the speaker's long turn in `resumes`.
import type { PlayerId } from '../ids.ts';
import type { Timer, TimerKind } from '../types.ts';

export const isRunning = (t: Timer | undefined): t is Timer & { endsAt: number } => t?.endsAt !== undefined;
export const isPaused = (t: Timer | undefined): t is Timer & { pausedRemainingMs: number } =>
  t?.pausedRemainingMs !== undefined;

export const startTimer = (kind: TimerKind, playerId: PlayerId, durationMs: number, at: number): Timer => ({
  kind,
  playerId,
  durationMs,
  endsAt: at + durationMs,
});

/** The same timer paused at `at` (unchanged if already paused). */
export function pauseTimer(t: Timer, at: number): Timer {
  if (!isRunning(t)) return t;
  const { endsAt, ...rest } = t;
  return { ...rest, pausedRemainingMs: Math.max(0, endsAt - at) };
}

/** The same timer running again from `at` (unchanged if already running). */
export function resumeTimer(t: Timer, at: number): Timer {
  if (!isPaused(t)) return t;
  const { pausedRemainingMs, ...rest } = t;
  return { ...rest, endsAt: at + pausedRemainingMs };
}

/** `ms` more on the running or paused timer. */
export function extendTimer(t: Timer, ms: number): Timer {
  if (isRunning(t)) return { ...t, durationMs: t.durationMs + ms, endsAt: t.endsAt + ms };
  if (isPaused(t)) return { ...t, durationMs: t.durationMs + ms, pausedRemainingMs: t.pausedRemainingMs + ms };
  return t;
}

/** A challenge timer; the speaker's running or paused long turn waits in `resumes` with its remaining time. */
export function challengeTimer(
  current: Timer | undefined,
  speaker: PlayerId,
  playerId: PlayerId,
  durationMs: number,
  at: number,
): Timer {
  const timer = startTimer('challenge', playerId, durationMs, at);
  if (current && current.kind === 'long' && current.playerId === speaker) return { ...timer, resumes: pauseTimer(current, at) };
  return timer;
}

/** The timer after it elapses at `at`: a challenge gives back the long turn it paused; otherwise none. */
export function elapseTimer(t: Timer, at: number): Timer | undefined {
  return t.resumes ? resumeTimer(t.resumes, at) : undefined;
}
