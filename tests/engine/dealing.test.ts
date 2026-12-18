// R31 dealing: automatic deals and manual registration with mismatch notes for God.
import { expect, test } from 'vitest';
import {
  dealList,
  decide,
  fold,
  registrationIssues,
  roleOf,
  type Game,
  type RoleId,
} from '../../src/engine/index.ts';
import { cmd, dealtGame, env, more, pid, simpleMafia } from '../fixtures/engine.ts';

const sorted = (roles: (RoleId | null | undefined)[]) => [...roles].map(String).sort();

/** A manual game through the introduction night start. */
function manualNight(n: number, roleList: RoleId[]) {
  return more(dealtGame(n, { dealing: 'manual', roleList }), [cmd('startNight', {})]);
}

const register = (playerId: string, roleId: RoleId | null) => cmd('registerRole', { playerId, roleId });

test('[R31] automatic dealing gives every seated player exactly one role, together the deal list', () => {
  const g = dealtGame(12);
  const dealt = g.events.find((e) => e.type === 'RolesDealt');
  expect(dealt?.type).toBe('RolesDealt');
  if (dealt?.type !== 'RolesDealt') return;
  const { assignments } = dealt.payload;
  // Exactly the seated players, one role each.
  expect(Object.keys(assignments).sort()).toEqual([...g.state.seats].sort());
  for (const p of g.state.players) {
    expect(p.role).toBe(assignments[p.id]);
    expect(roleOf(g.state, p.id)).toBe(assignments[p.id]);
  }
  // Together they are the deal list: the role list plus Simple citizens.
  const list = dealList(g.state.settings, 12);
  expect(list).toHaveLength(12);
  expect(sorted(Object.values(assignments))).toEqual(sorted(list));
  expect(list.filter((r) => r === 'simpleCitizen')).toHaveLength(2);
  // The deck is shuffled with it: every enabled card once.
  const deck = g.events.find((e) => e.type === 'DeckShuffled');
  if (deck?.type !== 'DeckShuffled') throw new Error('no DeckShuffled');
  expect([...deck.payload.order].sort()).toEqual([...g.state.settings.cards].sort());
  expect(g.state.deck).toEqual(deck.payload.order);
});

test('[R31] manual: 3 of 4 mafia tapped gives "mafia: 3 of 4" and day 1 is refused', () => {
  const g = more(manualNight(12, simpleMafia(4)), [
    register(pid(0), 'simpleMafia'),
    register(pid(1), 'simpleMafia'),
    register(pid(2), 'simpleMafia'),
  ]);
  expect(registrationIssues(g.state)).toEqual([{ key: 'mafiaCount', params: { have: 3, want: 4 } }]);
  expect(decide(g.state, cmd('startDay', { startSeat: 1 }), env())).toEqual({
    ok: false,
    refused: { key: 'registrationMismatch' },
  });
  // The fourth tap clears it and day 1 can start.
  const h = more(g, [register(pid(3), 'simpleMafia'), cmd('startDay', { startSeat: 1 })]);
  expect(registrationIssues(h.state)).toEqual([]);
  expect(h.state.phase).toBe('day');
});

test('[R31] manual: Doctor tapped on P then Q is reported as tapped twice', () => {
  const g = more(manualNight(12, ['godfather', 'simpleMafia', 'simpleMafia', 'simpleMafia', 'doctor']), [
    register(pid(0), 'godfather'),
    register(pid(1), 'simpleMafia'),
    register(pid(2), 'simpleMafia'),
    register(pid(3), 'simpleMafia'),
    register(pid(4), 'doctor'),
    register(pid(5), 'doctor'),
  ]);
  expect(registrationIssues(g.state)).toEqual([{ key: 'roleTapped', params: { role: 'doctor', count: 2 } }]);
  expect(decide(g.state, cmd('startDay', { startSeat: 1 }), env())).toEqual({
    ok: false,
    refused: { key: 'registrationMismatch' },
  });
  // Clearing Q fixes it.
  expect(registrationIssues(more(g, [register(pid(5), null)]).state)).toEqual([]);
});

