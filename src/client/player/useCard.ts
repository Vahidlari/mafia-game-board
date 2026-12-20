// The role card is shown only while held: release, leaving, a hidden page or 4 s hide it.
import { useCallback, useEffect, useRef, useState } from 'react';

export const CARD_MS = 4000;

export function useCard() {
  const [held, setHeld] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hide = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    setHeld(false);
  }, []);
  const show = useCallback(() => {
    hide();
    setHeld(true);
    timer.current = setTimeout(hide, CARD_MS);
  }, [hide]);
  useEffect(() => {
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('blur', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('blur', hide);
      hide();
    };
  }, [hide]);
  return { held, show, hide };
}
