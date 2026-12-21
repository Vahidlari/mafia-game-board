// Which screen the phone shows. The layouts are theme B for every theme until themes A and C are built (D2).
import type { JoinView, PlayerView } from '../../views/types.ts';
import type { ScreenProps } from '../shared/Shell.tsx';
import { t } from '../shared/i18n.ts';
import { End } from '../themes/b/player/End.tsx';
import { Home } from '../themes/b/player/Home.tsx';
import { LastMove } from '../themes/b/player/LastMove.tsx';
import { Join } from '../themes/b/player/Join.tsx';
import { Lobby } from '../themes/b/player/Lobby.tsx';
import { Night } from '../themes/b/player/Night.tsx';
import { Reference } from '../themes/b/player/Reference.tsx';
import { Turn } from '../themes/b/player/Turn.tsx';
import '../themes/b/b.css';
import { useBuzz } from './useBuzz.ts';
import { useClosed } from './useClosed.ts';
import { useJoin } from './useJoin.ts';
import { useReference } from './useReference.ts';

export function PlayerApp({ view: raw, snapshot, conn, tapped }: ScreenProps) {
  const view = raw as JoinView | PlayerView;
  const closed = useClosed(view);
  const join = useJoin(conn, snapshot.status);
  const inGame = view.kind === 'game' && view.phase !== 'night' && !!view.me;
  const reference = useReference(inGame);
  useBuzz(view.kind === 'game' ? view.timer : undefined, snapshot.offsetMs);

  const screen = () => {
    if (view.kind === 'join') return <Join view={view} join={join} status={snapshot.status} closed={closed} />;
    if (view.ended && view.me) return <End view={view} me={view.me} status={snapshot.status} />;
    if (view.phase === 'night' || !view.me) return <Night view={view} />;
    if (reference.shown) return <Reference role={view.me.ownRole} onBack={reference.close} />;
    if (view.phase === 'lobby') return <Lobby me={view.me} roster={view.roster ?? []} status={snapshot.status} tapped={tapped} />;
    if (view.timer && view.phase === 'day') return <Turn view={view} me={view.me} timer={view.timer} offsetMs={snapshot.offsetMs} status={snapshot.status} />;
    const top = view.card ? <LastMove card={view.card} /> : undefined;
    return <Home view={view} me={view.me} status={snapshot.status} tapped={tapped} onReference={reference.open} top={top} />;
  };

  const dark = view.kind === 'game' && view.phase === 'night';
  return (
    <>
      {screen()}
      {!dark && join.upload !== 'idle' && (
        <div className="b-note" role="status" data-upload={join.upload}>
          {t(join.upload === 'busy' ? 'player.new.busy' : 'player.new.photoFailed')}
        </div>
      )}
    </>
  );
}
