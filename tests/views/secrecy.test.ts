// Views (S8): every player and public projection of every fixture state passes the leak checks, plus the R34 and R1
// examples on scripted states. The views are built by `viewFor` only; these tests read what it returns.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { fold, type Game, type RoleId } from '../../src/engine/index.ts';
import { viewFor, type ViewCtx } from '../../src/views/index.ts';
import { cmd, dealtGame, more } from '../fixtures/engine.ts';
import { draw, outByVote, publish } from '../fixtures/cards.ts';
import { leave } from '../fixtures/day.ts';
import { ALL, BASE, cast, confirm, night, toNextNight, type G } from '../fixtures/night.ts';
import { FIXTURE_NAMES, fixtureFile, type FixtureGame } from '../fixtures/games/build.ts';
import { leaks, roleLeaks, secretKeys, allowedIn } from '../helpers/leaks.ts';

const ctx: ViewCtx = {
  address: 'http://192.168.1.20:8080/',
  joinQrSvg: '<svg></svg>',
  profiles: [],
  claimed: new Set(),
  lastTheme: 'b',
  pairRequests: [],
  connected: { god: 1, player: 0, public: 1 },
  log: [],
  undoable: null,
};

const playerView = (s: Game | null, id: string | null) => viewFor(s, { kind: 'player', playerId: id }, ctx);
const publicView = (s: Game | null) => viewFor(s, { kind: 'public' }, ctx);
const json = (x: unknown) => JSON.parse(JSON.stringify(x)) as Record<string, unknown>;

/** Every state of every fixture game: the fold of each prefix of its events. */
function fixtureStates(): { name: string; k: number; state: Game }[] {
  const out: { name: string; k: number; state: Game }[] = [];
  for (const name of FIXTURE_NAMES) {
    const f = JSON.parse(readFileSync(fixtureFile(name), 'utf8')) as FixtureGame;
    for (let k = 1; k <= f.events.length; k++) {
      const state = fold(f.events.slice(0, k));
      if (state) out.push({ name, k, state });
    }
  }
  return out;
}

test('[SECRECY:player] across every fixture state, no player view holds a role but its own or a public one, nor a secret key', () => {
  const states = fixtureStates();
  expect(states.length).toBeGreaterThan(100);
  const problems: string[] = [];
  let withRole = 0;
  for (const { name, k, state } of states) {
    for (const p of state.players) {
      const v = json(playerView(state, p.id));
      if ((v.me as { ownRole?: RoleId } | undefined)?.ownRole) withRole += 1;
      for (const l of leaks(v, state, p.id)) problems.push(`${name}@${k} ${p.id}: ${l}`);
    }
    for (const l of leaks(json(playerView(state, null)), state, null)) problems.push(`${name}@${k} unjoined: ${l}`);
  }
  expect(problems).toEqual([]);
  // The check saw own roles, so it would have flagged a wrong one.
  expect(withRole).toBeGreaterThan(100);
});

test('[SECRECY:public] across every fixture state, no public view holds a role, a side or a secret key before the end', () => {
  const problems: string[] = [];
  let ended = 0;
  for (const { name, k, state } of fixtureStates()) {
    const v = json(publicView(state));
    for (const l of leaks(v, state, null)) problems.push(`${name}@${k}: ${l}`);
    if (state.ended) {
      ended += 1;
      // After the end every role is shown (R34).
      const roster = v.roster as { id: string; publicRole?: RoleId }[];
      expect(roster.every((r) => r.publicRole === allowedIn(state, null).all?.[r.id])).toBe(true);
    }
  }
  expect(problems).toEqual([]);
  expect(ended).toBe(1);
});

test('[SECRECY:player] the leak detector flags a projection that spreads the full player record', () => {
  const g = cast(BASE);
  const honest = json(playerView(g.state, 'p4'));
  expect(leaks(honest, g.state, 'p4')).toEqual([]);
  // A projection that copies the engine's player records wholesale.
  const spread = json({ ...honest, roster: g.state.players.map((p) => ({ ...p })) });
  expect(roleLeaks(spread, allowedIn(g.state, 'p4')).length).toBeGreaterThan(0);
  expect(secretKeys(spread)).toEqual(expect.arrayContaining(['$.roster[0].role: secret key', '$.roster[0].uses: secret key']));
});

