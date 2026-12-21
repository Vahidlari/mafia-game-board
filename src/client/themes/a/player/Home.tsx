// The phone from dealing on: who you are, your card, and the table in seat order with public roles only.
import type { ReactNode } from 'react';
import type { PlayerView, RosterEntry } from '../../../../views/types.ts';
import { roleName } from '../../../shared/content.ts';
import { toFaDigits } from '../../../shared/format.ts';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import type { Status } from '../../../shared/net/index.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';
import { Head } from './Head.tsx';
import { RoleCard } from './RoleCard.tsx';
import { Speaking } from './Speaking.tsx';

type Props = { view: PlayerView; me: NonNullable<PlayerView['me']>; status: Status; tapped: boolean; onReference(): void; top?: ReactNode };

function Row({ p, me }: { p: RosterEntry; me: boolean }) {
  return (
    <li className="a-row" data-roster-row={p.id} data-alive={p.alive ? 'yes' : 'no'} data-me={me ? '' : undefined}>
      <span className="a-row__seat">{p.seat === null ? '' : toFaDigits(p.seat)}</span>
      <Avatar name={p.name} avatar={p.avatar} />
      <span className="a-row__name">
        <Name>{p.name}</Name>
      </span>
      {p.publicRole && <span className="a-tag">{roleName(p.publicRole)}</span>}
      {!p.alive && <span className="a-tag a-tag--out">{t('player.roster.out')}</span>}
    </li>
  );
}

export function Home({ view, me, status, tapped, onReference, top }: Props) {
  return (
    <div className="a-screen" data-screen="home" data-layout="a">
      <Head view={view} me={me} status={status} />
      {!me.alive && (
        <p className="a-out" data-out>
          {t('player.out')}
        </p>
      )}
      <Speaking view={view} />
      {top}
      <RoleCard role={me.ownRole} />
      <button type="button" className="btn a-ref-open" data-action="reference" onClick={onReference}>
        {t('player.ref.open')}
      </button>
      {!tapped && <p className="hint hint--tap">{t('keepAwake.hint')}</p>}
      <section className="a-roster">
        <h2 className="a-heading">{t('player.roster.title')}</h2>
        <ol>
          {(view.roster ?? []).map((p) => (
            <Row key={p.id} p={p} me={p.id === me.id} />
          ))}
        </ol>
      </section>
    </div>
  );
}
