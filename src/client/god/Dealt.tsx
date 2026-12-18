// Roles are dealt: who has a phone, and the next step by the first-night setting. No roles here (UX6).
import type { ReactNode } from 'react';
import { t } from '../shared/i18n.ts';
import { PlayerTile } from './Players.tsx';
import { StartSeat } from './StartSeat.tsx';
import type { Player } from './types.ts';
import type { GameGod } from './useGod.ts';

export function Dealt({ god, toast }: { god: GameGod; toast: ReactNode }) {
  const { game, view } = god;
  const { dealing, firstNight } = game.settings;
  const players = game.seats.map((id) => game.players.find((p) => p.id === id) as Player);
  return (
    <>
      <div className="god-scroll" data-screen="dealt">
        <p className="card lead">{t(dealing === 'auto' ? 'god.dealt.auto' : 'god.dealt.manual')}</p>
        {firstNight === 'introDay' && <StartSeat god={god} />}
        <div className="tiles">
          {players.map((p) => (
            <PlayerTile key={p.id} player={p} phone={view.claimed.includes(p.id)} />
          ))}
        </div>
      </div>
      <div className="god-actions">
        {toast}
        {firstNight !== 'introDay' && (
          <button
            className="btn btn--primary"
            type="button"
            data-action={firstNight === 'intro' ? 'start-intro' : 'start-night'}
            onClick={() => god.send('startNight')}
          >
            {t(firstNight === 'intro' ? 'god.dealt.startIntro' : 'god.dealt.startNight')}
          </button>
        )}
      </div>
    </>
  );
}
