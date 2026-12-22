// S23: after the end a phone and the laptop get the room recap (S17) until God reveals everything; then they get the
// same full recap as God (R34, R19). Before GameEnded nothing of the recap reaches them, even with the whole game's
// recap in the context. God's view changes only in game.ended.revealed. The room rows carry the no-effect note.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { decide, fold, type Game, type GameEvent } from '../../src/engine/index.ts';
import { recap } from '../../src/engine/recap.ts';
import { viewFor, type GodView, type RecapRoundView, type RosterEntry, type ViewCtx } from '../../src/views/index.ts';
import { roomRecap } from '../../src/views/recap.ts';
import { recapRows } from '../../src/client/themes/recap/rows.ts';
import { cmd, env, more } from '../fixtures/engine.ts';
import { draw, outByVote, publish } from '../fixtures/cards.ts';
import { toDefense } from '../fixtures/day.ts';
import { ALL, cast, fullNight, type G } from '../fixtures/night.ts';
import { fixtureFile, type FixtureGame } from '../fixtures/games/build.ts';
import { leaks } from '../helpers/leaks.ts';

const base: ViewCtx = {
  address: 'http://192.168.1.20:8080/',
  joinQrSvg: '<svg></svg>',
  profiles: [{ profileId: 'pr1', name: 'a', avatar: null }],
  claimed: new Set(),
  lastTheme: 'b',
  pairRequests: [],
  connected: { god: 1, player: 0, public: 1 },
  log: [],
  undoable: null,
};

type Name = 'end' | 'endRecap' | 'endLong';
type Item = { kind: string; act?: string; by?: string; target?: string; void?: boolean; pick?: string; card?: string; who?: string };
type Round = { phase: string; n: number; items: Item[] };
type Recapped = { recap?: { winner?: string; rounds: Round[] } };

const json = <T = Record<string, unknown>>(x: unknown) => JSON.parse(JSON.stringify(x)) as T;
const events = (name: Name): GameEvent[] => (JSON.parse(readFileSync(fixtureFile(name), 'utf8')) as FixtureGame).events;
const hasKey = (x: unknown, key: string): boolean => {
  if (Array.isArray(x)) return x.some((y) => hasKey(y, key));
  if (x && typeof x === 'object') return Object.entries(x).some(([k, v]) => k === key || hasKey(v, key));
  return false;
};
const items = (v: Recapped) => (v.recap?.rounds ?? []).flatMap((r) => r.items);
const night = (v: Recapped, n: number) => (v.recap?.rounds ?? []).find((r) => r.phase === 'night' && r.n === n)?.items ?? [];

/** The log with God's reveal appended through decide. */
function withReveal(all: GameEvent[]): GameEvent[] {
  const state = fold(all);
  const r = decide(state, cmd('revealRecap', {}), env());
  if (!r.ok) throw new Error(`revealRecap refused: ${JSON.stringify(r.refused)}`);
  return [...all, ...r.events];
}

/** The ended game, before and after the reveal, with its recap in the context. */
function both(all: GameEvent[]): { before: Game; after: Game; ctx: ViewCtx } {
  const before = fold(all);
  if (!before?.ended) throw new Error('not ended');
  const after = fold(withReveal(all)) as Game;
  return { before, after, ctx: { ...base, recap: recap(all) } };
}

const godRecapOf = (state: Game, ctx: ViewCtx) => json<GodView>(viewFor(state, { kind: 'god' }, ctx)).recap;

