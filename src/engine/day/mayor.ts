// R27 Mayor: the secret midday call. The holder is found by the day power's action kind (A2), never by role id.
// The call is due whenever two or more are in defense and the role is dealt, unless its holder is dead and public;
// it has an effect only when the holder is alive, not bought, unused and not in defense. A Mayor who could act but
// is dizzy today has no effect and spends the power if he acts (R19, S7 decision 8).
import { dizzyToday } from '../cards/effects.ts';
import { ROLE_IDS, type RoleId } from '../ids.ts';
import { holderOf, isPublicDead, usesLeft } from '../night/abilities.ts';
import { DAY_POWER, ROLES } from '../roles.ts';
import type { Chip, Game, Player } from '../types.ts';
import { defenseOrder } from './order.ts';

export type MayorCall = { due: boolean; effective: boolean; dizzy?: true; chips: Chip[] };

/** The role holding the day power. */
export const dayPowerRole = (): RoleId | undefined => ROLE_IDS.find((id) => ROLES[id].action?.kind === DAY_POWER);

/** The player dealt (or registered with) the day power, if any. */
export function dayPowerHolder(state: Game): Player | undefined {
  const role = dayPowerRole();
  return role ? holderOf(state, role) : undefined;
}

export function mayorCall(state: Game): MayorCall {
  const none: MayorCall = { due: false, effective: false, chips: [] };
  const day = state.day;
  const role = dayPowerRole();
  const action = role ? ROLES[role].action : null;
  const holder = dayPowerHolder(state);
  if (state.phase !== 'day' || !day || day.stage !== 'defense' || !role || !action || !holder) return none;
  const defense = defenseOrder(state);
  if (defense.length < 2 || isPublicDead(state, role)) return none;
  const usable = holder.alive && !holder.bought && usesLeft(holder, action) > 0 && !defense.includes(holder.id);
  const dizzy = usable && dizzyToday(state, holder);
  const effective = usable && !dizzy;
  const chips: Chip[] = [{ key: 'mayorCall', tone: 'neutral' }];
  if (dizzy) {
    chips.push({ key: 'mayorDizzy', tone: 'amber' });
    return { due: true, effective, dizzy: true, chips };
  }
  if (!effective) chips.push({ key: 'mayorNoEffect', tone: 'amber' });
  return { due: true, effective, chips };
}
