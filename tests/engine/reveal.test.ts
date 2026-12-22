// S23: God's reveal of the full recap after the end (R34). The engine accepts `revealRecap` once, only after
// GameEnded, and folds `RecapRevealed` into `ended.revealed`; nothing else about the game changes, and recap() is the
// same with or without it.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { decide, fold, type Command, type Game, type GameEvent } from '../../src/engine/index.ts';
import { recap } from '../../src/engine/recap.ts';
import { cmd, deepFreeze, env } from '../fixtures/engine.ts';
import { fixtureFile, type FixtureGame } from '../fixtures/games/build.ts';

type Name = 'end' | 'endRecap' | 'endLong';
const load = (name: Name): GameEvent[] => deepFreeze((JSON.parse(readFileSync(fixtureFile(name), 'utf8')) as FixtureGame).events);
const reveal = (): Command => cmd('revealRecap', {});

/** The log of a fixture with God's reveal appended through decide. */
function revealed(name: Name): { events: GameEvent[]; state: Game } {
  const events = load(name);
  const state = fold(events);
  if (!state?.ended) throw new Error(`${name} has not ended`);
  const r = decide(state, reveal(), env());
  if (!r.ok) throw new Error(`revealRecap refused: ${JSON.stringify(r.refused)}`);
  const all = [...events, ...r.events];
  const next = fold(all);
  if (!next) throw new Error('no game');
  return { events: all, state: next };
}

/** A hand-written RecapRevealed after the last event (for the fold and recap() checks). */
const revealEvent = (events: GameEvent[]): GameEvent =>
  ({ seq: events.length, at: events.at(-1)?.at ?? 0, type: 'RecapRevealed', payload: {}, commandId: 'reveal', actor: 'god:test' }) as unknown as GameEvent;

test('[R34] the reveal is refused wrongPhase on every prefix of end and endRecap before GameEnded, and emits nothing', () => {
  let checked = 0;
  for (const name of ['end', 'endRecap'] as const) {
    const all = load(name);
    const endAt = all.findIndex((e) => e.type === 'GameEnded');
    expect(endAt).toBeGreaterThan(0);
    for (let k = 1; k <= endAt; k++) {
      const state = fold(all.slice(0, k));
      expect(state?.ended).toBeUndefined();
      const r = decide(state, reveal(), env());
      expect(r, `${name}@${k}`).toEqual({ ok: false, refused: { key: 'wrongPhase' } });
      checked += 1;
    }
  }
  expect(checked).toBeGreaterThan(300);
});

test('[R34] after GameEnded the reveal emits one RecapRevealed and marks the end revealed with the winner unchanged', () => {
  for (const name of ['end', 'endRecap', 'endLong'] as const) {
    const events = load(name);
    const state = fold(events) as Game;
    const r = decide(state, reveal(), env());
    expect(r.ok, name).toBe(true);
    if (!r.ok) continue;
    expect(r.events).toHaveLength(1);
    expect(r.events[0]).toMatchObject({ seq: state.seq, type: 'RecapRevealed', payload: {}, actor: 'god:test' });
    const next = fold([...events, ...r.events]) as Game;
    expect(next.ended).toEqual({ winner: state.ended?.winner, revealed: true });
    expect(next.ended?.winner).toBe('citizen');
    // Nothing but the end mark and the sequence number changes.
    expect({ ...next, ended: state.ended, seq: state.seq }).toEqual(state);
  }
});

test('[R34] a second reveal is refused gameOver, and every other command after the reveal is still refused gameOver', () => {
  const { state } = revealed('endRecap');
  expect(decide(state, reveal(), env())).toEqual({ ok: false, refused: { key: 'gameOver' } });
  const others: Command[] = [
    cmd('endGame', {}),
    cmd('advanceStep', {}),
    cmd('callNight', {}),
    cmd('eliminate', { playerId: 'p1', cause: 'other' }),
    cmd('changeTheme', { theme: 'a' }),
    cmd('pauseTimer', {}),
  ];
  for (const c of others) expect(decide(state, c, env()), c.type).toEqual({ ok: false, refused: { key: 'gameOver' } });
  // Before the reveal too, every other command after the end is gameOver.
  const ended = fold(load('endRecap')) as Game;
  for (const c of others) expect(decide(ended, c, env()), c.type).toEqual({ ok: false, refused: { key: 'gameOver' } });
});

test('[R34] folding the log without the reveal gives the unrevealed end again, field for field', () => {
  for (const name of ['end', 'endRecap', 'endLong'] as const) {
    const { events } = revealed(name);
    expect(events.at(-1)?.type).toBe('RecapRevealed');
    const without = fold(events.slice(0, -1)) as Game;
    expect(without).toEqual(fold(load(name)));
    expect(without.ended).toEqual({ winner: 'citizen' });
    expect(Object.keys(without.ended ?? {})).toEqual(['winner']);
  }
});

test('[A1] every fixture game folds as before with no revealed mark, and recap() is the same with or without RecapRevealed', () => {
  const dir = new URL('../fixtures/games/', import.meta.url);
  const names = ['day', 'dayInsomnia', 'dayTen', 'dayTimer', 'dealt', 'dealtManual', 'dealtManualFull', 'end', 'endLong', 'endRecap', 'introManual', 'lobby', 'lobbyAvatars', 'lobbyOpen', 'morning', 'night', 'nightCard', 'nightTwelve', 'vote'];
  for (const name of names) {
    const events = deepFreeze((JSON.parse(readFileSync(new URL(`${name}.json`, dir), 'utf8')) as FixtureGame).events);
    const state = fold(events) as Game;
    expect(state, name).toBeTruthy();
    if (state.ended) expect(state.ended, name).toEqual({ winner: state.ended.winner });
    expect(JSON.stringify(state).includes('revealed'), name).toBe(false);
  }
  for (const name of ['end', 'endRecap', 'endLong'] as const) {
    const events = load(name);
    const plus = deepFreeze([...events, revealEvent(events)]);
    expect(recap(plus), name).toEqual(recap(events));
    // A RecapRevealed with no end before it leaves the state as it was.
    const mid = events.slice(0, 20);
    const folded = fold(deepFreeze([...mid, revealEvent(mid)])) as Game;
    expect({ ...folded, seq: 0 }).toEqual({ ...(fold(mid) as Game), seq: 0 });
  }
});
