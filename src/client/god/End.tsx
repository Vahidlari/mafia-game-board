// After the held end-game tap (UX1): the winners and every player's role, in seat order; then the full recap (S17),
// with the Dizziness pick and every act that had no effect. One button shows that full recap on every screen (S23);
// it goes once tapped and comes back if the reveal is undone.
import { useMemo, type ReactNode } from 'react';
import { roleOf } from '../../engine/index.ts';
import type { RosterEntry } from '../../views/types.ts';
import { RecapRounds } from '../themes/recap/Line.tsx';
import { recapRounds } from '../themes/recap/rows.ts';
import { t } from '../shared/i18n.ts';
import { Emblem } from '../shared/ui/Emblem.tsx';
import { Who } from './day/bits.tsx';
import { NarrationLine } from './NarrationLine.tsx';
import type { GameGod } from './useGod.ts';

export function End({ god, toast }: { god: GameGod; toast: ReactNode }) {
  const { game } = god;
  const winner = game.ended?.winner === 'mafia' ? 'mafia' : 'citizens';
  const recap = god.view.recap;
  const canReveal = !!recap && !game.ended?.revealed;
  const rounds = useMemo(() => {
    if (!recap) return [];
    const roster: RosterEntry[] = game.players.map((p) => {
      const role = roleOf(game, p.id);
      return { id: p.id, name: p.name, avatar: p.avatar, seat: p.seat, alive: p.alive, ...(role ? { publicRole: role } : {}) };
    });
    return recapRounds(recap, roster, 'god');
  }, [recap, game]);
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
        {rounds.length > 0 && (
          <section className="recap recap--god" data-recap>
            <h3 className="setting__label">{t('recap.title')}</h3>
            <RecapRounds rounds={rounds} className="recap-rounds--god" />
          </section>
        )}
        <p className="hint">{t('god.end.close')}</p>
      </div>
      <div className="god-actions">
        {canReveal && (
          <button className="btn btn--primary" type="button" data-action="reveal-recap" onClick={() => god.send('revealRecap')}>
            {t('god.end.reveal')}
          </button>
        )}
        {toast}
      </div>
    </>
  );
}
