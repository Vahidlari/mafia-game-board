// The introduction night (R30, R31): the narrator line, who is awake (automatic dealing) or who woke (manual
// dealing: God taps them), then the start-seat chooser. Mismatch chips are hints; at the end they also open the
// tiles that fix them, and the unregistered roles fold into one chip so tiles and chooser stay in reach.
import { useState, type ReactNode } from 'react';
import { registrationIssues, roleOf, sideOf } from '../../engine/index.ts';
import { narration, roleName } from '../shared/content.ts';
import { toFaDigits } from '../shared/format.ts';
import { t } from '../shared/i18n.ts';
import { Name } from '../shared/Name.tsx';
import { reasonText } from '../shared/reason.ts';
import { Parts } from './Parts.tsx';
import { StartSeat } from './StartSeat.tsx';
import type { Player, Reason, RoleId } from './types.ts';
import type { GameGod } from './useGod.ts';

/** What the tiles register: the mafia team (`null`) or one role. */
type Target = RoleId | null;

const targetOf = (issue: Reason): Target => (issue.key === 'mafiaCount' ? null : (issue.params?.role as RoleId));

export function Intro({ god, toast }: { god: GameGod; toast: ReactNode }) {
  const { game } = god;
  const night = game.night;
  const [fixing, setFixing] = useState<string | null>(null);
  const [unfolded, setUnfolded] = useState(false);
  if (!night) return null;
  const step = night.steps[night.cursor];
  const manual = game.settings.dealing === 'manual';
  const issues = registrationIssues(game);
  const role = step?.kind === 'introRole' ? step.roleId : null;
  // On a step, only what can be fixed now; at the end, everything.
  const shown = step ? issues.filter((i) => i.key !== 'roleMissing' || i.params?.role === role) : issues;
  const keyOf = (i: Reason) => `${i.key}:${String(i.params?.role ?? '')}`;
  const fix = issues.find((i) => keyOf(i) === fixing) ?? issues[0];
  const missing = issues.filter((i) => i.key === 'roleMissing');
  const folded = !step && !unfolded && missing.length > 1;
  const chips = folded ? shown.filter((i) => i.key !== 'roleMissing') : shown;
  const players = game.seats.map((id) => game.players.find((p) => p.id === id) as Player);

  return (
    <>
      <div className={step ? 'god-scroll' : 'god-scroll god-scroll--end'} data-screen="intro">
        {step && <p className="narration">{narration(step.kind === 'introRole' ? `wake.${step.roleId}` : 'wake.introMafia', night.cursor)}</p>}
        {step && !manual && (
          <div className="card awake">
            <p>{t('god.intro.awake')}</p>
            <ul>
              {players.map((p, i) => {
                const r = roleOf(game, p.id);
                if (!r || sideOf(r) !== 'mafia') return null;
                return (
                  <li key={p.id}>
                    <span className="seat__n">{toFaDigits(i + 1)}</span>
                    <Name>{p.name}</Name>
                    <strong>{roleName(r)}</strong>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {step && manual && <Register god={god} players={players} target={role} />}
        {shown.length > 0 && (
          <ul className="chips">
            {chips.map((i) => (
              <li key={keyOf(i)}>
                {step ? (
                  <span className="chip" data-chip="registration" data-key={i.key}>
                    {reasonText('registration', i)}
                  </span>
                ) : (
                  <button
                    className="chip"
                    type="button"
                    data-chip="registration"
                    data-key={i.key}
                    aria-pressed={i === fix}
                    onClick={() => {
                      setFixing(keyOf(i));
                      setUnfolded(false);
                    }}
                  >
                    {reasonText('registration', i)}
                  </button>
                )}
              </li>
            ))}
            {folded && (
              <li>
                <button
                  className="chip"
                  type="button"
                  data-chip="registration"
                  data-key="roleMissing"
                  data-summary
                  aria-expanded="false"
                  onClick={() => setUnfolded(true)}
                >
                  {t('registration.roleMissing', { role: missing.map((i) => roleName(i.params?.role as RoleId)).join('، ') })}
                </button>
              </li>
            )}
          </ul>
        )}
        {!step && manual && fix && <Register god={god} players={players} target={targetOf(fix)} compact />}
        {!step && <StartSeat god={god} />}
      </div>
      <div className="god-actions">
        {toast}
        {step && (
          <button className="btn btn--primary" type="button" data-action="next" onClick={() => god.send('advanceStep')}>
            {t('god.next')}
          </button>
        )}
      </div>
    </>
  );
}

function Register({ god, players, target, compact }: { god: GameGod; players: Player[]; target: Target; compact?: boolean }) {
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
