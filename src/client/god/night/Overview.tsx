// The overview (S11 decision 8): every player with role and state. At night a button opens it; by day and in the
// morning it is the eye, held (S13 decision 7), and says who is dizzy today instead of tonight.
import { dizzyToday, roleOf, ROLES, usesLeft, type Game, type Player } from '../../../engine/index.ts';
import { toFaDigits } from '../../shared/format.ts';
import { t } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import { Emblem } from '../../shared/ui/Emblem.tsx';
import { Sheet } from '../../shared/ui/Sheet.tsx';

function chips(game: Game, p: Player, byDay: boolean): string[] {
  const role = roleOf(game, p.id);
  const action = role ? ROLES[role].action : null;
  const out: string[] = [];
  if (p.shieldBroken) out.push(t('god.overview.shieldBroken'));
  if (p.bought) out.push(t('god.overview.bought'));
  if (byDay ? dizzyToday(game, p) : p.dizzyUntil?.night === game.night?.n) out.push(t(byDay ? 'god.overview.dizzyToday' : 'god.overview.dizzy'));
  if (action && action.uses !== null) out.push(t('god.overview.usesLeft', { n: Math.max(0, usesLeft(p, action)) }));
  if (typeof action?.selfUses === 'number' && action.selfUses > 0 && (p.uses.self ?? 0) >= action.selfUses) out.push(t('disabled.selfSaveUsed'));
  if ((p.uses.markCitizen ?? 0) >= 1) out.push(t('disabled.citizenMarkUsed'));
  if ((p.uses.markMafia ?? 0) >= 1) out.push(t('disabled.mafiaMarkUsed'));
  return out;
}

export function Overview({ game, onClose, byDay = false }: { game: Game; onClose(): void; byDay?: boolean }) {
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
                {chips(game, p, byDay).map((c) => (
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
