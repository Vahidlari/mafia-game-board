// Which screen the phone shows. The layout set follows the game's theme: each of A, B and C has its own (D2). Every
// set takes exactly B's props, so no theme sees more than another.
import type { JoinView, PlayerView } from '../../views/types.ts';
import type { ScreenProps } from '../shared/Shell.tsx';
import { t } from '../shared/i18n.ts';
import { playerA } from '../themes/a/player/index.ts';
import { playerC } from '../themes/c/player/index.ts';
import { End } from '../themes/b/player/End.tsx';
import { Home } from '../themes/b/player/Home.tsx';
import { LastMove } from '../themes/b/player/LastMove.tsx';
import { Join } from '../themes/b/player/Join.tsx';
import { Lobby } from '../themes/b/player/Lobby.tsx';
import { Night } from '../themes/b/player/Night.tsx';
import { Recap } from '../themes/b/player/Recap.tsx';
import { Reference } from '../themes/b/player/Reference.tsx';
import { Turn } from '../themes/b/player/Turn.tsx';
import '../themes/b/b.css';
import { useSettle } from '../shared/motion.ts';
import { useBuzz } from './useBuzz.ts';
import { useClosed } from './useClosed.ts';
import { useJoin } from './useJoin.ts';
import { useRecap } from './useRecap.ts';
import { useReference } from './useReference.ts';

export type PlayerLayouts = {
  Join: typeof Join;
  Lobby: typeof Lobby;
  Home: typeof Home;
  Turn: typeof Turn;
  LastMove: typeof LastMove;
  Night: typeof Night;
  Reference: typeof Reference;
  End: typeof End;
  /** The timeline after the end (S17). */
  Recap: typeof Recap;
  /** The class of the upload note. */
  noteClass: string;
};

const playerB: PlayerLayouts = { Join, Lobby, Home, Turn, LastMove, Night, Reference, End, Recap, noteClass: 'b-note' };

export function PlayerApp({ view: raw, snapshot, conn, tapped }: ScreenProps) {
  const view = raw as JoinView | PlayerView;
  useSettle(snapshot);
  const closed = useClosed(view);
  const join = useJoin(conn, snapshot.status);
  const inGame = view.kind === 'game' && view.phase !== 'night' && !!view.me;
  const reference = useReference(inGame);
  const recap = useRecap(view.kind === 'game' && !!view.ended && !!view.recap);
  useBuzz(view.kind === 'game' ? view.timer : undefined, snapshot.offsetMs);

  const L = { a: playerA, b: playerB, c: playerC }[view.theme];
  const screen = () => {
    if (view.kind === 'join') return <L.Join view={view} join={join} status={snapshot.status} closed={closed} />;
    if (view.ended && view.me) {
      if (recap.shown) return <L.Recap view={view} me={view.me} status={snapshot.status} onBack={recap.close} />;
      return <L.End view={view} me={view.me} status={snapshot.status} onRecap={recap.open} />;
    }
    if (view.phase === 'night' || !view.me) return <L.Night view={view} />;
    if (reference.shown) return <L.Reference role={view.me.ownRole} onBack={reference.close} />;
    if (view.phase === 'lobby') return <L.Lobby me={view.me} roster={view.roster ?? []} status={snapshot.status} tapped={tapped} />;
    if (view.timer && view.phase === 'day') return <L.Turn view={view} me={view.me} timer={view.timer} offsetMs={snapshot.offsetMs} status={snapshot.status} />;
    const top = view.card ? <L.LastMove card={view.card} /> : undefined;
    return <L.Home view={view} me={view.me} status={snapshot.status} tapped={tapped} onReference={reference.open} top={top} />;
  };

  const dark = view.kind === 'game' && view.phase === 'night';
  return (
    <>
      {screen()}
      {!dark && join.upload !== 'idle' && (
        <div className={L.noteClass} role="status" data-upload={join.upload}>
          {t(join.upload === 'busy' ? 'player.new.busy' : 'player.new.photoFailed')}
        </div>
      )}
    </>
  );
}
