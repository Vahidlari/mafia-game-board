import type { NetcheckPublicView } from '../../protocol/netcheck.ts';
import { Address } from '../shared/Address.tsx';
import { ConnDot } from '../shared/ConnDot.tsx';
import { Counts } from '../shared/Counts.tsx';
import { t } from '../shared/i18n.ts';
import type { ScreenProps } from '../shared/Shell.tsx';
import { TimerRing } from '../shared/TimerRing.tsx';

export function PublicNetcheck({ view, snapshot }: ScreenProps) {
  const v = view as NetcheckPublicView;
  return (
    <>
      <header className="topbar">
        <h1 className="title">{t('netcheck.title')}</h1>
        <ConnDot status={snapshot.status} />
      </header>
      <div className="public-grid">
        <section className="public-join">
          <p className="public-join__title">{t('public.join')}</p>
          <div className="public-qr" dangerouslySetInnerHTML={{ __html: v.joinQrSvg }} />
          <Address address={v.address} />
          <Counts counts={v.connected} />
        </section>
        <section className="public-timer">
          <TimerRing timer={v.timer} offsetMs={snapshot.offsetMs} />
          <p className="hint">{t('public.hint')}</p>
        </section>
      </div>
    </>
  );
}
