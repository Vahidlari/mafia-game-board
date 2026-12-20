// No game yet (or God has closed it): the laptop waits with the way in.
import type { PublicView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { t } from '../../../shared/i18n.ts';
import type { Status } from '../../../shared/net/index.ts';
import { Star } from '../Star.tsx';
import { JoinPanel } from './Join.tsx';

export function Waiting({ view, status }: { view: PublicView; status: Status }) {
  return (
    <div className="b-screen b-tv" data-screen="waiting">
      <header className="topbar">
        <h1 className="title">{t('app.title')}</h1>
        <ConnDot status={status} />
      </header>
      <div className="b-tv__split">
        <div className="b-waiting">
          <Star />
          <p>{t('public.none')}</p>
        </div>
        <JoinPanel view={view} />
      </div>
    </div>
  );
}
