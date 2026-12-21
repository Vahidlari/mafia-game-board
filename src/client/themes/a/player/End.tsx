// The phone at the end: your role, who won, and every role.
import type { PlayerView, RosterEntry } from '../../../../views/types.ts';
import { toFaDigits } from '../../../shared/format.ts';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import type { Status } from '../../../shared/net/index.ts';
import { ROLE_SIDE } from '../../../shared/roles.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';
import { Emblem } from '../../../shared/ui/Emblem.tsx';
import { Head } from './Head.tsx';

const wonKey = { citizen: 'end.citizens', mafia: 'end.mafia' } as const;

function Row({ p, winner, me }: { p: RosterEntry; winner: 'citizen' | 'mafia'; me: boolean }) {
  const won = p.publicRole !== undefined && ROLE_SIDE[p.publicRole] === winner;
  return (
    <li className="a-row" data-end-player={p.id} data-roster-row={p.id} data-winner={won ? '' : undefined} data-me={me ? '' : undefined} data-alive={p.alive ? 'yes' : 'no'}>
      <span className="a-row__seat">{p.seat === null ? '' : toFaDigits(p.seat)}</span>
      <Avatar name={p.name} avatar={p.avatar} />
      <span className="a-row__name">
        <Name>{p.name}</Name>
      </span>
      {p.publicRole && <Emblem id={p.publicRole} />}
      {won && <span className="a-tag a-tag--win">{t('end.winner')}</span>}
    </li>
  );
}

export function End({ view, me, status }: { view: PlayerView; me: NonNullable<PlayerView['me']>; status: Status }) {
  const winner = (view.ended as NonNullable<PlayerView['ended']>).winner;
  const mine = me.ownRole;
  const won = mine !== undefined && ROLE_SIDE[mine] === winner;
  return (
    <div className="a-screen a-end" data-screen="end" data-layout="a" data-won={won ? 'yes' : 'no'}>
      <Head view={view} me={me} status={status} />
      <h2 className="a-heading a-end__title">{t(wonKey[winner])}</h2>
      <p className="a-end__result" data-end-result>
        {won ? t('player.end.won') : t('player.end.lost')}
      </p>
      {mine && (
        <section className="a-end__mine" data-end-mine>
          <h3 className="a-label">{t('player.end.mine')}</h3>
          <Emblem id={mine} />
        </section>
      )}
      <section className="a-roster">
        <h2 className="a-heading">{t('end.roles')}</h2>
        <ol>
          {(view.roster ?? []).map((p) => (
            <Row key={p.id} p={p} winner={winner} me={p.id === me.id} />
          ))}
        </ol>
      </section>
    </div>
  );
}
