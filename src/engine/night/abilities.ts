// Night selectors over the state (S4). Every selector takes the roles table last (A2): nothing here names a
// role; behaviour follows action kinds and passives.
import type { PlayerId, RoleId, Side } from '../ids.ts';
import { roleOf } from '../registration.ts';
import { DAY_POWER, ROLES, type Action, type ActionKind, type Passive, type RoleData } from '../roles.ts';
import type { Game, Player } from '../types.ts';

export type Roles = Readonly<Record<RoleId, RoleData>>;

/** `Player.uses` keys spent by each limited action. */
const USE_KEYS: Partial<Record<ActionKind, string[]>> = {
  inquiry: ['inquiry'],
  silence: ['silence'],
  buy: ['buy'],
  sacrifice: ['sacrifice'],
  mark: ['markCitizen', 'markMafia'],
  [DAY_POWER]: [DAY_POWER],
};

/** The (first) player holding a role. */
export function holderOf(state: Game, roleId: RoleId): Player | undefined {
  return state.players.find((p) => roleOf(state, p.id) === roleId);
}

export const playerById = (state: Game, id: PlayerId | null | undefined): Player | undefined =>
  id ? state.players.find((p) => p.id === id) : undefined;

/** Alive at night start (deaths apply only on confirmation) and not bought. */
export const isActive = (player: Player): boolean => player.alive && !player.bought;

export function sideIn(state: Game, playerId: PlayerId, roles: Roles = ROLES): Side | null {
  const role = roleOf(state, playerId);
  return role ? roles[role].side : null;
}

/** A passive trait the player still has: active, and his role carries it. */
export function activePassive(state: Game, player: Player | undefined, passive: Passive, roles: Roles = ROLES): boolean {
  if (!player || !isActive(player)) return false;
  const role = roleOf(state, player.id);
  return !!role && roles[role].passives.includes(passive);
}

/** Uses left of an action; Infinity for unlimited actions. */
export function usesLeft(player: Player, action: Action): number {
  if (action.uses === null) return Infinity;
  const spent = (USE_KEYS[action.kind] ?? []).reduce((n, k) => n + (player.uses[k] ?? 0), 0);
  return action.uses - spent;
}

/** The holder is dead and his role is public (a Beautiful Mind reveal or an inquiry list): no call (R29). */
export function isPublicDead(state: Game, roleId: RoleId): boolean {
  const holder = holderOf(state, roleId);
  if (!holder || holder.alive) return false;
  return state.publicRoles[holder.id] === roleId || state.inquiryLists.some((list) => list.includes(roleId));
}

/** Living players in seat order. */
export const livingBySeat = (state: Game): Player[] =>
  state.seats.map((id) => playerById(state, id)).filter((p): p is Player => !!p && p.alive);
