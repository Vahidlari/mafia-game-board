// Names and narrator lines from the content files. Public rule text only: no game state.
import type { CardId, RoleId } from '../../engine/index.ts';
import cards from '../../../content/cards.json' with { type: 'json' };
import glossaryData from '../../../content/glossary.json' with { type: 'json' };
import narrationData from '../../../content/narration.json' with { type: 'json' };
import roles from '../../../content/roles.json' with { type: 'json' };

export const roleName = (id: RoleId): string => roles[id].name_fa;
export const roleCard = (id: RoleId): string => roles[id].card_fa;
export const roleReference = (id: RoleId): string[] => roles[id].reference_fa;
export const roleExample = (id: RoleId): string => roles[id].example_fa;

/** The game words and their meanings, in file order. */
export const glossary = (): { id: string; term: string; definition: string }[] =>
  Object.entries(glossaryData).map(([id, w]) => ({ id, term: w.term_fa, definition: w.definition_fa }));

export const cardName = (id: CardId): string => cards[id].name_fa;
/** What the card does, and what its drawer has to do (public rule text). */
export const cardEffect = (id: CardId): string => cards[id].effect_fa;
export const cardTodo = (id: CardId): string => cards[id].todo_fa;
/** The line the laptop shows when God publishes the card. */
export const cardPublic = (id: CardId): string => cards[id].publish_fa;

/** One of the event's variants; `variant` wraps around. Empty when the event has no lines. */
export function narration(key: string, variant: number): string {
  const lines = (narrationData as Record<string, { lines_fa: string[] }>)[key]?.lines_fa ?? [];
  return lines.length ? lines[variant % lines.length] : '';
}