test('[SECRECY:player] at night a player view is only the theme and the phase', () => {
  const n = night(cast(BASE), { mafia: 'p9' }, 'doctor');
  for (const p of n.state.players) {
    expect(json(playerView(n.state, p.id))).toEqual({ kind: 'game', audience: 'player', theme: 'b', phase: 'night', nightNumber: 1 });
  }
  // The introduction night too, even after God registered a role (decision 5).
  const roleList = BASE.filter((r) => r !== 'simpleCitizen');
  const d = more(dealtGame(10, { dealing: 'manual', roleList }), [
    cmd('startNight', {}),
    cmd('registerRole', { playerId: 'p1', roleId: 'godfather' }),
  ]);
  expect(d.state.phase).toBe('night');
  expect(d.state.players[0].role).toBe('godfather');
  expect(json(playerView(d.state, 'p1'))).toEqual({ kind: 'game', audience: 'player', theme: 'b', phase: 'night', nightNumber: 0 });
  expect(json(publicView(n.state))).toEqual({ kind: 'game', audience: 'public', theme: 'b', phase: 'night', n: 1, nightNumber: 1 });
});

test('[SECRECY:public] night deaths, the silenced, the bought and the inquiry list stay hidden until God publishes each', () => {
  // ALL: p1 Godfather, p2 Dr. Lecter, p3 Joker, p4 Bodyguard, p5 Simple mafia, p6 Doctor, p7 Detective, p8 Professional,
  // p9 Die-hard, p10 Psychiatrist, p11 Seller, p12 Sleepwalker, p13 Mayor, p14-16 Simple citizens.
  let g: G = confirm(night(cast(ALL), { mafia: 'p14', psychiatrist: 'p15', seller: 'p7', dieHard: 'use' }));
  const roster = (v: Record<string, unknown>) => v.roster as { id: string; alive: boolean }[];
  const aliveIn = (v: Record<string, unknown>, id: string) => roster(v).find((r) => r.id === id)?.alive;
  const items = (v: Record<string, unknown>) => ((v.morning ?? []) as { item: string }[]).map((m) => m.item);
  const views = () => [json(publicView(g.state)), json(playerView(g.state, 'p16')), json(playerView(g.state, 'p14'))];
  const publishItem = (item: string) => (g = more(g, [cmd('publishMorningItem', { item: item as 'end' })]));

  for (const v of views()) {
    expect(aliveIn(v, 'p14')).toBe(true);
    expect(items(v)).toEqual([]);
  }
  // The dying player's own phone does not know either.
  expect((views()[2].me as { alive: boolean }).alive).toBe(true);
  publishItem('end');
  for (const v of views()) {
    expect(aliveIn(v, 'p14')).toBe(true);
    expect(items(v)).toEqual(['end']);
  }
  publishItem('dead');
  for (const v of views()) {
    expect(aliveIn(v, 'p14')).toBe(false);
    expect(items(v)).toEqual(['end', 'dead']);
    expect(JSON.stringify(v)).not.toContain('silenced');
  }
  publishItem('silenced');
  for (const v of views()) {
    expect(items(v)).toEqual(['end', 'dead', 'silenced']);
    expect(JSON.stringify(v)).not.toContain('bought');
  }
  publishItem('bought');
  for (const v of views()) {
    expect(items(v)).toEqual(['end', 'dead', 'silenced', 'bought']);
    expect(JSON.stringify(v)).not.toContain('inquiry');
  }
  publishItem('inquiry');
  for (const v of views()) {
    expect(v.morning).toEqual([
      { item: 'end' },
      { item: 'dead', players: ['p14'] },
      { item: 'silenced', players: ['p15'] },
      { item: 'bought', players: ['p7'] },
      { item: 'inquiry', roles: ['simpleCitizen'] },
    ]);
  }
  for (const [i, v] of views().entries()) expect(leaks(v, g.state, [null, 'p16', 'p14'][i])).toEqual([]);
  // A day started without publishing shows the night's dead as out (decision 6).
  const skipped = more(confirm(night(cast(BASE), { mafia: 'p9' })), [cmd('startDay', { startSeat: 1 })]);
  expect(aliveIn(json(publicView(skipped.state)), 'p9')).toBe(false);
});

