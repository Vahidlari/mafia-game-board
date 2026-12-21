// Which scene the laptop shows. The layouts are theme B for every theme until themes A and C are built (D2).
import type { PublicView } from '../../views/types.ts';
import type { ScreenProps } from '../shared/Shell.tsx';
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

export function PublicApp({ view: raw, snapshot }: ScreenProps) {
  const view = raw as PublicView;
  if (view.ended) return <End view={view} status={snapshot.status} />;
  if (view.phase === 'night') return <Night />;
  if (view.phase === 'none') return <Waiting view={view} status={snapshot.status} />;
  if (view.phase === 'lobby') return <Lobby view={view} status={snapshot.status} />;
  if (view.phase === 'day' && view.day) return isMidday(view) ? <Midday view={view} /> : <Day view={view} status={snapshot.status} offsetMs={snapshot.offsetMs} />;
  if (view.phase === 'morning') return <Morning view={view} status={snapshot.status} />;
  return <Board view={view} status={snapshot.status} />;
}
