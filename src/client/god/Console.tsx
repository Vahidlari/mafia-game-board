// The God console: top bar with the menu and, by day and in the morning, the eye; the status ribbon, pairing
// requests, the screen of the current phase, the undo toast, the claim hint and the win banner.
import { useEffect, useState } from 'react';
import type { GodView } from '../../views/index.ts';
import { ConnDot } from '../shared/ConnDot.tsx';
import { t } from '../shared/i18n.ts';
import type { ScreenProps } from '../shared/Shell.tsx';
import { ClaimHint } from './ClaimHint.tsx';
import { Create } from './Create.tsx';
import { Day } from './day/Day.tsx';
import { Dealt } from './Dealt.tsx';
import { End } from './End.tsx';
import { Eye } from './Eye.tsx';
import { Intro } from './Intro.tsx';
import { Lobby } from './Lobby.tsx';
import { Menu } from './Menu.tsx';
import { Morning } from './Morning.tsx';
import { Night } from './night/Night.tsx';
import { PairRequests } from './PairRequests.tsx';
import { Ribbon } from './Ribbon.tsx';
import { UndoToast } from './UndoToast.tsx';
import { useClaimHint, useGod, type God, type Sent } from './useGod.ts';
import { WinBanner } from './WinBanner.tsx';

const NOTICE_MS = 4000;

type DayState = { offsetMs: number; midday: boolean; setMidday(on: boolean): void };

function Screen({ god, last, toast, day }: { god: God; last: Sent | null; toast: React.ReactNode; day: DayState }) {
  const game = god.view.game;
  if (!game) return <Create god={god} />;
  const g = { ...god, game };
  if (!game.ended && game.phase === 'lobby') return <Lobby god={g} toast={toast} />;
  if (!game.ended && game.phase === 'dealt') return <Dealt god={g} toast={toast} />;
  if (!game.ended && game.phase === 'night' && game.night?.n === 0) return <Intro god={g} toast={toast} />;
  if (!game.ended && game.phase === 'night') return <Night god={g} last={last} toast={toast} />;
  if (!game.ended && game.phase === 'morning') return <Morning god={g} toast={toast} />;
  if (!game.ended && game.phase === 'day') return <Day god={g} toast={toast} offsetMs={day.offsetMs} midday={day.midday} setMidday={day.setMidday} />;
  if (game.ended) return <End god={g} toast={toast} />;
  return (
    <>
      <div className="god-scroll" data-screen="unbuilt">
        <p className="status">{t('app.unknownView')}</p>
      </div>
      <div className="god-actions">{toast}</div>
    </>
  );
}

export function GodConsole({ view, snapshot, conn }: ScreenProps) {
  const v = view as GodView;
  const { god, last } = useGod(v, conn);
  const claims = useClaimHint(v);
  const [menu, setMenu] = useState(false);
  const [closed, setClosed] = useState(false);
  const [midday, setMidday] = useState(false);
  const night = v.game?.phase === 'night' && !v.game.ended;
  const byDay = v.game?.phase === 'day' && !v.game.ended;
  const sleeping = midday && byDay && v.game?.day?.stage === 'defense';
  const eye = (byDay || v.game?.phase === 'morning') && !v.game?.ended;

  useEffect(() => {
    document.documentElement.toggleAttribute('data-night', night || sleeping);
    return () => document.documentElement.removeAttribute('data-night');
  }, [night, sleeping]);
  // Midday sleep ends with the defense stage.
  useEffect(() => {
    if (midday && !sleeping) setMidday(false);
  }, [midday, sleeping]);

  const closedNow = last?.type === 'closeGame' && snapshot.lastOk?.id === last.id;
  useEffect(() => {
    if (closedNow) setClosed(true);
  }, [closedNow]);
  useEffect(() => {
    if (!closed) return;
    const h = setTimeout(() => setClosed(false), NOTICE_MS);
    return () => clearTimeout(h);
  }, [closed]);

  useEffect(() => {
    if (!v.game) setMenu(false);
  }, [v.game]);

  return (
    <>
      <header className="topbar">
        <h1 className={eye ? 'title title--god title--tight' : 'title title--god'}>{t('app.title')}</h1>
        <ConnDot status={snapshot.status} />
        {v.game && eye && <Eye game={v.game} />}
        {v.game && (
          <button className="btn menu-btn" type="button" onClick={() => setMenu(true)}>
            {t('god.menu')}
          </button>
        )}
      </header>
      {v.game && <Ribbon game={v.game} />}
      <PairRequests requests={v.pairRequests} conn={conn} />
      {v.game && <ClaimHint game={v.game} ids={claims.ids} dismiss={claims.dismiss} />}
      {closed && !v.game && (
        <p className="notice" role="status">
          {t('god.gameClosed')}
        </p>
      )}
      {v.game?.winHint && !v.game.ended && <WinBanner god={god} winner={v.game.winHint} />}
      <Screen god={god} last={last} toast={<UndoToast god={god} last={last} />} day={{ offsetMs: snapshot.offsetMs, midday, setMidday }} />
      {menu && v.game && <Menu god={{ ...god, game: v.game }} onClose={() => setMenu(false)} />}
    </>
  );
}
