import type { NetcheckGodView } from '../../protocol/netcheck.ts';
import { DEMO_EXTEND_MS } from '../../protocol/netcheck.ts';
import { ConnDot } from '../shared/ConnDot.tsx';
import { t } from '../shared/i18n.ts';
import type { ScreenProps } from '../shared/Shell.tsx';
import { TimerRing } from '../shared/TimerRing.tsx';
import { PairRequests } from './PairRequests.tsx';
import { Counts } from '../shared/Counts.tsx';

export function GodNetcheck({ view, snapshot, conn, tapped }: ScreenProps) {
  const v = view as NetcheckGodView;
  const timer = v.timer;
  const live = !!timer && !timer.ended;
  const isPaused = live && timer.pausedRemainingMs !== undefined;
  const primary = !live ? 'start' : isPaused ? 'resume' : 'pause';
  const send = (type: string) => conn.command(type, {}, v.step);
  return (
    <>
      <header className="topbar">
        <h1 className="title">{t('netcheck.title')}</h1>
        <ConnDot status={snapshot.status} />
      </header>
      <PairRequests requests={v.pairRequests} conn={conn} />
      <div className="god-scroll">
        <Counts counts={v.connected} />
        <TimerRing timer={timer} offsetMs={snapshot.offsetMs} />
        {!tapped && <p className="hint hint--tap">{t('keepAwake.hint')}</p>}
      </div>
      <div className="god-actions">
        <button className="btn btn--god" type="button" disabled={!live} onClick={() => send('extend')}>
          {t('netcheck.extend', { seconds: DEMO_EXTEND_MS / 1000 })}
        </button>
        <button className="btn btn--primary" type="button" onClick={() => send(primary)}>
          {t(`netcheck.${primary}`)}
        </button>
      </div>
    </>
  );
}
