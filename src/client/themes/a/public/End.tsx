// The end scene: a spotlight slowly opens on the winners, then every player with his role, the winners marked.
// It is over within 4 s.
import type { PublicView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { toFaDigits } from '../../../shared/format.ts';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import type { Status } from '../../../shared/net/index.ts';
import { ROLE_SIDE } from '../../../shared/roles.ts';
import { Portrait } from '../Portrait.tsx';
import { Emblem } from '../../../shared/ui/Emblem.tsx';
import '../../recap/recap.css';

export function End({ view, status }: { view: PublicView; status: Status }) {
  const winner = (view.ended as NonNullable<PublicView['ended']>).winner;
  const roster = view.roster ?? [];
  return (
    <div className="a-screen a-tv a-end a-end--tv" data-screen="end" data-layout="a" data-winner-side={winner}>
      <div className={winner === 'citizen' ? 'a-beam a-beam--won' : 'a-beam a-beam--mafia'} aria-hidden="true" />
      <header className="topbar">
        <h1 className="title a-end__title" data-end-title>
          {t(winner === 'citizen' ? 'end.citizens' : 'end.mafia')}
        </h1>
        <ConnDot status={status} />
      </header>
      <p className="a-line a-end__line">{t(winner === 'citizen' ? 'public.end.citizens' : 'public.end.mafia')}</p>
      <h2 className="a-heading a-end__roles-title">{t('end.roles')}</h2>
      <ol className="a-end__roster" data-many={roster.length > 12 ? '' : undefined}>
        {roster.map((p) => {
          const won = p.publicRole !== undefined && ROLE_SIDE[p.publicRole] === winner;
          return (
            <li key={p.id} data-end-player={p.id} data-winner={won ? '' : undefined} data-alive={p.alive ? 'yes' : 'no'}>
              <Portrait p={p} />
              <div className="a-end__who">
                <span className="a-end__name">
                  <Name>{p.name}</Name>
                  {p.seat !== null && <span className="a-seat__n">{toFaDigits(p.seat)}</span>}
                </span>
                {p.publicRole && <Emblem id={p.publicRole} />}
                {won && <span className="a-tag a-tag--win">{t('end.winner')}</span>}
              </div>
            </li>
          );
        })}
      </ol>
      {view.recap && (
        <p className="recap-hint" data-recap-hint>
          {t('recap.hint')}
        </p>
      )}
    </div>
  );
}
