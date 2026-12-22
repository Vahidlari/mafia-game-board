// The last-move card on the drawer's phone only (S14 decision 3): it flips by itself once and stays face up.
import type { PlayerView } from '../../../../views/types.ts';
import { cardName, cardTodo } from '../../../shared/content.ts';
import { t } from '../../../shared/i18n.ts';
import { CardArt } from '../../../shared/ui/CardArt.tsx';
import { CardBack } from '../../../shared/ui/CardBack.tsx';

export function LastMove({ card }: { card: NonNullable<PlayerView['card']> }) {
  return (
    <section className="b-lastmove" data-last-move data-published={card.published ? '' : undefined}>
      <h2 className="b-heading">{t('player.lastMove.title')}</h2>
      <div className="b-lastmove__card">
        <CardBack theme="b" className="b-back" />
        <CardArt id={card.card} />
        <strong className="b-lastmove__name">{cardName(card.card)}</strong>
        <p className="b-lastmove__todo">{cardTodo(card.card)}</p>
      </div>
      <p className="b-hint">{card.published ? t('player.lastMove.published') : t('player.lastMove.secret')}</p>
    </section>
  );
}
