// Motion rules shared by the phone and the laptop (S18). A scene plays only when a God command makes it arrive live:
// the first view after a (re)connect, or after a page load, shows every scene at its last frame (decision 1).
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Snapshot } from './store.ts';

/** Finishes every animation on the page, so a scene the page was not watching starts at its last frame. */
export function settleAnimations(): void {
  for (const a of document.getAnimations()) {
    try {
      a.finish();
    } catch {
      // An animation that never ends cannot finish; none exists in the app.
    }
  }
}

/**
 * Settles the page on the first view after the page loads and after every reconnect. A view that follows a God command
 * on an open link does not settle, so its scene plays.
 */
export function useSettle(snapshot: Pick<Snapshot, 'status' | 'view'>): void {
  const armed = useRef(true);
  const stale = useRef<unknown>(null);
  useLayoutEffect(() => {
    if (snapshot.status !== 'open') {
      armed.current = true;
      stale.current = snapshot.view;
      return;
    }
    if (!armed.current || snapshot.view === stale.current) return;
    armed.current = false;
    settleAnimations();
  }, [snapshot.status, snapshot.view]);
}

/** Players this page has seen alive, and players whose «out» stamp this page has already dropped. */
const seenAlive = new Set<string>();
const dropped = new Set<string>();

/**
 * True only on the laptop, and only for the first time this page sees the player turn from alive to out; a page that
 * loads, or a player already out when the page first looks, shows the stamp at rest (decision 3).
 */
export function useFreshOut(playerId: string, alive: boolean, audience: 'public' | 'player'): boolean {
  const fresh = useRef(false);
  if (audience === 'public') {
    if (alive) seenAlive.add(playerId);
    else if (!fresh.current && seenAlive.has(playerId) && !dropped.has(playerId)) fresh.current = true;
  }
  useEffect(() => {
    if (fresh.current) dropped.add(playerId);
  }, [alive, playerId]);
  return fresh.current;
}
