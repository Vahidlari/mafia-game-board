// The phone from dealing on: who you are, your folder, and the table as polaroids in seat order with public roles only.
import type { ReactNode } from 'react';
import type { PlayerView, RosterEntry } from '../../../../views/types.ts';
import { roleName } from '../../../shared/content.ts';
import { t } from '../../../shared/i18n.ts';
import type { Status } from '../../../shared/net/index.ts';
import { Polaroid } from '../Polaroid.tsx';
import { Head } from './Head.tsx';
import { RoleCard } from './RoleCard.tsx';
import { Speaking } from './Speaking.tsx';

type Props = { view: PlayerView; me: NonNullable<PlayerView['me']>; status: Status; tapped: boolean; onReference(): void; top?: ReactNode };

function Row({ p, me }: { p: RosterEntry; me: boolean }) {
  return (
    <li className="c-row" data-roster-row={p.id} data-alive={p.alive ? 'yes' : 'no'} data-me={me ? '' : undefined}>
      <Polaroid p={p}>{p.publicRole && <span className="c-tag">{roleName(p.publicRole)}</span>}</Polaroid>
    </li>
  );
}

export function Home({ view, me, status, tapped, onReference, top }: Props) {
  return (
    <div className="c-screen" data-screen="home" data-layout="c">
      <Head view={view} me={me} status={status} />
      {!me.alive && (
        <p className="c-out" data-out>
          {t('player.out')}
        </p>
      )}
      <Speaking view={view} />
      {top}
      <RoleCard role={me.ownRole} />
      <button type="button" className="btn c-ref-open" data-action="reference" onClick={onReference}>
        {t('player.ref.open')}
      </button>
      {!tapped && <p className="hint hint--tap">{t('keepAwake.hint')}</p>}
      <section className="c-roster">
        <h2 className="c-heading">{t('player.roster.title')}</h2>
        <ol>
          {(view.roster ?? []).map((p) => (
            <Row key={p.id} p={p} me={p.id === me.id} />
          ))}
        </ol>
      </section>
    </div>
  );
}
