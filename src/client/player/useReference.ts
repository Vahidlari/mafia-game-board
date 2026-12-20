// The guide page lives at `#ref`, so a reload returns to it and the phone's back gesture closes it.
import { useCallback, useEffect, useState } from 'react';

const HASH = '#ref';

export function useReference(allowed: boolean) {
  const [wanted, setWanted] = useState(() => location.hash === HASH);
  useEffect(() => {
    const sync = () => setWanted(location.hash === HASH);
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const close = useCallback(() => {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    setWanted(false);
  }, []);
  // Night, or leaving the game, closes it.
  useEffect(() => {
    if (!allowed) close();
  }, [allowed, close]);
  const open = useCallback(() => {
    location.hash = HASH;
  }, []);
  const shown = allowed && wanted;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [shown]);
  return { shown, open, close };
}
