// R32: setup validation (refusals and warnings), and re-confirming after a change.
import { expect, test } from 'vitest';
import { decide, DEFAULT_NIGHT_ORDER, validateSetup, type NightSlot, type Settings } from '../../src/engine/index.ts';
import { cmd, env, lobby, more, seatedGame, simpleMafia } from '../fixtures/engine.ts';

/** Finishing setup with n players and a settings patch: the confirmSetup decision. */
function finish(n: number, patch: Partial<Settings>) {
  const l = lobby(n);
  const s = Object.keys(patch).length ? more(l, [cmd('changeSettings', { patch })]).state : l.state;
  return { state: s, result: decide(s, cmd('confirmSetup', {}), env()) };
}

const warningsOf = (r: ReturnType<typeof finish>['result']) => {
  if (!r.ok) throw new Error(`refused: ${JSON.stringify(r.refused)}`);
  const ev = r.events.find((e) => e.type === 'SetupConfirmed');
  if (!ev || ev.type !== 'SetupConfirmed') throw new Error('no SetupConfirmed');
  return ev.payload.warnings;
};

test('[R32] 8 players with 4 mafia is refused (mafia equal to citizens)', () => {
  const { result } = finish(8, { roleList: simpleMafia(4) });
  expect(result).toEqual({ ok: false, refused: { key: 'mafiaNotFewer', params: { mafia: 4, citizens: 4 } } });
});

test('[R32] 12 players with 4 mafia and only Simple roles is accepted', () => {
  const { result } = finish(12, { roleList: simpleMafia(4) });
  expect(result.ok).toBe(true);
  expect(warningsOf(result)).toEqual([]);
  if (!result.ok) return;
  const ev = result.events[0];
  expect(ev.type).toBe('SetupConfirmed');
  if (ev.type === 'SetupConfirmed') expect(ev.payload.settings.playerCount).toBe(12);
});

test('[R32] 12 players with 2 mafia is accepted with the warning "usually 4 mafia for 12 players"', () => {
  const { result } = finish(12, { roleList: simpleMafia(2) });
  expect(warningsOf(result)).toEqual([{ key: 'mafiaSuggestion', params: { suggested: 4, players: 12 } }]);
});

test('[R32] Bodyguard without Godfather is accepted with a warning', () => {
  const { result } = finish(12, { roleList: ['bodyguard', 'simpleMafia', 'simpleMafia', 'simpleMafia'] });
  expect(warningsOf(result)).toEqual([{ key: 'bodyguardWithoutGodfather' }]);
});

test('[R32] 21 players is refused', () => {
  const { result } = finish(21, {});
  expect(result).toEqual({ ok: false, refused: { key: 'tooManyPlayers', params: { max: 20, players: 21 } } });
});

test('[R32] refused: no mafia', () => {
  const { result } = finish(12, { roleList: ['doctor', 'detective'] });
  expect(result).toEqual({ ok: false, refused: { key: 'noMafia' } });
});

test('[R32] refused: 5 players', () => {
  const { result } = finish(5, { roleList: simpleMafia(1) });
  expect(result).toEqual({ ok: false, refused: { key: 'tooFewPlayers', params: { min: 6, players: 5 } } });
});

test('[R32] refused: a special role chosen twice', () => {
  const { result } = finish(12, { roleList: ['godfather', 'simpleMafia', 'simpleMafia', 'doctor', 'doctor'] });
  expect(result).toEqual({ ok: false, refused: { key: 'roleTwice', params: { role: 'doctor' } } });
});

test('[R32] refused: more roles than players', () => {
  const roleList = ['godfather', 'drLecter', 'doctor', 'detective', 'professional', 'dieHard', 'mayor'] as const;
  const { result } = finish(6, { roleList: [...roleList] });
  expect(result).toEqual({ ok: false, refused: { key: 'tooManyRoles', params: { roles: 7, players: 6 } } });
});

