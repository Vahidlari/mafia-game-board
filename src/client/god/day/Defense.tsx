// Defense (R22): one timer per defendant in seat order (a Red Carpet player is tagged), then midday sleep when the
// Mayor's call is due, then the elimination vote.
import type { ReactNode } from 'react';
import { addedToDefense, dayTiles, defenseOrder, mayorCall, nextSpeaker } from '../../../engine/index.ts';
import { t, Text } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import type { GameGod } from '../useGod.ts';
import { playerOf, Who } from './bits.tsx';
import { Clock } from './Clock.tsx';

export function Defense({ god, toast, offsetMs, onMidday }: { god: GameGod; toast: ReactNode; offsetMs: number; onMidday(): void }) {
  const { game } = god;
  const day = game.day as NonNullable<typeof game.day>;
  const order = defenseOrder(game);
  const next = nextSpeaker(game);
  const card = addedToDefense(game);
  const tiles = dayTiles(game);
  const midday = mayorCall(game).due && !day.mayor;
  const toVote = () => god.send('openVote', { kind: 'elimination' });
  const middayBtn = (primary: boolean) => (
    <button className={primary ? 'btn btn--primary' : 'btn btn--god'} type="button" data-action="midday" onClick={onMidday}>
      {t('god.defense.midday')}
    </button>
  );
  const voteBtn = (primary: boolean) => (
    <button className={primary ? 'btn btn--primary' : 'btn btn--god'} type="button" data-action="to-elimination" onClick={toVote}>
      {t('god.defense.toVote')}
    </button>
  );
  return (
    <>
      <div className="god-scroll day" data-screen="day" data-stage="defense">
        <ul className="day-tiles">
          {order.map((id) => {
            const tile = tiles.find((x) => x.playerId === id);
            return (
              <li key={id} className="day-tile" data-defense={id} data-speaking={day.speaker === id ? '' : undefined}>
                <Who game={game} id={id} />
                {card.has(id) && <span className="day-tile__chip" data-tag="card">{t('god.defense.card')}</span>}
                {day.defended.includes(id) && <span className="day-tile__icons" data-icon="spoke" title={t('god.day.spoke')} />}
                {tile?.chips.map((c) => (
                  <span className="day-tile__chip" key={c.key} data-chip={c.key} data-tone={c.tone}>
                    {t(`chip.${c.key}`)}
                  </span>
                ))}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="god-actions">
        <Clock god={god} offsetMs={offsetMs} />
        {toast}
        {next ? (
          <>
            <button className="btn btn--primary" type="button" data-action="next-defense" onClick={() => god.send('startSpeaker', { playerId: next })}>
              <span>
                <Text k="god.defense.next" params={{ name: <Name>{playerOf(game, next).name}</Name> }} />
              </span>
            </button>
            {midday ? middayBtn(false) : voteBtn(false)}
          </>
        ) : midday ? (
          middayBtn(true)
        ) : (
          voteBtn(true)
        )}
      </div>
    </>
  );
}
