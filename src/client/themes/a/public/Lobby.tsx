// The lobby on the laptop: the way in, who has arrived, and a waiting line that changes only when someone does.
import type { PublicView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { narration } from '../../../shared/content.ts';
import { t } from '../../../shared/i18n.ts';
import type { Status } from '../../../shared/net/index.ts';
import { Arrivals } from '../Arrivals.tsx';
import { JoinPanel } from './Join.tsx';

export function Lobby({ view, status }: { view: PublicView; status: Status }) {
  const roster = view.roster ?? [];
  return (
    <div className="a-screen a-tv" data-screen="lobby" data-layout="a">
      <header className="topbar">
        <h1 className="title">{t('app.title')}</h1>
        <ConnDot status={status} />
      </header>
      <div className="a-tv__split a-tv__split--lobby">
        <JoinPanel view={view} />
        <section className="a-tv__arrivals" data-many={roster.length > 12 ? '' : undefined}>
          {roster.length === 0 ? (
            <p className="a-heading">{t('public.lobby.empty')}</p>
          ) : (
            <>
              <p className="a-heading">{t('public.lobby.count', { n: roster.length })}</p>
              <Arrivals roster={roster} />
              <p className="a-line" data-lobby-line>{narration('lobbyWaiting', roster.length)}</p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
