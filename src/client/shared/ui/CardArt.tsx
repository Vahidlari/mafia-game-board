// A last-move card's emblem, tinted by the theme through a mask, with the card name; without art, the name in a
// frame. S14 reuses it for the laptop.
import { artUrl } from '../art.ts';
import { cardName } from '../content.ts';
import type { CardId } from '../../../engine/index.ts';

export function CardArt({ id }: { id: CardId }) {
  const url = artUrl('cards', id);
  if (!url) {
    return (
      <span className="card-art card-art--frame" data-card-art={id}>
        <span className="card-art__name">{cardName(id)}</span>
      </span>
    );
  }
  const mask = `url("${url}")`;
  return (
    <span className="card-art card-art--art" data-card-art={id}>
      <span className="card-art__mask" style={{ maskImage: mask, WebkitMaskImage: mask }} aria-hidden="true" />
      <span className="card-art__name">{cardName(id)}</span>
    </span>
  );
}
