import type { PlayerLayouts } from '../../../player/PlayerApp.tsx';
import '../c.css';
import { End } from './End.tsx';
import { Home } from './Home.tsx';
import { Join } from './Join.tsx';
import { LastMove } from './LastMove.tsx';
import { Lobby } from './Lobby.tsx';
import { Night } from './Night.tsx';
import { Recap } from './Recap.tsx';
import { Reference } from './Reference.tsx';
import { Turn } from './Turn.tsx';

/** Theme C's phone layouts: every screen takes exactly the props of theme B's. */
export const playerC: PlayerLayouts = { Join, Lobby, Home, Turn, LastMove, Night, Reference, End, Recap, noteClass: 'c-note' };
