// The lobby on three tabs God moves between freely. The bottom button confirms on Settings and
// deals elsewhere; it is disabled only where the engine would refuse, with the reason beside it.
import { useState, type ReactNode } from 'react';
import { validateSetup } from '../../engine/index.ts';
import { t } from '../shared/i18n.ts';
import { reasonText, type ReasonLike } from '../shared/reason.ts';
import { Players } from './Players.tsx';
import { Seats } from './Seats.tsx';
import { Setup } from './Setup.tsx';
import type { Game } from './types.ts';
import type { GameGod } from './useGod.ts';

const TABS = ['players', 'setup', 'seats'] as const;
type Tab = (typeof TABS)[number];

/** Why the engine would refuse `deal` now, in the engine's order. */
function dealRefusal(game: Game): ReasonLike | null {
  if (!game.confirmed) return { key: 'setupNotConfirmed' };
  if (game.seats.length !== game.players.length) {
    return { key: 'seatsIncomplete', params: { seated: game.seats.length, total: game.players.length } };
  }
  return validateSetup(game).refusals[0] ?? null;
}

export function Lobby({ god, toast }: { god: GameGod; toast: ReactNode }) {
  const [tab, setTab] = useState<Tab>('players');
  const { game } = god;
  const { refusals, warnings } = validateSetup(game);
  const why = dealRefusal(game);
  return (
    <>
      <div className="tabs" role="tablist" data-screen="lobby">
        {TABS.map((id) => (
          <button className="tab" type="button" role="tab" key={id} data-tab={id} aria-selected={tab === id} onClick={() => setTab(id)}>
            {t(`god.tab.${id}`)}
          </button>
        ))}
      </div>
      <div className="god-scroll">
        {tab === 'players' && <Players god={god} />}
        {tab === 'setup' && <Setup god={god} />}
        {tab === 'seats' && <Seats god={god} />}
      </div>
      <div className="god-actions">
        {toast}
        {tab === 'setup' ? (
          <>
            {refusals.length + warnings.length > 0 && (
              <ul className="chips">
                {refusals.map((r) => (
                  <li className="chip chip--danger" key={`${r.key}-${String(r.params?.role)}`} data-chip="refusal" data-key={r.key}>
                    {reasonText('refusal', r)}
                  </li>
                ))}
                {warnings.map((r) => (
                  <li className="chip" key={r.key} data-chip="warning" data-key={r.key}>
                    {reasonText('warning', r)}
                  </li>
                ))}
              </ul>
            )}
            {game.confirmed && <p className="confirmed">{t('god.setup.confirmed')}</p>}
            <button className="btn btn--primary" type="button" data-action="confirm" disabled={refusals.length > 0} onClick={() => god.send('confirmSetup')}>
              {t('god.setup.confirm')}
            </button>
          </>
        ) : (
          <>
            {why && <p className="why">{reasonText('refusal', why)}</p>}
            <button className="btn btn--primary" type="button" data-action="deal" disabled={why !== null} onClick={() => god.send('deal')}>
              {t('god.deal.go')}
            </button>
          </>
        )}
      </div>
    </>
  );
}
