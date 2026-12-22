// The morning on the laptop: a stamped report, each item as God publishes it, over the table.
// Names and public role names only; the inquiry lists roles and no names.
import type { MorningView, PublicView, RosterEntry } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { roleName } from '../../../shared/content.ts';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import { phaseTitle } from '../../../shared/phaseTitle.ts';
import type { Status } from '../../../shared/net/index.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';
import { Emblem } from '../../../shared/ui/Emblem.tsx';
import { Polaroid } from '../Polaroid.tsx';
import { Stamp } from '../Marks.tsx';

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
    <li className="c-news" data-item={entry.item}>
      {people.length > 0 && (
        <ul className="c-news__people">
          {people.map((p) => (
            <li key={p.id}>
              <Avatar name={p.name} avatar={p.avatar} />
              <Name>{p.name}</Name>
            </li>
          ))}
        </ul>
      )}
      <p className="c-news__text">{said}</p>
      {entry.item === 'dead' && people.length > 0 && <Stamp text={t('player.roster.out')} className="c-stamp--report" thump />}
      {entry.roles && (
        <ul className="c-news__roles" data-inquiry>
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
    <div className="c-screen c-tv c-morning" data-screen="morning" data-layout="c" data-quiet={items.length ? undefined : ''}>
      <header className="topbar">
        <h1 className="title" data-phase-title>
          {phaseTitle(view)}
        </h1>
        <ConnDot status={status} />
      </header>
      <ul className="c-newsroll" data-many={items.length > 3 ? '' : undefined}>
        {items.map((entry) => (
          <Item key={entry.item} entry={entry} roster={roster} />
        ))}
      </ul>
      <ol className="c-strip">
        {roster.map((p) => (
          <li key={p.id} data-seat={p.seat ?? ''} data-alive={p.alive ? 'yes' : 'no'}>
            <Polaroid p={p} audience="public">{p.publicRole && <span className="c-tag">{roleName(p.publicRole)}</span>}</Polaroid>
          </li>
        ))}
      </ol>
    </div>
  );
}
