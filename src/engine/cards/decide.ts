// The last-move card commands (S7): God draws the day's card for its drawer, enters the drawer's choice and
// publishes the card. Returns event drafts or a refusal; decide.ts adds the envelopes. With automatic dealing the
// card comes from the deck shuffled at dealing, so an undo and a redraw give the same card (decision 2); with manual
// dealing the player drew a paper card and God names it (S25).
import type { Command } from '../commands.ts';
import type { EventPayloads, EventType } from '../events.ts';
import { isCardId, isRoleId } from '../ids.ts';
import type { Draft } from '../night/decide.ts';
import { roleOf } from '../registration.ts';
import type { CardChoice, Game, Reason } from '../types.ts';
import { CARD_DATA } from './data.ts';
import { cardOffer, cardsLeft, nextCard, todaysDraw } from './deck.ts';

const draft = <T extends EventType>(type: T, payload: EventPayloads[T]) => ({ type, payload }) as Draft;
const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isId = (x: unknown): x is string => typeof x === 'string' && x.length > 0;

function drawCard(state: Game, payload: Record<string, unknown>): Draft[] | Reason {
  const day = state.day;
  const { playerId } = payload;
  if (state.phase !== 'day' || !day) return { key: 'wrongPhase' };
  if (!isId(playerId)) return { key: 'badCommand' };
  if (!state.players.some((p) => p.id === playerId)) return { key: 'unknownPlayer' };
  // Only the day's eliminated player draws: by vote, lottery or the Mayor (R16), once per day.
  const drawer = day.eliminated?.playerId;
  if (!drawer) return { key: 'noDrawer' };
  if (playerId !== drawer) return { key: 'notATarget' };
  if (todaysDraw(state)) return { key: 'cardDrawn' };
  const next = nextCard(state);
  if (!next) return { key: 'deckEmpty' };
  if (state.settings.dealing === 'manual') {
    const { card } = payload;
    if (!isCardId(card)) return { key: 'badCommand' };
    if (!cardsLeft(state).includes(card)) return { key: 'cardNotOffered' };
    return [draft('CardDrawn', { playerId, card })];
  }
  if ('card' in payload) return { key: 'badCommand' };
  return [draft('CardDrawn', { playerId, card: next })];
}

function setCardChoice(state: Game, choice: unknown): Draft[] | Reason {
  if (state.phase !== 'day' || !state.day) return { key: 'wrongPhase' };
  const draw = todaysDraw(state);
  const offer = cardOffer(state);
  if (!draw || !offer) return { key: 'noCard' };
  if (draw.published) return { key: 'cardPublished' };
  const kind = CARD_DATA[draw.card].choice;
  if (kind === 'none') return { key: 'noChoiceNeeded' };
  if (!isObject(choice) || !isId(choice.target)) return { key: 'badCommand' };
  const keys = Object.keys(choice).sort().join();
  let clean: CardChoice;
  if (kind === 'guess') {
    if (keys !== 'role,target' || !isRoleId(choice.role)) return { key: 'badCommand' };
    clean = { target: choice.target, role: choice.role };
  } else {
    if (keys !== 'target') return { key: 'badCommand' };
    clean = { target: choice.target };
  }
  if (!offer.targets.includes(clean.target)) return { key: 'notATarget' };
  if (clean.role && !offer.roles.includes(clean.role)) return { key: 'roleNotOffered' };
  return [draft('CardChoiceSet', { choice: clean })];
}

function publishCard(state: Game): Draft[] | Reason {
  if (state.phase !== 'day' || !state.day) return { key: 'wrongPhase' };
  const draw = todaysDraw(state);
  if (!draw) return { key: 'noCard' };
  if (draw.published) return { key: 'cardPublished' };
  const kind = CARD_DATA[draw.card].choice;
  if (kind !== 'none' && !draw.choice) return { key: 'choiceFirst' };
  // Beautiful Mind takes effect on publishing (decision 3), checked against the role as dealt (R20, R28).
  const guess = draw.choice;
  if (kind === 'guess' && guess?.role && roleOf(state, guess.target) === guess.role) {
    return [draft('CardPublished', { returns: draw.playerId, reveals: { playerId: guess.target, role: guess.role } })];
  }
  return [draft('CardPublished', {})];
}

/** The card commands; null for any other command. */
export function planCards(state: Game, command: Command): Draft[] | Reason | null {
  const payload = command.payload as Record<string, unknown>;
  switch (command.type) {
    case 'drawCard':
      return drawCard(state, payload);
    case 'setCardChoice':
      return setCardChoice(state, payload.choice);
    case 'publishCard':
      return publishCard(state);
    default:
      return null;
  }
}
