// Lint fixture, linted as if it were src/engine/fixture.ts: pure, imports only engine code.
import type { Seat } from './seat.ts';

export const nextSeat = (seat: Seat, count: number): Seat => ((seat + 1) % count) as Seat;
