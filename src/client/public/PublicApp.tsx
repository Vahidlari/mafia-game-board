// Which scene the laptop shows. The layout set follows the game's theme: each of A, B and C has its own (D2). Every
// set takes exactly B's props, so no theme sees more than another.
import type { PublicView } from '../../views/types.ts';
import type { ScreenProps } from '../shared/Shell.tsx';
import { publicA } from '../themes/a/public/index.ts';
import { publicC } from '../themes/c/public/index.ts';
import { Board } from '../themes/b/public/Board.tsx';
import { Day } from '../themes/b/public/Day.tsx';
import { End } from '../themes/b/public/End.tsx';
import { Lobby } from '../themes/b/public/Lobby.tsx';
import { isMidday } from '../themes/b/public/midday.ts';
import { Midday } from '../themes/b/public/Midday.tsx';
import { Morning } from '../themes/b/public/Morning.tsx';
import { Night } from '../themes/b/public/Night.tsx';
import { Waiting } from '../themes/b/public/Waiting.tsx';
import '../themes/b/b.css';

export type PublicLayouts = {
  Waiting: typeof Waiting;
  Lobby: typeof Lobby;
  Board: typeof Board;
  Night: typeof Night;
  Morning: typeof Morning;
  Day: typeof Day;
  Midday: typeof Midday;
  End: typeof End;
};

const publicB: PublicLayouts = { Waiting, Lobby, Board, Night, Morning, Day, Midday, End };

export function PublicApp({ view: raw, snapshot }: ScreenProps) {
  const view = raw as PublicView;
  const L = { a: publicA, b: publicB, c: publicC }[view.theme];
  if (view.ended) return <L.End view={view} status={snapshot.status} />;
  if (view.phase === 'night') return <L.Night />;
  if (view.phase === 'none') return <L.Waiting view={view} status={snapshot.status} />;
  if (view.phase === 'lobby') return <L.Lobby view={view} status={snapshot.status} />;
  if (view.phase === 'day' && view.day) return isMidday(view) ? <L.Midday view={view} /> : <L.Day view={view} status={snapshot.status} offsetMs={snapshot.offsetMs} />;
  if (view.phase === 'morning') return <L.Morning view={view} status={snapshot.status} />;
  return <L.Board view={view} status={snapshot.status} />;
}