test('[R31] manual: the registered role is the player\'s role', () => {
  const g = more(manualNight(12, ['godfather', 'simpleMafia', 'simpleMafia', 'simpleMafia', 'detective']), [
    register(pid(6), 'detective'),
  ]);
  expect(roleOf(g.state, pid(6))).toBe('detective');
  expect(g.state.players.find((p) => p.id === pid(6))?.role).toBe('detective');
  // Manual dealing writes no RolesDealt: roles come only from God's registration.
  expect(g.events.some((e) => e.type === 'RolesDealt')).toBe(false);
  expect(registrationIssues(g.state)).toEqual([
    { key: 'mafiaCount', params: { have: 0, want: 4 } },
    { key: 'roleMissing', params: { role: 'godfather' } },
  ]);
});

test('[R31] manual: a correction after day 1 is a RoleRegistered event in the log', () => {
  const g = more(manualNight(12, ['godfather', 'simpleMafia', 'simpleMafia', 'simpleMafia', 'doctor']), [
    register(pid(0), 'godfather'),
    register(pid(1), 'simpleMafia'),
    register(pid(2), 'simpleMafia'),
    register(pid(3), 'simpleMafia'),
    register(pid(4), 'doctor'),
    cmd('startDay', { startSeat: 1 }),
  ]);
  expect(g.state.phase).toBe('day');
  // God fixes a wrong entry: the doctor is really p6.
  const c = more(g, [register(pid(4), null), register(pid(5), 'doctor')]);
  const last = c.events.slice(-2);
  expect(last.map((e) => e.type)).toEqual(['RoleRegistered', 'RoleRegistered']);
  expect(last[1]).toMatchObject({ payload: { playerId: pid(5), roleId: 'doctor' }, actor: 'god:test' });
  expect(roleOf(c.state, pid(5))).toBe('doctor');
  expect(roleOf(c.state, pid(4))).toBe('simpleCitizen');
  // The log replays to the same state.
  expect(fold(c.events)).toEqual(c.state);
});

test('[R31] untapped players are Simple citizens, tapped mafia without a special role are Simple mafia', () => {
  const g = more(manualNight(12, ['godfather', 'simpleMafia', 'simpleMafia', 'simpleMafia']), [
    register(pid(0), 'simpleMafia'),
    register(pid(1), 'simpleMafia'),
    register(pid(2), 'simpleMafia'),
    register(pid(3), 'simpleMafia'),
    // At the Godfather's call God taps p1 again: the special role replaces Simple mafia.
    register(pid(0), 'godfather'),
  ]);
  expect(roleOf(g.state, pid(0))).toBe('godfather');
  expect(roleOf(g.state, pid(1))).toBe('simpleMafia');
  expect(roleOf(g.state, pid(11))).toBe('simpleCitizen');
  // Four mafia tapped, the Godfather among them, nobody else: the registration matches the deal list.
  expect(registrationIssues(g.state)).toEqual([]);
});

test('[R31] registration refusals: automatic games, roles not dealt, unknown players', () => {
  const auto = dealtGame(12).state;
  expect(decide(auto, register(pid(0), 'doctor'), env())).toEqual({ ok: false, refused: { key: 'notManual' } });
  const man: Game = manualNight(12, simpleMafia(4)).state;
  expect(decide(man, register(pid(0), 'doctor'), env())).toEqual({
    ok: false,
    refused: { key: 'roleNotInGame', params: { role: 'doctor' } },
  });
  expect(decide(man, register('nobody', 'simpleMafia'), env())).toEqual({ ok: false, refused: { key: 'unknownPlayer' } });
  // Manual dealing shuffles the deck only.
  const types = dealtGame(12, { dealing: 'manual' }).events.map((e) => e.type);
  expect(types.slice(-1)).toEqual(['DeckShuffled']);
});

test('[A1] the same seed deals the same roles and deck; another seed deals differently', () => {
  const a = dealtGame(12, {}, 7);
  const b = dealtGame(12, {}, 7);
  const c = dealtGame(12, {}, 8);
  const pick = (g: typeof a) => g.events.filter((e) => e.type === 'RolesDealt' || e.type === 'DeckShuffled').map((e) => e.payload);
  expect(pick(a)).toEqual(pick(b));
  expect(pick(a)).not.toEqual(pick(c));
  const roles = (g: typeof a) => g.state.players.map((p) => p.role);
  expect(roles(a)).not.toEqual(roles(c));
});
