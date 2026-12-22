// R16 the last-move deck: the next card of the order shuffled at dealing, the day's draw, what the drawer may
// choose, and whether the night must still wait for the card (S7 decisions 2 and 4). Nothing is shuffled here.
import { CARD_IDS, type CardId, type PlayerId, type RoleId } from '../ids.ts';
import { livingBySeat, sideIn } from '../night/abilities.ts';
import { byFixedOrder, ROLES } from '../roles.ts';
import { dealList } from '../setup.ts';
import type { Game, LastMove, Reason } from '../types.ts';
import { CARD_DATA, type CardData } from './data.ts';

export type CardOffer = {
  card: CardId;
  drawer: PlayerId;
  choice: CardData['choice'];
  /** Living players in seat order (target and guess cards). */
  targets: PlayerId[];
  /** Roles that may be named (guess cards): the roles in the game in fixed role order; citizen side for a mafia drawer. */
  roles: RoleId[];
};

/** The first card of the shuffled deck not drawn yet, or null when the deck is empty or off. */
export function nextCard(state: Game): CardId | null {
  return state.deck.find((c) => !state.drawn.includes(c)) ?? null;
}

/** The cards switched on and not drawn yet, in fixed order: what God may record with manual dealing (S25). */
export function cardsLeft(state: Game): CardId[] {
  return CARD_IDS.filter((c) => state.deck.includes(c) && !state.drawn.includes(c));
}

/** The draw of a given day. */
export const drawOn = (state: Game, day: number): LastMove | undefined => state.lastMoves.find((m) => m.day === day);

/** The current day's draw. */
export const todaysDraw = (state: Game): LastMove | undefined => (state.day ? drawOn(state, state.day.n) : undefined);

/** Every role dealt in the game, once each, in fixed role order. */
function rolesInGame(state: Game): RoleId[] {
  return [...new Set(dealList(state.settings, state.players.length))].sort(byFixedOrder);
}

/** What God enters for the day's card, or null before the draw. */
export function cardOffer(state: Game): CardOffer | null {
  const draw = todaysDraw(state);
  if (!draw) return null;
  const { choice } = CARD_DATA[draw.card];
  const targets = choice === 'none' ? [] : livingBySeat(state).map((p) => p.id);
  let roles: RoleId[] = [];
  if (choice === 'guess') {
    const mafiaDrawer = sideIn(state, draw.playerId) === 'mafia';
    roles = rolesInGame(state).filter((r) => !mafiaDrawer || ROLES[r].side === 'citizen');
  }
  return { card: draw.card, drawer: draw.playerId, choice, targets, roles };
}

/**
 * Why the night must wait for the day's card (decision 4), or null: a drawer with cards left but no draw yet; a
 * target or guess card without its choice; a guess card not published.
 */
export function cardPending(state: Game): Reason | null {
  const day = state.day;
  if (state.phase !== 'day' || !day?.eliminated) return null;
  const draw = todaysDraw(state);
  if (!draw) return nextCard(state) ? { key: 'cardPending' } : null;
  const { choice } = CARD_DATA[draw.card];
  if (choice !== 'none' && !draw.choice) return { key: 'cardPending' };
  if (choice === 'guess' && !draw.published) return { key: 'cardPending' };
  return null;
}
