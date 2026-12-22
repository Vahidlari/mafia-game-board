// What the vote or the Mayor decided: name chips and a short line (S14 decision 8).
import type { PublicView, RosterEntry } from '../../../../views/types.ts';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import { Avatar } from '../../../shared/ui/Avatar.tsx';

export function Outcome({ view, roster }: { view: PublicView; roster: RosterEntry[] }) {
  const o = view.outcome;
  if (!o) return null;
  const ids = 'players' in o ? o.players : 'playerId' in o ? [o.playerId] : [];
  const people = ids.map((id) => roster.find((p) => p.id === id)).filter((p): p is RosterEntry => !!p);
  const text =
    o.kind === 'defense'
      ? t(people.length === 1 ? 'public.outcome.defenseOne' : 'public.outcome.defenseMany')
      : t(`public.outcome.${o.kind}`);
  return (
    <section key={`${o.kind}-${ids.join(',')}`} className="b-panel b-outcome" data-outcome data-kind={o.kind}>
      {people.length > 0 && (
        <ul className="b-chips">
          {people.map((p) => (
            <li key={p.id}>
              <Avatar name={p.name} avatar={p.avatar} />
              <Name>{p.name}</Name>
            </li>
          ))}
        </ul>
      )}
      <p className="b-outcome__text">{text}</p>
    </section>
  );
}