/** Runs `check` on every audience view of every prefix before the end, the end and the revealed end. */
function everyPrefix(audience: 'player' | 'public'): { problems: string[]; checked: number } {
  const problems: string[] = [];
  let checked = 0;
  for (const name of ['end', 'endRecap', 'endLong'] as const) {
    const all = events(name);
    const full: ViewCtx = { ...base, recap: recap(all) };
    const endAt = all.findIndex((e) => e.type === 'GameEnded');
    const states: { label: string; state: Game; mode: 'none' | 'room' | 'full' }[] = [];
    for (let k = 1; k <= endAt; k++) states.push({ label: `${name}@${k}`, state: fold(all.slice(0, k)) as Game, mode: 'none' });
    const { before, after } = both(all);
    states.push({ label: `${name} ended`, state: before, mode: 'room' }, { label: `${name} revealed`, state: after, mode: 'full' });
    const room = json(roomRecap(recap(all)));
    for (const { label, state, mode } of states) {
      const god = godRecapOf(state, full);
      const viewers = audience === 'public' ? [null] : state.players.map((p) => p.id);
      for (const id of viewers) {
        const v = json<Recapped & Record<string, unknown>>(viewFor(state, id === null ? { kind: 'public' } : { kind: 'player', playerId: id }, full));
        checked += 1;
        const who = `${label} ${id ?? 'public'}`;
        if (mode === 'none' && hasKey(v, 'recap')) problems.push(`${who}: recap key before the end`);
        if (mode === 'room' && JSON.stringify(v.recap) !== JSON.stringify(room)) problems.push(`${who}: not the room recap before the reveal`);
        if (mode === 'full' && (!god || JSON.stringify(v.recap) !== JSON.stringify(god))) problems.push(`${who}: not God's recap after the reveal`);
        if (hasKey(v, 'revealed')) problems.push(`${who}: a revealed key reached the view`);
        for (const l of leaks(v, state, id)) problems.push(`${who}: ${l}`);
      }
      if (audience === 'player' && mode === 'none') {
        const unjoined = json(viewFor(state, { kind: 'player', playerId: null }, full));
        if (hasKey(unjoined, 'recap')) problems.push(`${label} unjoined: recap key`);
      }
    }
  }
  return { problems, checked };
}

test('[SECRECY:player] on every prefix of end, endRecap and endLong, and each ended one plus the reveal: no recap key without GameEnded even with the whole game\'s ctx.recap, exactly roomRecap before the reveal, exactly God\'s recap after it, and leaks() is empty', () => {
  const { problems, checked } = everyPrefix('player');
  expect(problems).toEqual([]);
  expect(checked).toBeGreaterThan(5000);
});

test('[SECRECY:public] on every prefix of end, endRecap and endLong, and each ended one plus the reveal: no recap key without GameEnded even with the whole game\'s ctx.recap, exactly roomRecap before the reveal, exactly God\'s recap after it, and leaks() is empty', () => {
  const { problems, checked } = everyPrefix('public');
  expect(problems).toEqual([]);
  expect(checked).toBeGreaterThan(600);
});

test('[R19] before the reveal night 7 of endRecap has no Dizziness act and no act of the dizzy Detective for a phone or the laptop; after it both have the pick and the void ask', () => {
  const { before, after, ctx } = both(events('endRecap'));
  for (const audience of [{ kind: 'public' as const }, { kind: 'player' as const, playerId: 'p5' }, { kind: 'player' as const, playerId: 'p6' }]) {
    const pre = json<Recapped>(viewFor(before, audience, ctx));
    expect(night(pre, 7).filter((i) => i.act === 'dizziness')).toEqual([]);
    expect(night(pre, 7).filter((i) => i.kind === 'act' && i.by === 'p6')).toEqual([]);
    const post = json<Recapped>(viewFor(after, audience, ctx));
    expect(night(post, 7)).toContainEqual({ kind: 'act', act: 'dizziness', by: 'p8', target: 'p6' });
    expect(night(post, 7).filter((i) => i.kind === 'act' && i.by === 'p6')).toEqual([expect.objectContaining({ act: 'ask', by: 'p6', void: true })]);
  }
});

test('[R16] before the reveal a phone and the laptop see every drawn card with its open choice and no Dizziness pick', () => {
  const { before, ctx } = both(events('endRecap'));
  const godCards = items(json<Recapped>(viewFor(before, { kind: 'god' }, ctx))).filter((i) => i.kind === 'card');
  expect(godCards.map((c) => c.card)).toEqual(['greenPath', 'insomnia', 'redCarpet', 'beautifulMind', 'dizziness', 'finalShot']);
  // Green Path and Red Carpet carry their open choice.
  expect(godCards.filter((c) => c.card === 'greenPath' || c.card === 'redCarpet').every((c) => typeof c.target === 'string')).toBe(true);
  for (const audience of [{ kind: 'public' as const }, { kind: 'player' as const, playerId: 'p1' }, { kind: 'player' as const, playerId: 'p8' }]) {
    const list = items(json<Recapped>(viewFor(before, audience, ctx)));
    expect(list.filter((i) => i.kind === 'card')).toEqual(godCards);
    expect(list.filter((i) => i.act === 'dizziness')).toEqual([]);
  }
});

/** ALL with Dizziness: p14 draws it on day 1 and makes the Mayor (p13) dizzy; on day 2 his cancel has no effect; the
 * mafia then leave the table and God ends the game. */
