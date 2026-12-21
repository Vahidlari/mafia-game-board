// The dark midday-sleep scene: eyes closed, heads down, over a closed folder.
import type { PublicView } from '../../../../views/types.ts';
import { t } from '../../../shared/i18n.ts';
import { Folder } from '../Marks.tsx';
import { VoteBanner } from './Vote.tsx';

export function Midday({ view }: { view: PublicView }) {
  return (
    <div className="c-night c-night--tv c-midday" data-screen="midday" data-layout="c">
      <Folder />
      <div className="c-midday__text">
        <h1 className="c-midday__title">{t('public.midday.title')}</h1>
        <p className="c-midday__line">{t('public.midday.line')}</p>
        {view.day?.vote?.visibility === 'closed' && <VoteBanner view={view} />}
      </div>
    </div>
  );
}
