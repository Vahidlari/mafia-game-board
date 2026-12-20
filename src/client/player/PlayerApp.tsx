// Which screen the phone shows. The layouts are theme B for every theme until themes A and C are built (D2).
import type { JoinView, PlayerView } from '../../views/types.ts';
import type { ScreenProps } from '../shared/Shell.tsx';
import { t } from '../shared/i18n.ts';
import { Home } from '../themes/b/player/Home.tsx';
import { Join } from '../themes/b/player/Join.tsx';
import { Lobby } from '../themes/b/player/Lobby.tsx';
import { Night } from '../themes/b/player/Night.tsx';
import { Reference } from '../themes/b/player/Reference.tsx';
import '../themes/b/b.css';
import { useClosed } from './useClosed.ts';
import { useJoin } from './useJoin.ts';
import { useReference } from './useReference.ts';

export function PlayerApp({ view: raw, snapshot, conn, tapped }: ScreenProps) {
  const view = raw as JoinView | PlayerView;
  const closed = useClosed(view);
  const join = useJoin(conn, snapshot.status);
  const inGame = view.kind === 'game' && view.phase !== 'night' && !!view.me;
  const reference = useReference(inGame);

  const screen = () => {
    if (view.kind === 'join') return <Join view={view} join={join} status={snapshot.status} closed={closed} />;
    if (view.phase === 'night' || !view.me) return <Night />;
    if (reference.shown) return <Reference role={view.me.ownRole} onBack={reference.close} />;
    if (view.phase === 'lobby') return <Lobby me={view.me} roster={view.roster ?? []} status={snapshot.status} tapped={tapped} />;
    return <Home view={view} me={view.me} status={snapshot.status} tapped={tapped} onReference={reference.open} />;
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
