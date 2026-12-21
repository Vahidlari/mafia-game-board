// The phone's header: who you are, the phase title and the connection.
import type { PlayerView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import type { Status } from '../../../shared/net/index.ts';
import { phaseTitle } from '../../../shared/phaseTitle.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';

export function Head({ view, me, status }: { view: PlayerView; me: NonNullable<PlayerView['me']>; status: Status }) {
  const title = phaseTitle(view);
  return (
    <header className="c-head">
      <Avatar name={me.name} avatar={me.avatar} />
      <span className="c-head__who">
        <Name>{me.name}</Name>
        {me.seat !== null && <small>{t('player.seat', { n: me.seat })}</small>}
      </span>
      <span className="c-head__end">
        {title && (
          <span className="c-phase" data-phase-title>
            {title}
          </span>
        )}
        <ConnDot status={status} />
      </span>
    </header>
  );
}
