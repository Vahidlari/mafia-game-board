// Fast mode (decision 2): 1.2 s after God's choice on a real step the console sends Next. Any later command of
// his own (the toast's undo, Next itself) replaces `last` and cancels the timer.
import { useEffect, useRef } from 'react';
import type { GameGod, Sent } from '../useGod.ts';

export const FAST_MS = 1200;

export function useFastAdvance(god: GameGod, last: Sent | null, enabled: boolean): void {
  const send = useRef(god.send);
  send.current = god.send;
  const applied = last?.type === 'setNightInput' && god.view.undo?.commandId === last.id;
  const id = enabled && applied ? last.id : null;
  useEffect(() => {
    if (!id) return;
    const h = setTimeout(() => send.current('advanceStep'), FAST_MS);
    return () => clearTimeout(h);
  }, [id]);
}
