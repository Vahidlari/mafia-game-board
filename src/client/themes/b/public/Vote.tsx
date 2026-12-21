// The vote on the laptop: the banner, and the posted tally. A closed vote never has counts (R24).
import type { PublicView, RosterEntry } from '../../../../views/types.ts';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import { Avatar } from '../../../shared/ui/Avatar.tsx';

export function VoteBanner({ view }: { view: PublicView }) {
  const vote = view.day?.vote;
  if (!vote) return null;
  return (
    <p className="b-vote" data-vote-banner data-visibility={vote.visibility}>
      {t(vote.visibility === 'open' ? 'public.vote.open' : 'public.vote.closed')}
    </p>
  );
}

export function Tally({ view, roster }: { view: PublicView; roster: RosterEntry[] }) {
  if (!view.tally || view.day?.vote?.visibility === 'closed') return null;
  const rows = Object.entries(view.tally)
    .map(([id, n]) => ({ p: roster.find((x) => x.id === id), n }))
    .filter((r): r is { p: RosterEntry; n: number } => !!r.p && r.n > 0)
    .sort((a, b) => b.n - a.n);
  if (!rows.length) return null;
  return (
    <section className="b-panel b-tally" data-tally>
      <h2 className="b-panel__title">{t('public.tally.title')}</h2>
      <ul>
        {rows.map(({ p, n }) => (
          <li key={p.id} data-tally-of={p.id}>
            <Avatar name={p.name} avatar={p.avatar} />
            <Name>{p.name}</Name>
            <strong>{t('public.tally.votes', { n })}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
