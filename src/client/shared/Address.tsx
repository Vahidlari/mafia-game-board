import { t } from './i18n.ts';

/** The join address: a Persian label and the URL in its own left-to-right box with Latin digits. */
export function Address({ address }: { address: string }) {
  return (
    <div className="address">
      <div className="address__label">{t('public.address')}</div>
      <div className="address__box">
        <span dir="ltr" data-latin="address">
          {address}
        </span>
      </div>
    </div>
  );
}
