// S17: the recap reaches a phone and the laptop only after GameEnded, and then without the Dizziness pick, the dizzy
// player's void acts or a Mayor call without effect (R16, R19 as written). God's view holds the full recap after the
// end, the history only with no game open, and each profile's finished games.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { fold, ROLE_IDS, type Game, type GameEvent } from '../../src/engine/index.ts';
import { recap } from '../../src/engine/recap.ts';
import { viewFor, type GodView, type PlayerView, type PublicView, type ViewCtx } from '../../src/views/index.ts';
import { fixtureFile, type FixtureGame } from '../fixtures/games/build.ts';
import { leaks } from '../helpers/leaks.ts';

const base: ViewCtx = {
  address: 'http://192.168.1.20:8080/',
  joinQrSvg: '<svg></svg>',
  profiles: [
    { profileId: 'pr1', name: 'a', avatar: null },
    { profileId: 'pr2', name: 'b', avatar: null },
  ],
  claimed: new Set(),
  lastTheme: 'b',
  pairRequests: [],
  connected: { god: 1, player: 0, public: 1 },
  log: [],
  undoable: null,
};

const json = (x: unknown) => JSON.parse(JSON.stringify(x)) as Record<string, unknown>;
const events = (name: 'end' | 'endRecap'): GameEvent[] => (JSON.parse(readFileSync(fixtureFile(name), 'utf8')) as FixtureGame).events;
const hasKey = (x: unknown, key: string): boolean => {
  if (Array.isArray(x)) return x.some((y) => hasKey(y, key));
  if (x && typeof x === 'object') return Object.entries(x).some(([k, v]) => k === key || hasKey(v, key));
  return false;
};
const roleIdsIn = (x: unknown): string[] => {
  const out: string[] = [];
  const walk = (y: unknown) => {
    if (typeof y === 'string' && (ROLE_IDS as readonly string[]).includes(y)) out.push(y);
    else if (Array.isArray(y)) y.forEach(walk);
    else if (y && typeof y === 'object') Object.values(y).forEach(walk);
  };
  walk(x);
  return out;
};

/** Every prefix of the game before its GameEnded, with the full game's recap put in the context. */
function beforeEnd(name: 'end' | 'endRecap'): { k: number; state: Game; ctx: ViewCtx }[] {
  const all = events(name);
  const ctx: ViewCtx = { ...base, recap: recap(all) };
  const out: { k: number; state: Game; ctx: ViewCtx }[] = [];
  const endAt = all.findIndex((e) => e.type === 'GameEnded');
  for (let k = 1; k <= endAt; k++) {
    const state = fold(all.slice(0, k));
    if (state && !state.ended) out.push({ k, state, ctx });
  }
  return out;
}

function ended(name: 'end' | 'endRecap'): { state: Game; ctx: ViewCtx } {
  const all = events(name);
  const state = fold(all);
  if (!state?.ended) throw new Error(`${name} has not ended`);
  return { state, ctx: { ...base, recap: recap(all) } };
}

type Recapped = { recap?: { rounds: { items: { kind: string; act?: string; void?: boolean; pick?: string }[] }[] } };
const items = (v: Recapped) => (v.recap?.rounds ?? []).flatMap((r) => r.items);

test('[SECRECY:player] on every event prefix before GameEnded of end and endRecap, no phone view has a recap key, even with ctx.recap set, and leaks() is empty', () => {
  const problems: string[] = [];
  let checked = 0;
  for (const name of ['end', 'endRecap'] as const) {
    for (const { k, state, ctx } of beforeEnd(name)) {
      for (const p of state.players) {
        const v = json(viewFor(state, { kind: 'player', playerId: p.id }, ctx));
        checked += 1;
        if (hasKey(v, 'recap')) problems.push(`${name}@${k} ${p.id}: recap key`);
        for (const l of leaks(v, state, p.id)) problems.push(`${name}@${k} ${p.id}: ${l}`);
      }
      const unjoined = json(viewFor(state, { kind: 'player', playerId: null }, ctx));
      if (hasKey(unjoined, 'recap')) problems.push(`${name}@${k} unjoined: recap key`);
    }
  }
  expect(problems).toEqual([]);
  expect(checked).toBeGreaterThan(2000);
});

test('[SECRECY:public] on every event prefix before GameEnded of end and endRecap, the public view has no recap key, even with ctx.recap set, and leaks() is empty', () => {
  const problems: string[] = [];
  let checked = 0;
  for (const name of ['end', 'endRecap'] as const) {
    for (const { k, state, ctx } of beforeEnd(name)) {
      const v = json(viewFor(state, { kind: 'public' }, ctx));
      checked += 1;
      if (hasKey(v, 'recap')) problems.push(`${name}@${k}: recap key`);
      for (const l of leaks(v, state, null)) problems.push(`${name}@${k}: ${l}`);
    }
  }
  expect(problems).toEqual([]);
  expect(checked).toBeGreaterThan(300);
});

