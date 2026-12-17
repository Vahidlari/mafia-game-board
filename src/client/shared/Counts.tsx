import type { ConnectedCounts } from '../../protocol/netcheck.ts';
import { t } from './i18n.ts';

export function Counts({ counts }: { counts: ConnectedCounts }) {
  return (
    <div className="counts">
      <div className="counts__title">{t('netcheck.connected')}</div>
      <span className="counts__item">{t('netcheck.countGod', { n: counts.god })}</span>
      <span className="counts__item">{t('netcheck.countPlayer', { n: counts.player })}</span>
      <span className="counts__item">{t('netcheck.countPublic', { n: counts.public })}</span>
    </div>
  );
}
