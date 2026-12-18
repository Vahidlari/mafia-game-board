// R33 seating by clockwise taps and moving a seat; UX3 partial seat orders.
import { expect, test } from 'vitest';
import { decide, moveSeat } from '../../src/engine/index.ts';
import { cmd, env, lobby, more, pid } from '../fixtures/engine.ts';

// Players A to F are p1 to p6.
const [A, B, C, D, E, F] = [0, 1, 2, 3, 4, 5].map(pid);

const seatOf = (state: ReturnType<typeof lobby>['state'], id: string) => state.players.find((p) => p.id === id)?.seat;

test('[R33] tapping C, A, F, B, E, D makes C seat 1 and D seat 6', () => {
  const l = lobby(6);
  // One command per tap, as the console may send them: each a longer seat order.
  const taps = [C, A, F, B, E, D];
  const g = more(
    l,
    taps.map((_, i) => cmd('setSeats', { order: taps.slice(0, i + 1) })),
  );
  expect(g.state.seats).toEqual([C, A, F, B, E, D]);
  expect(seatOf(g.state, C)).toBe(1);
  expect(seatOf(g.state, D)).toBe(6);
  expect(seatOf(g.state, B)).toBe(4);
});

test('[R33] moving B from seat 4 to seat 2 shifts the seats in between', () => {
  const g = more(lobby(6), [cmd('setSeats', { order: [C, A, F, B, E, D] })]);
  expect(seatOf(g.state, B)).toBe(4);
  const m = more(g, [cmd('moveSeat', { playerId: B, toSeat: 2 })]);
  expect(m.state.seats).toEqual([C, B, A, F, E, D]);
  expect([C, B, A, F, E, D].map((id) => seatOf(m.state, id))).toEqual([1, 2, 3, 4, 5, 6]);
  // The move is recorded as a new seat order.
  expect(m.events.at(-1)).toMatchObject({ type: 'SeatsSet', payload: { order: [C, B, A, F, E, D] } });
  // The pure helper agrees, and moving the other way shifts back.
  expect(moveSeat([C, A, F, B, E, D], B, 2)).toEqual([C, B, A, F, E, D]);
  expect(moveSeat([C, B, A, F, E, D], B, 4)).toEqual([C, A, F, B, E, D]);
});

test('[UX3] a partial seat order is kept and dealing waits for every player', () => {
  const l = lobby(6);
  const g = more(l, [
    cmd('changeSettings', { patch: { roleList: ['simpleMafia', 'simpleMafia'] } }),
    cmd('setSeats', { order: [C, A, F] }),
    cmd('confirmSetup', {}),
  ]);
  expect(g.state.seats).toEqual([C, A, F]);
  expect(seatOf(g.state, B)).toBeNull();
  expect(decide(g.state, cmd('deal', {}), env())).toEqual({
    ok: false,
    refused: { key: 'seatsIncomplete', params: { seated: 3, total: 6 } },
  });
  // Undo of the last tap is a shorter order.
  const u = more(g, [cmd('setSeats', { order: [C, A] })]);
  expect(u.state.seats).toEqual([C, A]);
  // Unknown or repeated players are refused.
  expect(decide(g.state, cmd('setSeats', { order: [C, C] }), env())).toEqual({ ok: false, refused: { key: 'badCommand' } });
  expect(decide(g.state, cmd('setSeats', { order: ['nobody'] }), env())).toEqual({
    ok: false,
    refused: { key: 'unknownPlayer' },
  });
  // Seating everyone allows dealing; after dealing a seat order must hold every player.
  const d = more(u, [cmd('setSeats', { order: [C, A, F, B, E, D] }), cmd('deal', {})]);
  expect(d.state.phase).toBe('dealt');
  expect(decide(d.state, cmd('setSeats', { order: [C, A, F] }), env())).toEqual({
    ok: false,
    refused: { key: 'seatsIncomplete', params: { seated: 3, total: 6 } },
  });
  expect(more(d, [cmd('moveSeat', { playerId: D, toSeat: 1 })]).state.seats).toEqual([D, C, A, F, B, E]);
});