function dizzyMayorGame(): G {
  let m = fullNight(publish(draw(outByVote(cast(ALL, { cards: ['dizziness'] }), 'p14'))), { card: 'p13' });
  m = toDefense(m, ['p15', 'p16']);
  m = more(m, [cmd('callMayor', { choice: 'cancel' })]);
  const mafia = ['p1', 'p2', 'p3', 'p4', 'p5'].filter((id) => m.state.players.find((p) => p.id === id)?.alive);
  return more(m, [...mafia.map((playerId) => cmd('eliminate', { playerId, cause: 'other' as const })), cmd('endGame', {})]);
}

test('[R34] the reveal changes God\'s view only in game.ended.revealed, and a dizzy Mayor\'s void cancel and every pass reach a phone and the laptop only after it', () => {
  for (const name of ['end', 'endRecap', 'endLong'] as const) {
    const { before, after, ctx } = both(events(name));
    const pre = json<GodView & { game: Game }>(viewFor(before, { kind: 'god' }, ctx));
    const post = json<GodView & { game: Game }>(viewFor(after, { kind: 'god' }, ctx));
    expect(post.game.ended).toEqual({ winner: 'citizen', revealed: true });
    expect({ ...post, game: { ...post.game, ended: pre.game.ended, seq: pre.game.seq } }).toEqual(pre);
  }
  // The dizzy Mayor's cancel.
  const g = dizzyMayorGame();
  expect(g.state.ended).toBeDefined();
  const { before, after, ctx } = both(g.events);
  const voidCancel = { kind: 'mayorCall', pick: 'cancel', void: true };
  expect(items(json<Recapped>(viewFor(before, { kind: 'god' }, ctx)))).toContainEqual(voidCancel);
  for (const audience of [{ kind: 'public' as const }, { kind: 'player' as const, playerId: 'p13' }, { kind: 'player' as const, playerId: 'p6' }]) {
    expect(items(json<Recapped>(viewFor(before, audience, ctx))).filter((i) => i.kind === 'mayorCall')).toEqual([]);
    expect(items(json<Recapped>(viewFor(after, audience, ctx))).filter((i) => i.kind === 'mayorCall')).toEqual([voidCancel]);
  }
  // endRecap's passes on days 2 and 6.
  const e = both(events('endRecap'));
  const passes = (v: Recapped) => (v.recap?.rounds ?? []).flatMap((r) => r.items.filter((i) => i.kind === 'mayorCall' && i.pick === 'pass').map(() => `${r.phase}${r.n}`));
  expect(passes(json<Recapped>(viewFor(e.before, { kind: 'god' }, e.ctx)))).toEqual(['day2', 'day6']);
  for (const audience of [{ kind: 'public' as const }, { kind: 'player' as const, playerId: 'p9' }]) {
    expect(passes(json<Recapped>(viewFor(e.before, audience, e.ctx)))).toEqual([]);
    expect(passes(json<Recapped>(viewFor(e.after, audience, e.ctx)))).toEqual(['day2', 'day6']);
  }
});

test('[R19] recapRows gives a room row the no-effect note when its item is void and never otherwise', () => {
  const roster: RosterEntry[] = [
    { id: 'p6', name: 'Dara', avatar: null, seat: 6, alive: true, publicRole: 'detective' },
    { id: 'p8', name: 'Sima', avatar: null, seat: 8, alive: true, publicRole: 'dieHard' },
    { id: 'p9', name: 'Kian', avatar: null, seat: 9, alive: true, publicRole: 'mayor' },
    { id: 'p1', name: 'Nima', avatar: null, seat: 1, alive: false, publicRole: 'godfather' },
  ];
  const round: RecapRoundView = {
    phase: 'night',
    n: 7,
    items: [
      { kind: 'act', act: 'dizziness', by: 'p8', target: 'p6' },
      { kind: 'act', act: 'ask', by: 'p6', target: 'p1', answer: 'citizen', void: true },
      { kind: 'act', act: 'ask', by: 'p6', target: 'p1', answer: 'mafia' },
      { kind: 'mayorCall', pick: 'cancel', void: true },
      { kind: 'mayorCall', pick: 'pass' },
    ],
  };
  for (const audience of ['room', 'god'] as const) {
    const rows = recapRows(round, roster, audience);
    expect(rows.map((r) => r.suffix ?? null), audience).toEqual([null, 'recap.void', null, 'recap.noEffect', null]);
  }
});
