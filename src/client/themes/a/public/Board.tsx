// After dealing: the phase and the table in seat order. The day and the end have their own scenes.
import type { PublicView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { roleName } from '../../../shared/content.ts';
import { toFaDigits } from '../../../shared/format.ts';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import { phaseTitle } from '../../../shared/phaseTitle.ts';
import type { Status } from '../../../shared/net/index.ts';
import { Portrait } from '../Portrait.tsx';

export function Board({ view, status }: { view: PublicView; status: Status }) {
  const roster = view.roster ?? [];
  return (
    <div className="a-screen a-tv" data-screen="board" data-layout="a">
      <header className="topbar">
        <h1 className="title" data-phase-title>
          {phaseTitle(view)}
        </h1>
        <ConnDot status={status} />
      </header>
      {view.phase === 'dealt' && !view.ended && <p className="a-line">{t('public.dealt')}</p>}
      <ol className="a-board" data-many={roster.length > 12 ? '' : undefined}>
        {roster.map((p) => (
          <li key={p.id} className="a-seat" data-seat={p.seat ?? ''} data-alive={p.alive ? 'yes' : 'no'}>
            <Portrait p={p} />
            <Name>{p.name}</Name>
            {p.seat !== null && <span className="a-seat__n">{toFaDigits(p.seat)}</span>}
            {p.publicRole && <span className="a-tag">{roleName(p.publicRole)}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
