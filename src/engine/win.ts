// R1 win check selector: a private hint for God. The citizen check runs first.
import type { Side } from './ids.ts';
import { roleOf } from './registration.ts';
import { sideOf } from './roles.ts';
import type { Game } from './types.ts';

export function winCheck(state: Game): Side | null {
  if (state.phase === 'lobby') return null;
  let mafia = 0;
  let citizens = 0;
  for (const p of state.players) {
    if (!p.alive) continue;
    const role = roleOf(state, p.id);
    if (!role) return null;
    if (sideOf(role) === 'mafia') mafia++;
    else citizens++;
  }
  if (mafia === 0) return 'citizen';
  if (mafia >= citizens) return 'mafia';
  return null;
}
