// Midday sleep (R27): a dark screen, because everyone's eyes are shut. It names the Mayor, shows the engine's chips
// (a fake call is marked) and takes what the Mayor pointed at. The only place a role is named by day.
import { dayPowerHolder, defenseOrder, mayorCall } from '../../../engine/index.ts';
import { t, Text } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import { NarrationLine } from '../NarrationLine.tsx';
import type { GameGod } from '../useGod.ts';
import { Who } from './bits.tsx';

export function Midday({ god, onCalled, onBack }: { god: GameGod; onCalled(): void; onBack(): void }) {
  const { game } = god;
  const holder = dayPowerHolder(game);
  const call = mayorCall(game);
  const call_ = (choice: 'pass' | 'cancel' | { eliminate: string }) => {
    god.send('callMayor', { choice });
    onCalled();
  };
  return (
    <>
      <div className="god-scroll day midday" data-screen="midday">
        <NarrationLine game={game} event="middaySleep" />
        {holder && (
          <p className="midday__holder">
            <Text k="god.mayor.holder" params={{ name: <Name>{holder.name}</Name> }} />
          </p>
        )}
        <ul className="night-chips">
          {call.chips.map((c) => (
            <li key={c.key} className="night-chip" data-chip={c.key} data-tone={c.tone}>
              {t(`chip.${c.key}`)}
            </li>
          ))}
        </ul>
        <p className="day-intro">{t('god.mayor.pick')}</p>
        <ul className="midday__picks">
          {defenseOrder(game).map((id) => (
            <li key={id}>
              <button className="tile" type="button" data-mayor-pick={id} onClick={() => call_({ eliminate: id })}>
                <Who game={game} id={id} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="god-actions">
        <button className="btn btn--god" type="button" data-mayor-cancel onClick={() => call_('cancel')}>
          {t('god.mayor.cancel')}
        </button>
        <button className="btn btn--primary" type="button" data-mayor-pass onClick={() => call_('pass')}>
          {t('god.mayor.pass')}
        </button>
        <button className="btn btn--god" type="button" data-action="midday-back" onClick={onBack}>
          {t('common.cancel')}
        </button>
      </div>
    </>
  );
}
