// The death lottery: one face-down card per tied player, flipped as each number is called; never the red index.
// With paper cards the picks are listed by name.
import type { PublicView, RosterEntry } from '../../../../views/types.ts';
import { t } from '../../../shared/i18n.ts';
import { toFaDigits } from '../../../shared/format.ts';
import { Name } from '../../../shared/Name.tsx';
import { CardBack } from '../../../shared/ui/CardBack.tsx';

export function Lottery({ view, roster }: { view: PublicView; roster: RosterEntry[] }) {
  const lottery = view.lottery;
  if (!lottery) return null;
  const nameOf = (id: string) => roster.find((p) => p.id === id)?.name ?? '';
  const numbered = lottery.picks.filter((p) => p.card !== null);
  const paper = lottery.picks.filter((p) => p.card === null);
  const red = lottery.picks.find((p) => p.red);
  return (
    <section className="b-panel b-lottery" data-lottery>
      <h2 className="b-panel__title">{t('public.lottery.title')}</h2>
      <p className="b-hint">{t('public.lottery.hint')}</p>
      <ul className="b-lottery__cards">
        {lottery.tied.map((_, i) => {
          const pick = numbered.find((p) => p.card === i + 1);
          return (
            <li key={i} className="b-lottery__card" data-card={i + 1} data-red={pick?.red ? '' : undefined} data-safe={pick && !pick.red ? '' : undefined}>
              <span className="b-lottery__face">
                {pick && <CardBack theme="b" className="b-back" />}
                <b>{toFaDigits(i + 1)}</b>
                {pick && <small>{t(pick.red ? 'public.lottery.red' : 'public.lottery.safe')}</small>}
              </span>
              {pick && (
                <span className="b-lottery__who">
                  <Name>{nameOf(pick.playerId)}</Name>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {paper.length > 0 && (
        <ul className="b-lottery__paper">
          {paper.map((p) => (
            <li key={p.playerId} data-paper-pick={p.playerId} data-red={p.red ? '' : undefined}>
              <Name>{nameOf(p.playerId)}</Name> · {t('public.lottery.paper')}
            </li>
          ))}
        </ul>
      )}
      {red && (
        <p className="b-lottery__out">
          <Name>{nameOf(red.playerId)}</Name> {t('public.lottery.out')}
        </p>
      )}
    </section>
  );
}