test('[R34] P is mafia: his roster shows the other mafia exactly like everyone else', () => {
  // BASE: p1 Godfather, p2 Dr. Lecter, p3 Simple mafia; the rest citizens.
  const g = cast(BASE);
  for (const id of ['p1', 'p2', 'p3']) {
    const v = json(playerView(g.state, id));
    expect((v.me as { ownRole: RoleId }).ownRole).toBe(BASE[Number(id.slice(1)) - 1]);
    const roster = v.roster as Record<string, unknown>[];
    expect(roster).toHaveLength(10);
    for (const entry of roster) expect(Object.keys(entry).sort()).toEqual(['alive', 'avatar', 'id', 'name', 'seat']);
    // The same roster a citizen sees.
    expect(roster).toEqual(json(playerView(g.state, 'p9')).roster);
  }
});

test('[R34] D is dizzy: the public view equals the same state without dizziness', () => {
  // Day 1: p10 voted out draws Dizziness; night 1 the Doctor p4 is made dizzy, then day 2.
  let g = publish(draw(outByVote(cast(BASE, { cards: ['dizziness'] }), 'p10')));
  g = confirm(night(g, { card: 'p4', mafia: 'p9' }));
  const without = (s: Game): Game => ({
    ...s,
    players: s.players.map((p) => {
      const q = { ...p };
      delete q.dizzyUntil;
      return q;
    }),
    night: s.night?.confirmed ? { ...s.night, confirmed: { ...s.night.confirmed, effects: { ...s.night.confirmed.effects, dizziness: null } } } : s.night,
  });
  expect(g.state.players.find((p) => p.id === 'p4')?.dizzyUntil).toBeDefined();
  for (const s of [g.state, toNextNight(g).state]) {
    expect(json(publicView(s))).toEqual(json(publicView(without(s))));
    // Only the published card's name is public (R19); no dizzy player or key.
    expect(JSON.stringify(publicView(s)).replaceAll('"dizziness"', '')).not.toMatch(/dizz/i);
  }
});

test('[R34] the inquiry listed the Doctor and a Simple citizen: no role is attached to any name on the public roster', () => {
  // Day 1: the Doctor p4 and the Simple citizen p9 leave the table; night 1 the Die-hard p7 asks an inquiry.
  const d = leave(leave(cast(BASE), 'p4'), 'p9');
  const g = toNextNight(confirm(night(d, { dieHard: 'use' })));
  const v = json(publicView(g.state));
  expect(v.morning).toContainEqual({ item: 'inquiry', roles: ['doctor', 'simpleCitizen'] });
  for (const entry of v.roster as Record<string, unknown>[]) expect(entry).not.toHaveProperty('publicRole');
  expect(leaks(v, g.state, null)).toEqual([]);
});

test('[R1] a reached win leaves every player and public view unchanged until God taps End game', () => {
  // BASE: the citizens p4..p8 leave; 3 mafia face 2 citizens: the mafia-win hint is God's alone.
  let g = cast(BASE);
  for (const id of ['p4', 'p5', 'p6', 'p7', 'p8']) g = leave(g, id);
  expect(g.state.winHint).toBe('mafia');
  const noHint = { ...g.state };
  delete noHint.winHint;
  const ids = g.state.players.map((p) => p.id);
  for (const id of ids) expect(json(playerView(g.state, id))).toEqual(json(playerView(noHint, id)));
  expect(json(publicView(g.state))).toEqual(json(publicView(noHint)));
  expect(JSON.stringify(publicView(g.state))).not.toMatch(/mafia|ended/);
  // God taps End game: the end and every role reach every screen.
  const e = more(g, [cmd('endGame', {})]);
  const pv = json(publicView(e.state));
  expect(pv.ended).toEqual({ winner: 'mafia' });
  expect((pv.roster as { publicRole?: RoleId }[]).map((r) => r.publicRole)).toEqual(BASE);
  for (const id of ids) expect((json(playerView(e.state, id)).roster as { publicRole?: RoleId }[]).map((r) => r.publicRole)).toEqual(BASE);
});
