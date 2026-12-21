// No game yet (or God has closed it): the laptop waits under a lamp, with the way in.
import type { PublicView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { t } from '../../../shared/i18n.ts';
import type { Status } from '../../../shared/net/index.ts';
import { Lamp } from '../Seal.tsx';
import { JoinPanel } from './Join.tsx';

export function Waiting({ view, status }: { view: PublicView; status: Status }) {
  return (
    <div className="a-screen a-tv" data-screen="waiting" data-layout="a">
      <header className="topbar">
        <h1 className="title">{t('app.title')}</h1>
        <ConnDot status={status} />
      </header>
      <div className="a-tv__split">
        <div className="a-waiting">
          <Lamp />
          <p>{t('public.none')}</p>
        </div>
        <JoinPanel view={view} />
      </div>
    </div>
  );
}
