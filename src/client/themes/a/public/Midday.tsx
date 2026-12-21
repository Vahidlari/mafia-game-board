// The dark midday-sleep scene: eyes closed, heads down, under a dim lamp.
import type { PublicView } from '../../../../views/types.ts';
import { t } from '../../../shared/i18n.ts';
import { VoteBanner } from './Vote.tsx';

export function Midday({ view }: { view: PublicView }) {
  return (
    <div className="a-night a-night--tv a-midday" data-screen="midday" data-layout="a">
      <span className="a-lamplight" aria-hidden="true" />
      <div className="a-midday__text">
        <h1 className="a-midday__title">{t('public.midday.title')}</h1>
        <p className="a-midday__line">{t('public.midday.line')}</p>
        {view.day?.vote?.visibility === 'closed' && <VoteBanner view={view} />}
      </div>
    </div>
  );
}
