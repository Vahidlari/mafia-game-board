// Where day 1 starts: one chip per seat. Disabled only while the engine would refuse (R31 mismatch).
import { registrationIssues } from '../../engine/index.ts';
import { toFaDigits } from '../shared/format.ts';
import { t } from '../shared/i18n.ts';
import { Name } from '../shared/Name.tsx';
import type { GameGod } from './useGod.ts';

export function StartSeat({ god }: { god: GameGod }) {
  const { game } = god;
  const blocked = game.settings.firstNight !== 'introDay' && registrationIssues(game).length > 0;
  return (
    <section className="start">
      <h2 className="heading">{t('god.startDay')}</h2>
      {blocked && <p className="why">{t('refusal.registrationMismatch')}</p>}
      <div className="seats">
        {game.seats.map((id, i) => (
          <button className="seat" type="button" key={id} data-start-seat={i + 1} disabled={blocked} onClick={() => god.send('startDay', { startSeat: i + 1 })}>
            <span className="seat__n">{toFaDigits(i + 1)}</span>
            <Name>{game.players.find((p) => p.id === id)?.name}</Name>
          </button>
        ))}
      </div>
    </section>
  );
}
