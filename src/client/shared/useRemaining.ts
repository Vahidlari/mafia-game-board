// The remaining time of a server timer, redrawn each animation frame from the server's end time and the clock offset.
import { useEffect, useState } from 'react';
import type { TimerView } from '../../views/types.ts';
import { remainingMs } from './net/index.ts';

export type Remaining = { left: number; paused: boolean; last10: boolean };

export function useRemaining(timer: TimerView | undefined, offsetMs: number): Remaining {
  const running = timer?.endsAt !== undefined;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    let raf = 0;
    const tick = () => {
      setNow(Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, timer?.endsAt]);
  if (!timer) return { left: 0, paused: false, last10: false };
  const left = remainingMs(timer, offsetMs, now);
  const paused = timer.pausedRemainingMs !== undefined;
  return { left, paused, last10: left > 0 && left <= 10_000 };
}
