// The midday sleep is not in the server state: the laptop infers it from the public view (S14 decision 4). It is the
// moment after the last of two or more defenses, and the closed vote that follows, until its outcome is published.
import type { PublicView } from '../../../../views/types.ts';

export function isMidday(view: PublicView): boolean {
  const day = view.day;
  if (!day || view.ended) return false;
  if (day.vote?.kind === 'elimination' && day.vote.visibility === 'closed') return true;
  return day.stage === 'defense' && day.queue.length === 0 && !view.timer && view.outcome?.kind === 'defense' && view.outcome.players.length >= 2;
}
