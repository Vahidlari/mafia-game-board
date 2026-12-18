// A1 decide/evolve/fold properties, lobby rules (UX8, UX13), notYet commands and the win check selector.
import { expect, test } from 'vitest';
import {
  decide,
  evolve,
  fold,
  NOT_YET_COMMANDS,
  winCheck,
  type Command,
  type Game,
  type GameEvent,
} from '../../src/engine/index.ts';
import { cmd, dealtGame, deepFreeze, env, lobby, more, pid, seatedGame, T0 } from '../fixtures/engine.ts';

test('[A1] fold equals step-by-step evolve for a 12-player lobby-to-deal game; folding twice is deep-equal', () => {
  const g = dealtGame(12);
  let s: Game | null = null;
  for (const e of g.events) s = evolve(s, e);
  expect(fold(g.events)).toEqual(s);
  expect(fold(g.events)).toEqual(g.state);
  expect(fold(g.events)).toEqual(fold(g.events));
  // Envelopes: consecutive seq from 0, the env clock, the command id and actor.
  expect(g.events.map((e) => e.seq)).toEqual(g.events.map((_, i) => i));
  expect(g.events.every((e) => e.at === T0 && e.actor === 'god:test' && /^c\d+$/.test(e.commandId))).toBe(true);
  expect(g.state.seq).toBe(g.events.length);
});

test('[A1] decide and evolve never mutate their input', () => {
  const g = dealtGame(12, { dealing: 'manual' });
  const frozen = deepFreeze(structuredClone(g.state));
  const copy = structuredClone(frozen);
  const commands: Command[] = [
    cmd('startNight', {}),
    cmd('registerRole', { playerId: pid(0), roleId: 'godfather' }),
    cmd('moveSeat', { playerId: pid(3), toSeat: 1 }),
    cmd('changeAvatar', { playerId: pid(1), avatar: 'a9' }),
    cmd('releaseClaim', { playerId: pid(2) }),
  ];
  let s: Game = frozen;
  for (const c of commands) {
    const r = decide(s, c, env());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    for (const e of r.events) s = evolve(deepFreeze(s), deepFreeze(e));
  }
  expect(frozen).toEqual(copy);
  // Lobby events too.
  const l = deepFreeze(structuredClone(lobby(8).state));
  const lcopy = structuredClone(l);
  const r = decide(l, cmd('removePlayer', { playerId: pid(0) }), env());
  if (r.ok) for (const e of r.events) evolve(l, deepFreeze(e));
  expect(l).toEqual(lcopy);
});

test('[A1] a refused command returns no events', () => {
  const s = lobby(3).state;
  const r = decide(s, cmd('confirmSetup', {}), env());
  expect(r).toEqual({ ok: false, refused: { key: 'tooFewPlayers', params: { min: 6, players: 3 } } });
  expect('events' in r).toBe(false);
  expect(decide(null, cmd('addPlayer', { playerId: 'x', profile: { profileId: 'y', name: 'زهره', avatar: null }, hasPhone: true }), env())).toEqual({
    ok: false,
    refused: { key: 'noGame' },
  });
  expect(decide(s, cmd('createGame', { gameId: 'g2', theme: 'a' }), env())).toEqual({ ok: false, refused: { key: 'gameExists' } });
  expect(decide(s, { id: 'z', type: 'flyAway', payload: {}, actor: 'god:test' } as unknown as Command, env())).toEqual({
    ok: false,
    refused: { key: 'badCommand' },
  });
});

test('[A1] day and card commands are refused with notYet', () => {
  const s = more(dealtGame(12), [cmd('startNight', {})]).state;
  for (const type of ['startSpeaker', 'openVote', 'callMayor', 'eliminate', 'callNight', 'drawCard', 'endGame']) {
    expect(NOT_YET_COMMANDS).toContain(type);
  }
  // The night and morning commands are S4's.
  for (const type of ['setNightInput', 'overrideOutcome', 'confirmNight', 'publishMorningItem']) {
    expect(NOT_YET_COMMANDS).not.toContain(type);
  }
  for (const type of NOT_YET_COMMANDS) {
    const r = decide(s, { id: `n-${type}`, type, payload: {}, actor: 'god:test' } as unknown as Command, env());
    expect(r, type).toEqual({ ok: false, refused: { key: 'notYet' } });
  }
});

test('[UX13] theme changes until dealing and is refused after', () => {
  const l = lobby(12, 'b');
  expect(l.state.theme).toBe('b');
  const t = more(l, [cmd('changeTheme', { theme: 'c' })]);
  expect(t.state.theme).toBe('c');
  expect(t.events.at(-1)).toMatchObject({ type: 'ThemeChanged', payload: { theme: 'c' } });
  expect(decide(t.state, cmd('changeTheme', { theme: 'x' as 'a' }), env())).toEqual({ ok: false, refused: { key: 'badCommand' } });
  const d = dealtGame(12);
  expect(decide(d.state, cmd('changeTheme', { theme: 'a' }), env())).toEqual({ ok: false, refused: { key: 'themeLocked' } });
  // Other lobby and settings changes are closed after dealing as well.
  expect(decide(d.state, cmd('changeSettings', { patch: { fastMode: true } }), env())).toEqual({
    ok: false,
    refused: { key: 'dealtAlready' },
  });
  expect(decide(d.state, cmd('removePlayer', { playerId: pid(0) }), env())).toEqual({ ok: false, refused: { key: 'dealtAlready' } });
});

