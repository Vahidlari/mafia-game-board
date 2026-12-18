// R30 introduction night script. Automatic dealing: the mafia wake only. Manual dealing: the mafia, then each
// dealt special role in night order; Godfather and Bodyguard at the mafia team's place, the Mayor last.
import type { RoleId } from './ids.ts';
import { isSpecial } from './roles.ts';
import type { Game, ScriptStep } from './types.ts';

const AT_MAFIA_STEP: RoleId[] = ['godfather', 'bodyguard'];
const LAST: RoleId[] = ['mayor'];

export function introScript(state: Game): ScriptStep[] {
  const steps: ScriptStep[] = [{ kind: 'introMafia' }];
  if (state.settings.dealing !== 'manual') return steps;
  const dealt = new Set<RoleId>(state.settings.roleList.filter(isSpecial));
  const order = [...state.settings.nightOrder.flatMap((slot) => (slot === 'mafia' ? AT_MAFIA_STEP : [slot])), ...LAST];
  for (const roleId of order) if (dealt.has(roleId)) steps.push({ kind: 'introRole', roleId });
  return steps;
}
