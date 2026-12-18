// F3 morning items, published by God strictly in order: end of night, the dead (maybe nobody), then the
// silenced, the bought and the inquiry list when present. Ids and roles only; never a cause, never the dizzy player.
import type { PlayerId, RoleId } from '../ids.ts';
import type { Game, MorningItem } from '../types.ts';

export type MorningEntry = { item: MorningItem; players?: PlayerId[]; roles?: RoleId[] };

export const MORNING_ITEMS: readonly MorningItem[] = ['end', 'dead', 'silenced', 'bought', 'inquiry'];

export function morningItems(state: Game): MorningEntry[] {
  const effects = state.night?.confirmed?.effects;
  // An Insomnia night has no morning (R15).
  if (!effects || state.night?.insomnia) return [];
  const out: MorningEntry[] = [{ item: 'end' }, { item: 'dead', players: [...effects.deaths] }];
  if (effects.silenced.length) out.push({ item: 'silenced', players: [...effects.silenced] });
  if (effects.purchase) out.push({ item: 'bought', players: [effects.purchase] });
  if (effects.inquiry) out.push({ item: 'inquiry', roles: [...effects.inquiry] });
  return out;
}
