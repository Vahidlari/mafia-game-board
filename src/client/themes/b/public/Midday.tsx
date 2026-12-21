// The dark midday-sleep scene (S14 decision 4): eyes closed, heads down.
import type { PublicView } from '../../../../views/types.ts';
import { t } from '../../../shared/i18n.ts';
import { VoteBanner } from './Vote.tsx';

export function Midday({ view }: { view: PublicView }) {
  return (
    <div className="b-night b-night--tv b-midday" data-screen="midday">
      <span className="b-moon" aria-hidden="true" />
      {[1, 2, 3, 4, 5, 6, 7].map((i) => (
        <span key={i} className="b-spark" aria-hidden="true" />
      ))}
      <div className="b-midday__text">
        <h1 className="b-midday__title">{t('public.midday.title')}</h1>
        <p className="b-midday__line">{t('public.midday.line')}</p>
        {view.day?.vote?.visibility === 'closed' && <VoteBanner view={view} />}
      </div>
    </div>
  );
}
