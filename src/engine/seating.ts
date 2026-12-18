// R33 seating: the seat order is a list of player ids, seat 1 first.
import type { PlayerId } from './ids.ts';

/** Moves a player to a seat (from 1); the players between shift by one. */
export function moveSeat(order: readonly PlayerId[], playerId: PlayerId, toSeat: number): PlayerId[] {
  const rest = order.filter((id) => id !== playerId);
  return [...rest.slice(0, toSeat - 1), playerId, ...rest.slice(toSeat - 1)];
}
