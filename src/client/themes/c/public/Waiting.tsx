// No game yet (or God has closed it): the laptop waits over a closed folder, with the way in.
import type { PublicView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { t } from '../../../shared/i18n.ts';
import type { Status } from '../../../shared/net/index.ts';
import { Folder } from '../Marks.tsx';
import { JoinPanel } from './Join.tsx';

export function Waiting({ view, status }: { view: PublicView; status: Status }) {
  return (
    <div className="c-screen c-tv" data-screen="waiting" data-layout="c">
      <header className="topbar">
        <h1 className="title">{t('app.title')}</h1>
        <ConnDot status={status} />
      </header>
      <div className="c-tv__split">
        <div className="c-waiting">
          <Folder />
          <p>{t('public.none')}</p>
        </div>
        <JoinPanel view={view} />
      </div>
    </div>
  );
}
