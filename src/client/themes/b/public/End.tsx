// The end scene (S14 decision 9): the winners' title eases in, then every player with his role, the winners marked.
import type { PublicView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { toFaDigits } from '../../../shared/format.ts';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import type { Status } from '../../../shared/net/index.ts';
import { ROLE_SIDE } from '../../../shared/roles.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';
import { Emblem } from '../../../shared/ui/Emblem.tsx';
import '../../recap/recap.css';

export function End({ view, status }: { view: PublicView; status: Status }) {
  const winner = (view.ended as NonNullable<PublicView['ended']>).winner;
  const roster = view.roster ?? [];
  return (
    <div className="b-screen b-tv b-end b-end--tv" data-screen="end" data-winner-side={winner}>
      <div className={winner === 'citizen' ? 'b-dawn b-dawn--won' : 'b-dawn b-dawn--mafia'} aria-hidden="true">
        {winner === 'citizen' ? (
          <>
            <span className="b-dawn__sun" />
            <span className="b-dawn__dome" />
          </>
        ) : (
          <span className="b-moon" />
        )}
      </div>
      <header className="topbar">
        <h1 className="title b-end__title" data-end-title>
          {t(winner === 'citizen' ? 'end.citizens' : 'end.mafia')}
        </h1>
        <ConnDot status={status} />
      </header>
      <p className="b-line b-end__line">{t(winner === 'citizen' ? 'public.end.citizens' : 'public.end.mafia')}</p>
      <h2 className="b-heading">{t('end.roles')}</h2>
      <ol className="b-end__roster" data-many={roster.length > 12 ? '' : undefined}>
        {roster.map((p) => {
          const won = p.publicRole !== undefined && ROLE_SIDE[p.publicRole] === winner;
          return (
            <li key={p.id} data-end-player={p.id} data-winner={won ? '' : undefined} data-alive={p.alive ? 'yes' : 'no'}>
              <Avatar name={p.name} avatar={p.avatar} />
              <Name>{p.name}</Name>
              {p.seat !== null && <span className="b-seat__n">{toFaDigits(p.seat)}</span>}
              {p.publicRole && <Emblem id={p.publicRole} />}
              {won && <span className="b-tag b-tag--win">{t('end.winner')}</span>}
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
