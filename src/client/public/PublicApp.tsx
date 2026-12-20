// Which scene the laptop shows. The layouts are theme B for every theme until themes A and C are built (D2).
import type { PublicView } from '../../views/types.ts';
import type { ScreenProps } from '../shared/Shell.tsx';
import { Board } from '../themes/b/public/Board.tsx';
import { Lobby } from '../themes/b/public/Lobby.tsx';
import { Morning } from '../themes/b/public/Morning.tsx';
import { Night } from '../themes/b/public/Night.tsx';
import { Waiting } from '../themes/b/public/Waiting.tsx';
import '../themes/b/b.css';

export function PublicApp({ view: raw, snapshot }: ScreenProps) {
  const view = raw as PublicView;
  if (view.phase === 'night') return <Night />;
  if (view.phase === 'none') return <Waiting view={view} status={snapshot.status} />;
  if (view.phase === 'lobby') return <Lobby view={view} status={snapshot.status} />;
  if (view.phase === 'morning' && !view.ended) return <Morning view={view} status={snapshot.status} />;
  return <Board view={view} status={snapshot.status} />;
}
