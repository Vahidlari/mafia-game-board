// The way in: the QR code and the address. Never a PIN.
import type { PublicView } from '../../../../views/types.ts';
import { Address } from '../../../shared/Address.tsx';
import { t } from '../../../shared/i18n.ts';

export function JoinPanel({ view }: { view: PublicView }) {
  return (
    <section className="public-join c-join">
      <p className="public-join__title">{t('public.join')}</p>
      <div className="public-qr" dangerouslySetInnerHTML={{ __html: view.joinQrSvg ?? '' }} />
      <Address address={view.address ?? ''} />
    </section>
  );
}
