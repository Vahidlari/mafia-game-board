// After dealing: the phase and the table in seat order. The day and the end have their own scenes.
import type { PublicView } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { roleName } from '../../../shared/content.ts';
import { toFaDigits } from '../../../shared/format.ts';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import { phaseTitle } from '../../../shared/phaseTitle.ts';
import type { Status } from '../../../shared/net/index.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';

export function Board({ view, status }: { view: PublicView; status: Status }) {
  const roster = view.roster ?? [];
  return (
    <div className="b-screen b-tv" data-screen="board">
      <header className="topbar">
        <h1 className="title">{phaseTitle(view)}</h1>
        <ConnDot status={status} />
      </header>
      {view.phase === 'dealt' && !view.ended && <p className="b-line">{t('public.dealt')}</p>}
      <ol className="b-board" data-many={roster.length > 12 ? '' : undefined}>
        {roster.map((p) => (
          <li key={p.id} className="b-seat" data-seat={p.seat ?? ''} data-alive={p.alive ? 'yes' : 'no'}>
            <Avatar name={p.name} avatar={p.avatar} />
            <Name>{p.name}</Name>
            {p.seat !== null && <span className="b-seat__n">{toFaDigits(p.seat)}</span>}
            {p.publicRole && <span className="b-tag">{roleName(p.publicRole)}</span>}
            {!p.alive && <span className="b-tag b-tag--out">{t('player.roster.out')}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
