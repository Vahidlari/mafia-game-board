// R31 manual dealing: roles registered by God, and the mismatch notes shown to God only.
import type { PlayerId, RoleId } from './ids.ts';
import { byFixedOrder, isSpecial, sideOf } from './roles.ts';
import { dealList } from './setup.ts';
import type { Game, Reason } from './types.ts';

/** A player's role; with manual dealing an unregistered player is a Simple citizen. Null before dealing. */
export function roleOf(state: Game, playerId: PlayerId): RoleId | null {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return null;
  if (player.role) return player.role;
  return state.phase !== 'lobby' && state.settings.dealing === 'manual' ? 'simpleCitizen' : null;
}

/** Mismatches between the registered roles and the deal list; empty when they match. */
export function registrationIssues(state: Game): Reason[] {
  if (state.settings.dealing !== 'manual' || state.phase === 'lobby') return [];
  const want = dealList(state.settings, state.players.length);
  const have = state.players.map((p) => roleOf(state, p.id) ?? 'simpleCitizen');
  const count = (list: RoleId[], r: RoleId) => list.filter((x) => x === r).length;
  const issues: Reason[] = [];

  const mafiaHave = have.filter((r) => sideOf(r) === 'mafia').length;
  const mafiaWant = want.filter((r) => sideOf(r) === 'mafia').length;
  if (mafiaHave !== mafiaWant) issues.push({ key: 'mafiaCount', params: { have: mafiaHave, want: mafiaWant } });

  const specials = (list: RoleId[]) => [...new Set(list.filter(isSpecial))].sort(byFixedOrder);
  for (const role of specials(have)) {
    const n = count(have, role);
    if (n >= 2) issues.push({ key: 'roleTapped', params: { role, count: n } });
  }
  for (const role of specials(want)) {
    if (count(have, role) === 0) issues.push({ key: 'roleMissing', params: { role } });
  }
  return issues;
}
