// Fast mode during play (S13 decision 1): a switch in the menu, stored on God's phone for this game and starting
// from the setup value. The engine refuses setting changes after dealing, and fast mode only drives the night console.
import { useCallback, useSyncExternalStore } from 'react';
import type { Game } from './types.ts';

const key = (gameId: string) => `mafia.fast.${gameId}`;
const listeners = new Set<() => void>();

function read(game: Game): boolean {
  try {
    const stored = localStorage.getItem(key(game.id));
    if (stored === 'on') return true;
    if (stored === 'off') return false;
  } catch {
    // Storage may be unavailable: the setup value stands.
  }
  return game.settings.fastMode;
}

export function useFastMode(game: Game): [boolean, () => void] {
  const on = useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => read(game),
  );
  const toggle = useCallback(() => {
    try {
      localStorage.setItem(key(game.id), read(game) ? 'off' : 'on');
    } catch {
      // Nothing to keep.
    }
    for (const l of listeners) l();
  }, [game]);
  return [on, toggle];
}
