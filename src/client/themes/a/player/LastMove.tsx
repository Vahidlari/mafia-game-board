// The last-move card on the drawer's phone only: it turns over once and stays face up.
import type { PlayerView } from '../../../../views/types.ts';
import { cardName, cardTodo } from '../../../shared/content.ts';
import { t } from '../../../shared/i18n.ts';
import { CardArt } from '../../../shared/ui/CardArt.tsx';
import { CardBack } from '../../../shared/ui/CardBack.tsx';

export function LastMove({ card }: { card: NonNullable<PlayerView['card']> }) {
  return (
    <section className="a-lastmove" data-last-move data-published={card.published ? '' : undefined}>
      <h2 className="a-heading">{t('player.lastMove.title')}</h2>
      <div className="a-lastmove__card">
        <CardBack theme="a" className="a-back" />
        <CardArt id={card.card} />
        <strong className="a-lastmove__name">{cardName(card.card)}</strong>
        <p className="a-lastmove__todo">{cardTodo(card.card)}</p>
      </div>
      <p className="a-hint">{card.published ? t('player.lastMove.published') : t('player.lastMove.secret')}</p>
    </section>
  );
}