test('[R32] refused: Detective before Joker in the night order', () => {
  const order: NightSlot[] = DEFAULT_NIGHT_ORDER.filter((s) => s !== 'joker');
  order.splice(order.indexOf('detective') + 1, 0, 'joker');
  const { result } = finish(12, { nightOrder: order });
  expect(result).toEqual({ ok: false, refused: { key: 'detectiveBeforeJoker' } });
});

test('[R32] warning: Joker without Detective', () => {
  const { result } = finish(12, { roleList: ['godfather', 'joker', 'simpleMafia', 'simpleMafia', 'doctor'] });
  expect(warningsOf(result)).toEqual([{ key: 'jokerWithoutDetective' }]);
});

test('[R32] warning: Dr. Lecter without Professional', () => {
  const { result } = finish(12, { roleList: ['godfather', 'drLecter', 'simpleMafia', 'simpleMafia', 'doctor'] });
  expect(warningsOf(result)).toEqual([{ key: 'lecterWithoutProfessional' }]);
});

test('[R32] 6 and 20 players are accepted', () => {
  expect(finish(6, { roleList: simpleMafia(2) }).result.ok).toBe(true);
  expect(finish(20, { roleList: simpleMafia(6) }).result.ok).toBe(true);
  // validateSetup agrees with the command.
  expect(validateSetup(finish(6, { roleList: simpleMafia(2) }).state).refusals).toEqual([]);
});

test('[R32] 12 players with 3 or 5 mafia get no mafia-count warning', () => {
  expect(warningsOf(finish(12, { roleList: simpleMafia(3) }).result)).toEqual([]);
  expect(warningsOf(finish(12, { roleList: simpleMafia(5) }).result)).toEqual([]);
  // The default 12-player list (spec 3) is valid and warning-free.
  expect(warningsOf(finish(12, {}).result)).toEqual([]);
});

test('[R32] a lobby or settings change after confirming needs a new confirm', () => {
  const g = seatedGame(12);
  expect(g.state.confirmed).toBeDefined();
  // A settings change drops the confirmation.
  const s1 = more(g, [cmd('changeSettings', { patch: { roleList: simpleMafia(4) } })]).state;
  expect(s1.confirmed).toBeUndefined();
  expect(decide(s1, cmd('deal', {}), env())).toEqual({ ok: false, refused: { key: 'setupNotConfirmed' } });
  // A new player drops it too.
  const s2 = more(g, [
    cmd('addPlayer', { playerId: 'p99', profile: { profileId: 'pr99', name: 'کیان', avatar: null }, hasPhone: false }),
  ]).state;
  expect(s2.confirmed).toBeUndefined();
  expect(decide(s2, cmd('deal', {}), env())).toEqual({ ok: false, refused: { key: 'setupNotConfirmed' } });
  // Confirming again (and seating the newcomer) allows dealing.
  const s3 = more({ state: s2, events: [] }, [
    cmd('setSeats', { order: s2.players.map((p) => p.id) }),
    cmd('confirmSetup', {}),
    cmd('deal', {}),
  ]).state;
  expect(s3.phase).toBe('dealt');
});

test('[R32] changeSettings refuses a bad shape and any playerCount', () => {
  const l = lobby(12).state;
  const bad = (patch: unknown) => decide(l, cmd('changeSettings', { patch: patch as Partial<Settings> }), env());
  expect(bad({ playerCount: 12 })).toEqual({ ok: false, refused: { key: 'badCommand' } });
  expect(bad({ cards: ['greenPath', 'joker'] })).toEqual({ ok: false, refused: { key: 'badCommand' } });
  expect(bad({ nightOrder: DEFAULT_NIGHT_ORDER.slice(1) })).toEqual({ ok: false, refused: { key: 'badCommand' } });
  expect(bad({ timersSec: { long: 0, challenge: 30, defense: 60 } })).toEqual({ ok: false, refused: { key: 'badCommand' } });
  expect(bad({ timersSec: { long: 60.5, challenge: 30, defense: 60 } })).toEqual({ ok: false, refused: { key: 'badCommand' } });
  expect(bad({ cards: ['greenPath'] }).ok).toBe(true);
});
