// Manual dealing (R30, R31): God taps who woke. Used on the introduction night and on a full first night.
import { sideOf } from '../../engine/index.ts';
import { roleName } from '../shared/content.ts';
import { toFaDigits } from '../shared/format.ts';
import { t } from '../shared/i18n.ts';
import { Name } from '../shared/Name.tsx';
import { Parts } from './Parts.tsx';
import type { Player, Reason, RoleId } from './types.ts';
import type { GameGod } from './useGod.ts';

/** What the tiles register: the mafia team (`null`) or one role. */
export type Target = RoleId | null;

export const targetOf = (issue: Reason): Target => (issue.key === 'mafiaCount' ? null : (issue.params?.role as RoleId));

export function Register({ god, players, target, compact }: { god: GameGod; players: Player[]; target: Target; compact?: boolean }) {
  const tap = (p: Player) => {
    const has = target ? p.role === target : !!p.role && sideOf(p.role) === 'mafia';
    god.send('registerRole', { playerId: p.id, roleId: has ? null : (target ?? 'simpleMafia') });
  };
  return (
    <section className={compact ? 'register register--compact' : 'register'} data-intro-step={target ?? 'mafia'}>
      {target && <h2 className="heading">{roleName(target)}</h2>}
      <p className="hint">{t(target ? 'god.intro.tapRole' : 'god.intro.tapMafia')}</p>
      <div className="tiles">
        {players.map((p, i) => (
          <button
            className="tile"
            type="button"
            key={p.id}
            data-tile={p.id}
            aria-pressed={target ? p.role === target : !!p.role && sideOf(p.role) === 'mafia'}
            onClick={() => tap(p)}
          >
            <span className="tile__name">
              <Name>{p.name}</Name>
            </span>
            <span className="tile__sub">
              {/* Four narrow columns at the end: one line, the role once there is one, else the seat. */}
              {compact ? (p.role ? roleName(p.role) : toFaDigits(i + 1)) : <Parts parts={[toFaDigits(i + 1), p.role && roleName(p.role)]} />}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
