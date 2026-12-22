// The recap as each audience may see it after the end (S17 decisions 2, 3, 6), built field by field. God: everything.
// Phones and the laptop: the same timeline without the Dizziness pick, without the dizzy player's acts (`void`), and
// without any Mayor call but an effective cancel (R16, R19), until God reveals everything (S23, R34): then the full one.
import type { Recap, RecapItem } from '../engine/recap.ts';
import type { RecapItemView, RecapView } from './types.ts';

function copyItem(i: RecapItem): RecapItemView {
  switch (i.kind) {
    case 'act': {
      const out: Extract<RecapItemView, { kind: 'act' }> = { kind: 'act', act: i.act };
      if (i.by !== undefined) out.by = i.by;
      if (i.target !== undefined) out.target = i.target;
      if (i.answer !== undefined) out.answer = i.answer;
      if (i.void) out.void = true;
      return out;
    }
    case 'died':
    case 'challenge':
    case 'stays':
      return { kind: i.kind, who: i.who };
    case 'saved':
      return { kind: 'saved', who: i.who, how: i.how };
    case 'defense':
    case 'tie':
      return { kind: i.kind, who: [...i.who] };
    case 'noElimination':
      return { kind: 'noElimination' };
    case 'out':
      return { kind: 'out', who: i.who, cause: i.cause };
    case 'mayorCall': {
      const out: Extract<RecapItemView, { kind: 'mayorCall' }> = { kind: 'mayorCall', pick: i.pick };
      if (i.target !== undefined) out.target = i.target;
      if (i.void) out.void = true;
      return out;
    }
    case 'card': {
      const out: Extract<RecapItemView, { kind: 'card' }> = { kind: 'card', who: i.who, card: i.card };
      if (i.target !== undefined) out.target = i.target;
      if (i.right !== undefined) out.right = i.right;
      return out;
    }
  }
}

function copy(r: Recap, keep: (i: RecapItem) => boolean): RecapView {
  return {
    winner: r.winner,
    rounds: r.rounds.map((round) => {
      const out: RecapView['rounds'][number] = { phase: round.phase, n: round.n, items: round.items.filter(keep).map(copyItem) };
      if (round.insomnia) out.insomnia = true;
      return out;
    }),
  };
}

/** The full recap: every item. God's always; every screen's once God revealed it (S23). */
export const fullRecap = (r: Recap): RecapView => copy(r, () => true);

/** God's recap. */
export const godRecap = fullRecap;

/** What a phone or the laptop may see of an item. */
function roomMay(i: RecapItem): boolean {
  if (i.kind === 'act') return i.act !== 'dizziness' && !i.void;
  if (i.kind === 'mayorCall') return i.pick === 'cancel' && !i.void;
  return true;
}

/** The recap for phones and the laptop. */
export const roomRecap = (r: Recap): RecapView => copy(r, roomMay);
