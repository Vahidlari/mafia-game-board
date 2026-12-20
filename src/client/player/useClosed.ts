// God closed the game: this phone was in it and now sees no game at all.
import { useEffect, useRef, useState } from 'react';
import type { JoinView, PlayerView } from '../../views/types.ts';

export function useClosed(view: JoinView | PlayerView): boolean {
  const [closed, setClosed] = useState(false);
  const before = useRef(view.kind);
  useEffect(() => {
    if (view.kind === 'join' && view.game === 'none') {
      if (before.current === 'game') setClosed(true);
    } else setClosed(false);
    before.current = view.kind;
  }, [view]);
  return closed;
}
