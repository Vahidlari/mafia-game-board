// The night overview (decision 8): every player with role and state. Night only; by day it is S13's eye hold.
import { roleOf, ROLES, usesLeft, type Game, type Player } from '../../../engine/index.ts';
import { toFaDigits } from '../../shared/format.ts';
import { t } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import { Emblem } from '../../shared/ui/Emblem.tsx';
import { Sheet } from '../../shared/ui/Sheet.tsx';

function chips(game: Game, p: Player): string[] {
  const role = roleOf(game, p.id);
  const action = role ? ROLES[role].action : null;
  const out: string[] = [];
  if (p.shieldBroken) out.push(t('god.overview.shieldBroken'));
  if (p.bought) out.push(t('god.overview.bought'));
  if (p.dizzyUntil?.night === game.night?.n) out.push(t('god.overview.dizzy'));
  if (action && action.uses !== null) out.push(t('god.overview.usesLeft', { n: Math.max(0, usesLeft(p, action)) }));
  if (typeof action?.selfUses === 'number' && action.selfUses > 0 && (p.uses.self ?? 0) >= action.selfUses) out.push(t('disabled.selfSaveUsed'));
  if ((p.uses.markCitizen ?? 0) >= 1) out.push(t('disabled.citizenMarkUsed'));
  if ((p.uses.markMafia ?? 0) >= 1) out.push(t('disabled.mafiaMarkUsed'));
  return out;
}

export function Overview({ game, onClose }: { game: Game; onClose(): void }) {
  const players = game.seats.map((id) => game.players.find((p) => p.id === id) as Player);
  return (
    <Sheet name="overview" onClose={onClose}>
      <h2 className="heading">{t('god.overview.title')}</h2>
      <ul className="overview">
        {players.map((p) => {
          const role = roleOf(game, p.id);
          return (
            <li key={p.id} data-overview={p.id} data-alive={p.alive ? 'yes' : 'no'}>
              <span className="seat__n">{toFaDigits(p.seat ?? 0)}</span>
              <Name>{p.name}</Name>
              <span className="overview__chips">
                {!p.alive && <span>{t('god.night.out')}</span>}
                {chips(game, p).map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </span>
              {role && <Emblem id={role} />}
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
