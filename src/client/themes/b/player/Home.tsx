// The phone from dealing on: who you are, your card, and the table in seat order with public roles only.
import type { PlayerView, RosterEntry } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { roleName } from '../../../shared/content.ts';
import { toFaDigits } from '../../../shared/format.ts';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import type { Status } from '../../../shared/net/index.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';
import { RoleCard } from './RoleCard.tsx';

type Props = { view: PlayerView; me: NonNullable<PlayerView['me']>; status: Status; tapped: boolean; onReference(): void };

/** The player view carries no day number, so a day has no title of its own here. */
function phaseTitle(view: PlayerView): string | null {
  if (view.ended) return t('phase.ended');
  if (view.phase === 'dealt') return t('phase.dealt');
  if (view.phase === 'morning') return t('phase.morning');
  return null;
}

function Row({ p, me }: { p: RosterEntry; me: boolean }) {
  return (
    <li className="b-row" data-roster-row={p.id} data-alive={p.alive ? 'yes' : 'no'} data-me={me ? '' : undefined}>
      <span className="b-row__seat">{p.seat === null ? '' : toFaDigits(p.seat)}</span>
      <Avatar name={p.name} avatar={p.avatar} />
      <span className="b-row__name">
        <Name>{p.name}</Name>
      </span>
      {p.publicRole && <span className="b-tag">{roleName(p.publicRole)}</span>}
      {!p.alive && <span className="b-tag b-tag--out">{t('player.roster.out')}</span>}
    </li>
  );
}

export function Home({ view, me, status, tapped, onReference }: Props) {
  const title = phaseTitle(view);
  return (
    <div className="b-screen" data-screen="home">
      <header className="b-head">
        <Avatar name={me.name} avatar={me.avatar} />
        <span className="b-head__who">
          <Name>{me.name}</Name>
          {me.seat !== null && <small>{t('player.seat', { n: me.seat })}</small>}
        </span>
        <span className="b-head__end">
          {title && <span className="b-phase">{title}</span>}
          <ConnDot status={status} />
        </span>
      </header>
      {!me.alive && <p className="b-out">{t('player.out')}</p>}
      <RoleCard role={me.ownRole} />
      <button type="button" className="btn b-ref-open" data-action="reference" onClick={onReference}>
        {t('player.ref.open')}
      </button>
      {!tapped && <p className="hint hint--tap">{t('keepAwake.hint')}</p>}
      <section className="b-roster">
        <h2 className="b-heading">{t('player.roster.title')}</h2>
        <ol>
          {(view.roster ?? []).map((p) => (
            <Row key={p.id} p={p} me={p.id === me.id} />
          ))}
        </ol>
      </section>
    </div>
  );
}
