// In the lobby: your own portrait in the lamp's light and everyone who has come.
import type { PlayerView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { t, Text } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import type { Status } from '../../../shared/net/index.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';
import { Arrivals } from '../Arrivals.tsx';

type Props = { me: NonNullable<PlayerView['me']>; roster: NonNullable<PlayerView['roster']>; status: Status; tapped: boolean };

export function Lobby({ me, roster, status, tapped }: Props) {
  return (
    <div className="a-screen" data-screen="lobby" data-layout="a">
      <header className="topbar">
        <h1 className="title">{t('app.title')}</h1>
        <ConnDot status={status} />
      </header>
      <div className="a-me">
        <Avatar name={me.name} avatar={me.avatar} />
        <p className="a-heading">
          <Text k="player.hello" params={{ name: <Name>{me.name}</Name> }} />
        </p>
        <p className="a-hint">{t('player.lobby.wait')}</p>
      </div>
      <p className="a-count">{t('player.lobby.count', { n: roster.length })}</p>
      <Arrivals roster={roster} />
      {!tapped && <p className="hint hint--tap">{t('keepAwake.hint')}</p>}
    </div>
  );
}
