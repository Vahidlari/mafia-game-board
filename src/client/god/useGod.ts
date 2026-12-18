// What every God screen needs: the view, `send` (which remembers God's own last command, for the undo toast)
// and the claim hint.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Game, GodCommandType, PlayerId } from './types.ts';
import type { GodView } from '../../views/index.ts';
import type { Connection } from '../shared/net/index.ts';

export type Sent = { id: string; type: GodCommandType };
export type God = { view: GodView; send(type: GodCommandType, payload?: unknown): void };
/** A screen shown while a game exists. */
export type GameGod = God & { game: Game };

export function useGod(view: GodView, conn: Connection): { god: God; last: Sent | null } {
  const [last, setLast] = useState<Sent | null>(null);
  const send = useCallback(
    (type: GodCommandType, payload: unknown = {}) => setLast({ id: conn.command(type, payload, view.step), type }),
    [conn, view.step],
  );
  return { god: { view, send }, last };
}

/**
 * Players claimed by a phone since this page's first view, after dealing only. Nothing is sent and nothing waits
 * on it: God reads it and taps OK.
 */
export function useClaimHint(view: GodView): { ids: PlayerId[]; dismiss(id: PlayerId): void } {
  const before = useRef<Set<PlayerId> | null>(null);
  const [ids, setIds] = useState<PlayerId[]>([]);
  useEffect(() => {
    const prev = before.current;
    before.current = new Set(view.claimed);
    if (!prev) return;
    if (!view.game || view.game.phase === 'lobby') {
      setIds([]);
      return;
    }
    const fresh = view.claimed.filter((id) => !prev.has(id));
    setIds((old) => [...old.filter((id) => view.claimed.includes(id) && !fresh.includes(id)), ...fresh]);
  }, [view]);
  return { ids, dismiss: (id) => setIds((old) => old.filter((x) => x !== id)) };
}
