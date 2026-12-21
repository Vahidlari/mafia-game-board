// The phone's recap (S17 decision 5) in theme B: the theme's header, then every round, then the back button.
import type { PlayerView } from '../../../../views/types.ts';
import type { Status } from '../../../shared/net/index.ts';
import { PhoneRecap } from '../../recap/Screens.tsx';
import { Head } from './Head.tsx';

export function Recap({ view, me, status, onBack }: { view: PlayerView; me: NonNullable<PlayerView['me']>; status: Status; onBack: () => void }) {
  return <PhoneRecap view={view} layout="b" className="b-screen b-recap" head={<Head view={view} me={me} status={status} />} onBack={onBack} />;
}