test('[SECRECY:player] after GameEnded a phone\'s recap has no Dizziness act, no void, no ineffective Mayor call, no role id, and leaks() is empty', () => {
  for (const name of ['end', 'endRecap'] as const) {
    const { state, ctx } = ended(name);
    for (const p of state.players) {
      const v = json(viewFor(state, { kind: 'player', playerId: p.id }, ctx)) as PlayerView & Recapped;
      expect(v.recap, `${name} ${p.id}`).toBeDefined();
      const list = items(v);
      expect(list.length).toBeGreaterThan(0);
      expect(list.filter((i) => i.act === 'dizziness')).toEqual([]);
      expect(list.filter((i) => i.void !== undefined)).toEqual([]);
      expect(list.filter((i) => i.kind === 'mayorCall' && i.pick !== 'cancel')).toEqual([]);
      expect(roleIdsIn(v.recap)).toEqual([]);
      expect(leaks(v, state, p.id)).toEqual([]);
    }
  }
  // endRecap: the dizzy Detective's question on night 7 is gone; the Mayor's effective cancel stays; the passes go.
  const { state, ctx } = ended('endRecap');
  const v = json(viewFor(state, { kind: 'player', playerId: 'p5' }, ctx)) as PlayerView & Recapped;
  const n7 = (v.recap?.rounds ?? []).find((r) => (r as unknown as { phase: string; n: number }).phase === 'night' && (r as unknown as { n: number }).n === 7);
  expect(n7?.items).toEqual([
    { kind: 'act', act: 'mafiaShot', target: 'p11' },
    { kind: 'act', act: 'save', by: 'p5', target: 'p11' },
    { kind: 'saved', who: 'p11', how: 'save' },
  ]);
  expect(items(v).filter((i) => i.kind === 'mayorCall')).toEqual([{ kind: 'mayorCall', pick: 'cancel' }]);
});

test('[SECRECY:public] after GameEnded the public recap has no Dizziness act, no void, no ineffective Mayor call, no role id, and leaks() is empty', () => {
  for (const name of ['end', 'endRecap'] as const) {
    const { state, ctx } = ended(name);
    const v = json(viewFor(state, { kind: 'public' }, ctx)) as PublicView & Recapped;
    expect(v.recap).toBeDefined();
    const list = items(v);
    expect(list.filter((i) => i.act === 'dizziness')).toEqual([]);
    expect(list.filter((i) => i.void !== undefined)).toEqual([]);
    expect(list.filter((i) => i.kind === 'mayorCall' && i.pick !== 'cancel')).toEqual([]);
    expect(roleIdsIn(v.recap)).toEqual([]);
    expect(leaks(v, state, null)).toEqual([]);
    // The same recap as a phone's.
    expect(v.recap).toEqual(json(viewFor(state, { kind: 'player', playerId: state.players[0].id }, ctx)).recap);
  }
  // Without ctx.recap there is nothing to show, ended or not.
  const { state } = ended('endRecap');
  expect(hasKey(json(viewFor(state, { kind: 'public' }, base)), 'recap')).toBe(false);
});

test('[S17] God\'s view holds the full recap after the end, history only with no game open, and each profile\'s games count', () => {
  const { state, ctx } = ended('endRecap');
  const full = recap(events('endRecap'));
  const god = json(viewFor(state, { kind: 'god' }, ctx)) as unknown as GodView;
  expect(god.recap).toEqual(json(full));
  const godItems = full.rounds.flatMap((r) => r.items);
  expect(godItems.some((i) => i.kind === 'act' && i.act === 'dizziness')).toBe(true);
  expect(godItems.some((i) => i.kind === 'act' && i.void)).toBe(true);
  // Before the end God has no recap either.
  const before = fold(events('endRecap').slice(0, -1));
  expect(hasKey(json(viewFor(before, { kind: 'god' }, ctx)), 'recap')).toBe(false);

  const history = [
    { gameId: 'g2', endedAt: 2, date: '2027-01-15', theme: 'c' as const, winner: 'mafia' as const, players: [{ id: 'p1', profileId: 'pr1', name: 'a', avatar: null, seat: 1, alive: true, role: 'godfather' as const }] },
    { gameId: 'g1', endedAt: 1, date: '2027-01-14', theme: 'b' as const, winner: 'citizen' as const, players: [{ id: 'p1', profileId: 'pr1', name: 'a', avatar: null, seat: 1, alive: false, role: 'doctor' as const }] },
  ];
  const withHistory: ViewCtx = { ...ctx, history, gamesByProfile: { pr1: 2 } };
  const none = json(viewFor(null, { kind: 'god' }, withHistory)) as unknown as GodView;
  expect(none.history).toEqual([
    { gameId: 'g2', endedAt: 2, theme: 'c', winner: 'mafia', players: [{ name: 'a', avatar: null, seat: 1, alive: true, role: 'godfather' }] },
    { gameId: 'g1', endedAt: 1, theme: 'b', winner: 'citizen', players: [{ name: 'a', avatar: null, seat: 1, alive: false, role: 'doctor' }] },
  ]);
  expect(none.profiles).toEqual([
    { profileId: 'pr1', name: 'a', avatar: null, games: 2 },
    { profileId: 'pr2', name: 'b', avatar: null },
  ]);
  const open = json(viewFor(state, { kind: 'god' }, withHistory)) as unknown as GodView;
  expect(open.history).toBeUndefined();
  expect(open.profiles[0]).toEqual({ profileId: 'pr1', name: 'a', avatar: null, games: 2 });
  // Phones and the laptop never get the history or the counts.
  for (const v of [viewFor(null, { kind: 'public' }, withHistory), viewFor(state, { kind: 'public' }, withHistory), viewFor(state, { kind: 'player', playerId: 'p1' }, withHistory), viewFor(null, { kind: 'player', playerId: null }, withHistory)]) {
    expect(hasKey(json(v), 'history')).toBe(false);
    expect(hasKey(json(v), 'games')).toBe(false);
  }
});
