import type { PublicLayouts } from '../../../public/PublicApp.tsx';
import '../c.css';
import { Board } from './Board.tsx';
import { Day } from './Day.tsx';
import { End } from './End.tsx';
import { Lobby } from './Lobby.tsx';
import { Midday } from './Midday.tsx';
import { Morning } from './Morning.tsx';
import { Night } from './Night.tsx';
import { Recap } from './Recap.tsx';
import { Waiting } from './Waiting.tsx';

/** Theme C's laptop layouts: every scene takes exactly the props of theme B's. */
export const publicC: PublicLayouts = { Waiting, Lobby, Board, Night, Morning, Day, Midday, End, Recap };
