// The phone buzzes once when its own running timer reaches zero, where the phone allows it (UX4). The server removes
// an elapsed timer, so a timer that vanishes (not one that is paused, extended or replaced) within half a second of its end counts as having reached it.
import { useEffect, useRef } from 'react';
import type { TimerView } from '../../views/types.ts';

export function useBuzz(timer: TimerView | undefined, offsetMs: number): void {
  const fired = useRef<number | null>(null);
  const previous = useRef<TimerView | undefined>(undefined);
  useEffect(() => {
    const buzz = (endsAt: number) => {
      if (fired.current === endsAt) return;
      fired.current = endsAt;
      navigator.vibrate?.(400);
    };
    const before = previous.current;
    previous.current = timer;
    if (before?.endsAt !== undefined && !timer && Date.now() + offsetMs >= before.endsAt - 500) buzz(before.endsAt);
    const endsAt = timer?.endsAt;
    if (endsAt === undefined) return;
    const handle = setTimeout(() => buzz(endsAt), Math.max(0, endsAt - (Date.now() + offsetMs)));
    return () => clearTimeout(handle);
  }, [timer?.endsAt, timer?.pausedRemainingMs, timer?.kind, offsetMs]);
}
