// The morning on the laptop (F3): the dawn scene until God publishes, then each item as he does, over the table.
// Names and public role names only; the inquiry lists roles and no names.
import type { MorningView, PublicView, RosterEntry } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { roleName } from '../../../shared/content.ts';
import { toFaDigits } from '../../../shared/format.ts';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import { phaseTitle } from '../../../shared/phaseTitle.ts';
import type { Status } from '../../../shared/net/index.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';
import { Emblem } from '../../../shared/ui/Emblem.tsx';

function Item({ entry, roster }: { entry: MorningView; roster: RosterEntry[] }) {
  const people = (entry.players ?? []).map((id) => roster.find((p) => p.id === id)).filter((p): p is RosterEntry => !!p);
  const said =
    entry.item === 'dead'
      ? people.length === 0
        ? t('public.morning.deadNone')
        : t(people.length === 1 ? 'public.morning.deadOne' : 'public.morning.deadMany')
      : entry.item === 'inquiry'
        ? t('public.morning.inquiry')
        : t(`public.morning.${entry.item}`);
  return (
    <li className="b-news" data-item={entry.item}>
      {people.length > 0 && (
        <ul className="b-news__people">
          {people.map((p) => (
            <li key={p.id}>
              <Avatar name={p.name} avatar={p.avatar} />
              <Name>{p.name}</Name>
            </li>
          ))}
        </ul>
      )}
      <p className="b-news__text">{said}</p>
      {entry.roles && (
        <ul className="b-news__roles" data-inquiry>
          {entry.roles.map((id, i) => (
            <li key={`${id}-${i}`}>
              <Emblem id={id} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function Morning({ view, status }: { view: PublicView; status: Status }) {
  const roster = view.roster ?? [];
  const items = view.morning ?? [];
  return (
    <div className="b-screen b-tv b-morning" data-screen="morning" data-quiet={items.length ? undefined : ''}>
      <div className="b-dawn" aria-hidden="true">
        <span className="b-dawn__sun" />
        <span className="b-dawn__dome" />
      </div>
      <header className="topbar">
        <h1 className="title">{phaseTitle(view)}</h1>
        <ConnDot status={status} />
      </header>
      <ul className="b-newsroll" data-many={items.length > 3 ? '' : undefined}>
        {items.map((entry) => (
          <Item key={entry.item} entry={entry} roster={roster} />
        ))}
      </ul>
      <ol className="b-strip">
        {roster.map((p) => (
          <li key={p.id} data-seat={p.seat ?? ''} data-alive={p.alive ? 'yes' : 'no'}>
            <Avatar name={p.name} avatar={p.avatar} />
            <Name>{p.name}</Name>
            <span className="b-seat__n">{p.seat !== null && toFaDigits(p.seat)}</span>
            {p.publicRole && <span className="b-tag">{roleName(p.publicRole)}</span>}
            {!p.alive && <span className="b-tag b-tag--out">{t('player.roster.out')}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
