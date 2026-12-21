// The last-move card on the drawer's phone only: it turns over once and stays face up.
import type { PlayerView } from '../../../../views/types.ts';
import { cardName, cardTodo } from '../../../shared/content.ts';
import { t } from '../../../shared/i18n.ts';
import { CardArt } from '../../../shared/ui/CardArt.tsx';

export function LastMove({ card }: { card: NonNullable<PlayerView['card']> }) {
  return (
    <section className="c-lastmove" data-last-move data-published={card.published ? '' : undefined}>
      <h2 className="c-heading">{t('player.lastMove.title')}</h2>
      <div className="c-lastmove__card">
        <CardArt id={card.card} />
        <strong className="c-lastmove__name">{cardName(card.card)}</strong>
        <p className="c-lastmove__todo">{cardTodo(card.card)}</p>
      </div>
      <p className="c-hint">{card.published ? t('player.lastMove.published') : t('player.lastMove.secret')}</p>
    </section>
  );
}
