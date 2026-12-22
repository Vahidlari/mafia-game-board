// After dealing: the phase and the table in seat order. The day and the end have their own scenes.
import type { PublicView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { roleName } from '../../../shared/content.ts';
import { t } from '../../../shared/i18n.ts';
import { phaseTitle } from '../../../shared/phaseTitle.ts';
import type { Status } from '../../../shared/net/index.ts';
import { Polaroid } from '../Polaroid.tsx';

export function Board({ view, status }: { view: PublicView; status: Status }) {
  const roster = view.roster ?? [];
  return (
    <div className="c-screen c-tv" data-screen="board" data-layout="c">
      <header className="topbar">
        <h1 className="title" data-phase-title>
          {phaseTitle(view)}
        </h1>
        <ConnDot status={status} />
      </header>
      {view.phase === 'dealt' && !view.ended && <p className="c-line">{t('public.dealt')}</p>}
      <ol className="c-board" data-many={roster.length > 12 ? '' : undefined}>
        {roster.map((p) => (
          <li key={p.id} className="c-seat" data-seat={p.seat ?? ''} data-alive={p.alive ? 'yes' : 'no'}>
            <Polaroid p={p} audience="public">{p.publicRole && <span className="c-tag">{roleName(p.publicRole)}</span>}</Polaroid>
          </li>
        ))}
      </ol>
    </div>
  );
}
