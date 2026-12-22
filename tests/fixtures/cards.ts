// Last-move card fixture helpers (S7): eliminations by vote, the day's draw, its choice and publishing, all with
// real commands. Decks are limited with `cast(roles, { cards })` so the drawn card is known.
import {
  cardOffer,
  mayorCall,
  morningItems,
  nextCard,
  roleOf,
  thresholds,
  todaysDraw,
  type CardChoice,
  type CardId,
  type Game,
} from '../../src/engine/index.ts';
import { cmd, more } from './engine.ts';
import { toDefense, vote } from './day.ts';
import { fullNight, toNextNight, type G, type NightInputs } from './night.ts';

/** The day's drawer: the player eliminated today by vote, lottery or the Mayor. */
export const drawer = (g: G): string => {
  const id = g.state.day?.eliminated?.playerId;
  if (!id) throw new Error('no drawer today');
  return id;
};

/**
 * Eliminates a player by the elimination vote: sends him to defense (with any Red Carpet player), lets the Mayor
 * pass when his call is due, and gives him the votes to leave.
 */
export function outByVote(g: G, id: string): G {
  let d = toDefense(g, [id]);
  if (mayorCall(d.state).due) d = more(d, [cmd('callMayor', { choice: 'pass' })]);
  return vote(d, { [id]: Math.max(1, thresholds(d.state).elimination) });
}

/**
 * The drawer draws. Manual dealing (S25): God records `card`, by default the next card of the shuffled deck; with an
 * empty deck no card is named. Automatic dealing: the app draws, and no card is named.
 */
export function draw(g: G, card?: CardId): G {
  const playerId = drawer(g);
  if (g.state.settings.dealing !== 'manual') {
    if (card) throw new Error('the app draws the card with automatic dealing');
    return more(g, [cmd('drawCard', { playerId })]);
  }
  const named = card ?? nextCard(g.state);
  return more(g, [cmd('drawCard', named ? { playerId, card: named } : { playerId })]);
}

/** God enters the drawer's choice. */
export const choose = (g: G, choice: CardChoice): G => more(g, [cmd('setCardChoice', { choice })]);

/** God publishes the day's card. */
export const publish = (g: G): G => more(g, [cmd('publishCard', {})]);

/** The card drawn today, if any. */
export const drawnToday = (state: Game): CardId | undefined => todaysDraw(state)?.card;

/**
 * Finishes the day's card so the night can be called: draws when there is a drawer and a card, enters a default
 * choice (the first living player offered; for Beautiful Mind a wrong guess, so nobody returns) and publishes.
 */
export function finishCard(g: G): G {
  let s = g;
  if (!s.state.day?.eliminated) return s;
  if (!todaysDraw(s.state)) {
    if (s.state.deck.every((c) => s.state.drawn.includes(c))) return s;
    s = draw(s);
  }
  const offer = cardOffer(s.state);
  if (!offer) return s;
  const draft = todaysDraw(s.state);
  if (offer.choice === 'target' && !draft?.choice) s = choose(s, { target: offer.targets[0] });
  if (offer.choice === 'guess' && !draft?.choice) {
    const target = offer.targets[0];
    const role = offer.roles.find((r) => r !== roleOf(s.state, target));
    if (!role) throw new Error('no wrong guess offered');
    s = choose(s, { target, role });
  }
  if (!todaysDraw(s.state)?.published) s = publish(s);
  return s;
}

/**
 * Ends the day and plays the next night up to the next day: an Insomnia night has no steps, any other night runs
 * with these inputs (the `card` slot for a Final Shot or Dizziness step).
 */
export function passNight(g: G, inputs: NightInputs = {}): G {
  if (drawnToday(g.state) === 'insomnia') {
    const n = more(g, [cmd('callNight', {})]);
    if (morningItems(n.state).length) throw new Error('an Insomnia morning has items');
    return toNextNight(n);
  }
  return fullNight(g, inputs);
}
