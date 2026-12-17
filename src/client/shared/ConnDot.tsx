import type { Status } from './net/index.ts';
import { t } from './i18n.ts';

export function ConnDot({ status }: { status: Status }) {
  return (
    <span className="conn" data-state={status}>
      <span className="conn__dot" aria-hidden="true" />
      {status === 'closed' ? <span className="conn__short" aria-label={t('conn.closed')} /> : <span>{t(`conn.${status}`)}</span>}
    </span>
  );
}