test('[UX8] a duplicate name or a second claim of one profile is refused', () => {
  const l = lobby(3);
  const add = (playerId: string, profileId: string, name: string) =>
    decide(l.state, cmd('addPlayer', { playerId, profile: { profileId, name, avatar: null }, hasPhone: true }), env());
  // p1 is «سارا» with profile pr1.
  expect(add('p9', 'pr9', '  سارا ')).toEqual({ ok: false, refused: { key: 'nameTaken' } });
  expect(add('p9', 'pr1', 'زهره')).toEqual({ ok: false, refused: { key: 'profileInGame' } });
  const latin = more(l, [cmd('addPlayer', { playerId: 'p8', profile: { profileId: 'pr8', name: 'Sara', avatar: null }, hasPhone: true })]);
  expect(
    decide(latin.state, cmd('addPlayer', { playerId: 'p9', profile: { profileId: 'pr9', name: ' SARA ', avatar: null }, hasPhone: true }), env()),
  ).toEqual({ ok: false, refused: { key: 'nameTaken' } });
  expect(add('p9', 'pr9', 'زهره').ok).toBe(true);
});

test('[UX8] releasing a claim keeps the player without a phone', () => {
  const l = lobby(3);
  const r = more(l, [cmd('releaseClaim', { playerId: pid(1) })]);
  const p = r.state.players.find((x) => x.id === pid(1));
  expect(p).toMatchObject({ id: pid(1), profileId: 'pr2', hasPhone: false });
  expect(r.state.players).toHaveLength(3);
  expect(r.events.at(-1)).toMatchObject({ type: 'ClaimReleased', payload: { playerId: pid(1) } });
  // Avatars change any time; removing a player drops him from the seats.
  const a = more(r, [cmd('changeAvatar', { playerId: pid(1), avatar: null })]);
  expect(a.state.players.find((x) => x.id === pid(1))?.avatar).toBeNull();
  const s = more(a, [cmd('setSeats', { order: [pid(2), pid(1), pid(0)] }), cmd('removePlayer', { playerId: pid(1) })]);
  expect(s.state.seats).toEqual([pid(2), pid(0)]);
  expect(s.state.players.map((x) => [x.id, x.seat])).toEqual([
    [pid(0), 2],
    [pid(2), 1],
  ]);
  expect(decide(s.state, cmd('releaseClaim', { playerId: pid(1) }), env())).toEqual({ ok: false, refused: { key: 'unknownPlayer' } });
});

test('winCheck basics: citizens first, mafia at equal or more, none before dealing', () => {
  expect(winCheck(seatedGame(6, { roleList: ['simpleMafia', 'simpleMafia'] }).state)).toBeNull();
  const d = dealtGame(6, { roleList: ['simpleMafia', 'simpleMafia'] }).state;
  expect(winCheck(d)).toBeNull();
  const kill = (g: Game, pred: (role: string | undefined) => boolean, count: number): Game => {
    let left = count;
    return { ...g, players: g.players.map((p) => (left > 0 && pred(p.role) ? (left--, { ...p, alive: false }) : p)) };
  };
  const isMafia = (r: string | undefined) => r === 'simpleMafia';
  // 2 mafia, 2 citizens: mafia win.
  expect(winCheck(kill(d, (r) => !isMafia(r), 2))).toBe('mafia');
  // 2 mafia, 3 citizens: nobody yet.
  expect(winCheck(kill(d, (r) => !isMafia(r), 1))).toBeNull();
  // No mafia: citizens, even with no citizen left (the citizen check runs first).
  expect(winCheck(kill(d, isMafia, 2))).toBe('citizen');
  expect(winCheck(kill(kill(d, isMafia, 2), (r) => !isMafia(r), 4))).toBe('citizen');
});

test('[A1] events carry their full envelope from the command', () => {
  const r = decide(null, { id: 'k1', type: 'createGame', payload: { gameId: 'g7', theme: 'a' }, actor: 'god:s1' }, env(1, 42));
  expect(r).toEqual({
    ok: true,
    events: [{ seq: 0, at: 42, type: 'GameCreated', payload: { gameId: 'g7', theme: 'a' }, commandId: 'k1', actor: 'god:s1' }],
  });
  if (!r.ok) return;
  const g = evolve(null, r.events[0] as GameEvent);
  expect(g).toMatchObject({ id: 'g7', seq: 1, theme: 'a', phase: 'lobby', players: [], seats: [] });
});
