// The card God published today: its emblem, name and line. Drawn whenever the view carries it.
import type { PublicView } from '../../../../views/types.ts';
import { cardName, cardPublic } from '../../../shared/content.ts';
import { t } from '../../../shared/i18n.ts';
import { CardArt } from '../../../shared/ui/CardArt.tsx';
import { CardBack } from '../../../shared/ui/CardBack.tsx';

/** The public line without its leading "<card name>:" (the name is already the panel's heading). */
function body(card: NonNullable<PublicView['card']>): string {
  const text = cardPublic(card);
  const prefix = `${cardName(card)}:`;
  return text.startsWith(prefix) ? text.slice(prefix.length).trim() : text;
}

export function PublishedCard({ card }: { card: NonNullable<PublicView['card']> }) {
  return (
    <section className="a-panel a-published" data-published-card={card}>
      <CardBack theme="a" className="a-back" />
      <h2 className="a-panel__title">{t('public.card.title')}</h2>
      <CardArt id={card} />
      <strong>{cardName(card)}</strong>
      <p data-published-text>{body(card)}</p>
    </section>
  );
}
