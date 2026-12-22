// The back of a card, drawn over a card's face for the first half of its turn (S18). It carries no text and nothing the
// face holds: the theme's card-back picture only. At rest it is invisible.
import { artUrl } from '../art.ts';

export function CardBack({ theme, className }: { theme: 'a' | 'b' | 'c'; className: string }) {
  const art = artUrl('cardbacks', theme);
  return (
    <span className={`card-back ${className}`} data-card-back aria-hidden="true">
      {art ? <img src={art} alt="" /> : null}
    </span>
  );
}
