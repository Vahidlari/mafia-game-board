// The morning on the laptop: smoke at dawn until God publishes, then each item as he does, over the table.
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
import { Portrait } from '../Portrait.tsx';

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
    <li className="a-news" data-item={entry.item}>
      {people.length > 0 && (
        <ul className="a-news__people">
          {people.map((p) => (
            <li key={p.id}>
              <Avatar name={p.name} avatar={p.avatar} />
              <Name>{p.name}</Name>
            </li>
          ))}
        </ul>
      )}
      <p className="a-news__text">{said}</p>
      {entry.roles && (
        <ul className="a-news__roles" data-inquiry>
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
    <div className="a-screen a-tv a-morning" data-screen="morning" data-layout="a" data-quiet={items.length ? undefined : ''}>
      <div className="a-smoke" aria-hidden="true">
        <span className="a-smoke__a" />
        <span className="a-smoke__b" />
        <span className="a-smoke__c" />
      </div>
      <header className="topbar">
        <h1 className="title" data-phase-title>
          {phaseTitle(view)}
        </h1>
        <ConnDot status={status} />
      </header>
      <ul className="a-newsroll" data-many={items.length > 3 ? '' : undefined}>
        {items.map((entry) => (
          <Item key={entry.item} entry={entry} roster={roster} />
        ))}
      </ul>
      <ol className="a-strip">
        {roster.map((p) => (
          <li key={p.id} data-seat={p.seat ?? ''} data-alive={p.alive ? 'yes' : 'no'}>
            <Portrait p={p} />
            <Name>{p.name}</Name>
            <span className="a-seat__n">{p.seat !== null && toFaDigits(p.seat)}</span>
            {p.publicRole && <span className="a-tag">{roleName(p.publicRole)}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
