import type { NetcheckView } from '../../protocol/netcheck.ts';
import { ConnDot } from '../shared/ConnDot.tsx';
import { t } from '../shared/i18n.ts';
import type { ScreenProps } from '../shared/Shell.tsx';
import { TimerRing } from '../shared/TimerRing.tsx';

export function PlayerNetcheck({ view, snapshot, tapped }: ScreenProps) {
  const v = view as NetcheckView;
  return (
    <>
      <header className="topbar">
        <h1 className="title">{t('netcheck.title')}</h1>
        <ConnDot status={snapshot.status} />
      </header>
      <p className="hint">{t('netcheck.playerHint')}</p>
      <TimerRing timer={v.timer} offsetMs={snapshot.offsetMs} />
      {!tapped && <p className="hint hint--tap">{t('keepAwake.hint')}</p>}
    </>
  );
}
