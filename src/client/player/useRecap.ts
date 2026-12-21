// The phone's recap page (S17 decision 5): opened from the end screen, closed with the back button, gone when the recap goes.
import { useEffect, useState } from 'react';

export function useRecap(available: boolean): { shown: boolean; open: () => void; close: () => void } {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!available) setShown(false);
  }, [available]);
  return { shown: shown && available, open: () => setShown(true), close: () => setShown(false) };
}
