// After the held end-game tap (UX1): the winners and every player's role, in seat order.
import type { ReactNode } from 'react';
import { roleOf } from '../../engine/index.ts';
import { t } from '../shared/i18n.ts';
import { Emblem } from '../shared/ui/Emblem.tsx';
import { Who } from './day/bits.tsx';
import { NarrationLine } from './NarrationLine.tsx';
import type { GameGod } from './useGod.ts';

export function End({ god, toast }: { god: GameGod; toast: ReactNode }) {
  const { game } = god;
  const winner = game.ended?.winner === 'mafia' ? 'mafia' : 'citizens';
  return (
    <>
      <div className="god-scroll end" data-screen="end" data-winner={winner}>
        <h2 className="heading">{t(`god.end.${winner}`)}</h2>
        <NarrationLine game={game} event={`end.${winner}`} />
        <h3 className="setting__label">{t('god.end.roles')}</h3>
        <ul className="end-players">
          {game.seats.map((id) => {
            const p = game.players.find((x) => x.id === id);
            const role = roleOf(game, id);
            return (
              <li key={id} data-end-player={id} data-out={p?.alive ? undefined : ''}>
                <Who game={game} id={id} />
                {!p?.alive && <span className="wakes__tag">{t('god.night.out')}</span>}
                {role && <Emblem id={role} />}
              </li>
            );
          })}
        </ul>
        <p className="hint">{t('god.end.close')}</p>
      </div>
      <div className="god-actions">{toast}</div>
    </>
  );
}
