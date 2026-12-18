// R30 introduction night.
import { expect, test } from 'vitest';
import { decide, introScript } from '../../src/engine/index.ts';
import { cmd, dealtGame, env, more } from '../fixtures/engine.ts';

test('[R30] automatic dealing: the introduction night has one mafia step, no inputs, then day 1', () => {
  const d = dealtGame(12);
  expect(d.state.settings.firstNight).toBe('intro');
  expect(introScript(d.state)).toEqual([{ kind: 'introMafia' }]);
  const n = more(d, [cmd('startNight', {})]);
  expect(n.events.at(-1)).toMatchObject({
    type: 'NightStarted',
    payload: { n: 0, script: [{ kind: 'introMafia' }], fakeWakePausesMs: [] },
  });
  expect(n.state.phase).toBe('night');
  expect(n.state.night).toMatchObject({ n: 0, steps: [{ kind: 'introMafia' }], cursor: 0, inputs: {} });
  // The introduction night takes no inputs; day 1 follows.
  expect(decide(n.state, cmd('setNightInput', { step: '0:introMafia', choice: { target: null } }), env())).toEqual({
    ok: false,
    refused: { key: 'stepHasNoInput' },
  });
  const day = more(n, [cmd('advanceStep', {}), cmd('startDay', { startSeat: 3 })]);
  expect(day.state.phase).toBe('day');
  expect(day.state.day).toEqual({
    n: 1,
    startSeat: 3,
    intro: false,
    stage: 'speaking',
    spoke: [],
    granted: [],
    taken: [],
    defense: [],
    defended: [],
  });
  expect(day.state.night?.inputs).toEqual({});
});

test('[R30] manual with Doctor, Detective and Godfather: mafia, then Godfather, Doctor, Detective', () => {
  const d = dealtGame(12, {
    dealing: 'manual',
    roleList: ['detective', 'simpleMafia', 'doctor', 'godfather', 'simpleMafia', 'simpleMafia'],
  });
  const expected = [
    { kind: 'introMafia' },
    { kind: 'introRole', roleId: 'godfather' },
    { kind: 'introRole', roleId: 'doctor' },
    { kind: 'introRole', roleId: 'detective' },
  ];
  expect(introScript(d.state)).toEqual(expected);
  const n = more(d, [cmd('startNight', {})]);
  expect(n.state.night?.steps).toEqual(expected);
  // Advancing walks the calls in order.
  const a = more(n, [cmd('advanceStep', {}), cmd('advanceStep', {})]);
  expect(a.state.night?.cursor).toBe(2);
});

test('[R30] manual intro night calls every dealt special role in night order, Mayor last', () => {
  const d = dealtGame(14, {
    dealing: 'manual',
    roleList: ['mayor', 'dieHard', 'bodyguard', 'godfather', 'joker', 'sleepwalker', 'seller', 'doctor'],
  });
  expect(introScript(d.state).map((s) => (s.kind === 'introRole' ? s.roleId : s.kind))).toEqual([
    'introMafia',
    'sleepwalker',
    'godfather',
    'bodyguard',
    'joker',
    'seller',
    'doctor',
    'dieHard',
    'mayor',
  ]);
});

test('[R30] after the introduction night nobody has died and no use is spent', () => {
  const d = dealtGame(12);
  const after = more(d, [cmd('startNight', {}), cmd('advanceStep', {}), cmd('startDay', { startSeat: 1 })]);
  for (const p of after.state.players) {
    const before = d.state.players.find((q) => q.id === p.id);
    expect(p.alive).toBe(true);
    expect(p.uses).toEqual(before?.uses);
    expect(p.shieldBroken).toBe(false);
    expect(p.bought).toBe(false);
  }
  expect(after.events.map((e) => e.type)).not.toContain('Eliminated');
  expect(after.events.map((e) => e.type)).not.toContain('NightConfirmed');
});

test('[R30] the introduction night starts only from dealing, and day 1 only from it', () => {
  const d = dealtGame(12);
  expect(decide(d.state, cmd('startDay', { startSeat: 1 }), env())).toEqual({ ok: false, refused: { key: 'wrongPhase' } });
  const n = more(d, [cmd('startNight', {})]);
  expect(decide(n.state, cmd('startNight', {}), env())).toEqual({ ok: false, refused: { key: 'wrongPhase' } });
  expect(decide(n.state, cmd('startDay', { startSeat: 13 }), env())).toEqual({ ok: false, refused: { key: 'badCommand' } });
  // The introduction day opens from dealing with startDay (S6); no night starts from dealing then.
  const introDay = dealtGame(12, { firstNight: 'introDay' });
  expect(decide(introDay.state, cmd('startNight', {}), env())).toEqual({ ok: false, refused: { key: 'wrongPhase' } });
});
