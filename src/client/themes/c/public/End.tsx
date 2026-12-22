// The end scene: the winners' folder with the winner stamp, then every player with his role, the winners marked.
// It is over within 4 s.
import type { CSSProperties } from 'react';
import type { PublicView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { t } from '../../../shared/i18n.ts';
import type { Status } from '../../../shared/net/index.ts';
import { ROLE_SIDE } from '../../../shared/roles.ts';
import { Polaroid } from '../Polaroid.tsx';
import { Stamp } from '../Marks.tsx';
import { Emblem } from '../../../shared/ui/Emblem.tsx';
import '../../recap/recap.css';

export function End({ view, status }: { view: PublicView; status: Status }) {
  const winner = (view.ended as NonNullable<PublicView['ended']>).winner;
  const roster = view.roster ?? [];
  return (
    <div className="c-screen c-tv c-end c-end--tv" data-screen="end" data-layout="c" data-winner-side={winner}>
      <header className="topbar">
        <h1 className="title c-end__title" data-end-title>
          {t(winner === 'citizen' ? 'end.citizens' : 'end.mafia')}
        </h1>
        <ConnDot status={status} />
      </header>
      <p className="c-line c-end__line">{t(winner === 'citizen' ? 'public.end.citizens' : 'public.end.mafia')}</p>
      <h2 className="c-heading c-end__roles-title">{t('end.roles')}</h2>
      <ol className="c-end__roster" data-many={roster.length > 12 ? '' : undefined} style={{ '--cols': Math.max(1, Math.ceil(roster.length / 2)) } as CSSProperties}>
        {roster.map((p) => {
          const won = p.publicRole !== undefined && ROLE_SIDE[p.publicRole] === winner;
          return (
            <li key={p.id} data-end-player={p.id} data-winner={won ? '' : undefined} data-alive={p.alive ? 'yes' : 'no'}>
              <Polaroid p={p} audience="public">
                {p.publicRole && <Emblem id={p.publicRole} />}
                {won && <Stamp text={t('end.winner')} className="c-stamp--win" thump />}
              </Polaroid>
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
