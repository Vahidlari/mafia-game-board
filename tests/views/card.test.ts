// S20: the public view carries the last-move card only on the day God published it: by day, from the publish until
// the night starts (also after «شب» is called), and after End game by day. Never on a later day, never at night or in
// the morning, never while today's draw is unpublished. The views are read through `viewFor` only.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { fold, todaysDraw, type CardId, type Game, type GameEvent } from '../../src/engine/index.ts';
import { viewFor, type ViewCtx } from '../../src/views/index.ts';
import { cmd, more } from '../fixtures/engine.ts';
import { leave } from '../fixtures/day.ts';
import { choose, draw, drawnToday, finishCard, outByVote, passNight, publish } from '../fixtures/cards.ts';
import { BASE, cast, confirm, night, toNextNight, type G } from '../fixtures/night.ts';
import { FIXTURE_NAMES, fixtureFile, type FixtureGame } from '../fixtures/games/build.ts';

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

const json = (x: unknown) => JSON.parse(JSON.stringify(x)) as Record<string, unknown>;
const playerView = (s: Game | null, id: string | null) => json(viewFor(s, { kind: 'player', playerId: id }, ctx));
const publicView = (s: Game | null) => json(viewFor(s, { kind: 'public' }, ctx));

/** The day-1 card's target (the choice God entered), read from the state. */
const targetOf = (s: Game, day: number): string | undefined => {
  const m = s.lastMoves.find((x) => x.day === day);
  const c = m?.choice as { target?: string } | undefined;
  return c?.target;
};

/** Day 1: p10 out by vote, card drawn, chosen and published. */
function dayOne(): G {
  return finishCard(outByVote(cast(BASE, { cards: ['greenPath', 'redCarpet'] }), 'p10'));
}

/** Day 2 after a quiet night: one more player out by vote (not the day-1 target), the card drawn but not published. */
function twoDays(): { d1: G; d2: G; day1Card: CardId } {
  const d1 = dayOne();
  const day1Card = drawnToday(d1.state);
  if (!day1Card) throw new Error('no day-1 card');
  const next = passNight(d1);
  const target = targetOf(next.state, 1);
  const out = next.state.players.find((p) => p.alive && p.id !== target && p.id !== 'p10' && p.role !== 'mayor');
  if (!out) throw new Error('nobody to vote out on day 2');
  const d2 = draw(outByVote(next, out.id));
  return { d1, d2, day1Card };
}

test('[S20] God publishes today\'s card: the public view shows it by day, also after the night is called', () => {
  const d1 = dayOne();
  const card = drawnToday(d1.state);
  expect(card).toBeDefined();
  expect(todaysDraw(d1.state)?.published).toBe(true);
  expect(publicView(d1.state).card).toBe(card);
  const phones = ['p10', 'p9'];
  const before = phones.map((id) => JSON.stringify(playerView(d1.state, id).card ?? null));
  expect(before[0]).toBe(JSON.stringify({ card, published: true }));
  expect(before[1]).toBe('null');
  // callNight writes NightCalled (the day's stage `over`) and NightStarted in one tap: the state between the two.
  const n1 = more(d1, [cmd('callNight', {})]);
  const at = n1.events.findIndex((e, i) => i >= d1.events.length && e.type === 'NightCalled');
  expect(at).toBeGreaterThanOrEqual(d1.events.length);
  const called = fold(n1.events.slice(0, at + 1));
  if (!called) throw new Error('no state after NightCalled');
  expect(called.phase).toBe('day');
  expect(called.day?.stage).toBe('over');
  expect(publicView(called).card).toBe(card);
  expect(phones.map((id) => JSON.stringify(playerView(called, id).card ?? null))).toEqual(before);
  expect(n1.state.phase).toBe('night');
  expect('card' in publicView(n1.state)).toBe(false);
});

test('[S20] the next day the public view no longer shows yesterday\'s card, before any draw today', () => {
  const d1 = dayOne();
  expect(publicView(d1.state).card).toBeDefined();
  const d2 = passNight(d1);
  expect(d2.state.phase).toBe('day');
  expect(d2.state.day?.n).toBe(2);
  expect(todaysDraw(d2.state)).toBeUndefined();
  expect('card' in publicView(d2.state)).toBe(false);
});

test('[S20] today\'s draw is not yet published: the public view shows no card, neither today\'s nor yesterday\'s; after publishing it shows today\'s', () => {
  const { d2, day1Card } = twoDays();
  const today = drawnToday(d2.state);
  expect(today).toBeDefined();
  expect(today).not.toBe(day1Card);
  expect(todaysDraw(d2.state)?.published).toBe(false);
  const pv = publicView(d2.state);
  expect('card' in pv).toBe(false);
  const text = JSON.stringify(pv);
  expect(text).not.toContain(String(today));
  expect(text).not.toContain(String(day1Card));
  const offerTarget = d2.state.players.find((p) => p.alive && p.id !== d2.state.day?.eliminated?.playerId)?.id;
  if (!offerTarget) throw new Error('no target');
  const p2 = publish(choose(d2, { target: offerTarget }));
  expect(todaysDraw(p2.state)?.published).toBe(true);
  expect(publicView(p2.state).card).toBe(today);
});

test('[S20] the night and the morning after a published card carry no card', () => {
  const d1 = dayOne();
  expect(publicView(d1.state).card).toBeDefined();
  const n1 = night(d1, {});
  expect(n1.state.phase).toBe('night');
  expect('card' in publicView(n1.state)).toBe(false);
  const m1 = confirm(n1);
  expect(m1.state.phase).toBe('morning');
  expect('card' in publicView(m1.state)).toBe(false);
  const d2 = toNextNight(m1);
  expect(d2.state.phase).toBe('day');
  expect('card' in publicView(d2.state)).toBe(false);
});

test('[S20] after End game on the day of a published card the public view still shows it', () => {
  let g = dayOne();
  const card = drawnToday(g.state);
  // p10 left by vote; the citizens p4..p8 leave too: 3 mafia face 1 citizen.
  for (const id of ['p4', 'p5', 'p6', 'p7', 'p8']) g = leave(g, id);
  expect(g.state.winHint).toBe('mafia');
  const e = more(g, [cmd('endGame', {})]);
  expect(e.state.ended).toBeDefined();
  expect(e.state.phase).toBe('day');
  const pv = publicView(e.state);
  expect(pv.ended).toEqual({ winner: 'mafia' });
  expect(pv.card).toBe(card);
});

/** Every state of every fixture game: the fold of each prefix. */
function prefixStates(name: string, events: GameEvent[]): { name: string; k: number; state: Game }[] {
  const out: { name: string; k: number; state: Game }[] = [];
  for (let k = 1; k <= events.length; k++) {
    const state = fold(events.slice(0, k));
    if (state) out.push({ name, k, state });
  }
  return out;
}

test('[SECRECY:public] in every state the public view holds a card only by day while today\'s draw is published, and never the id of an unpublished draw', () => {
  const states: { name: string; k: number; state: Game }[] = [];
  for (const name of FIXTURE_NAMES) {
    const f = JSON.parse(readFileSync(fixtureFile(name), 'utf8')) as FixtureGame;
    states.push(...prefixStates(name, f.events));
  }
  states.push(...prefixStates('twoDays', twoDays().d2.events));
  expect(states.length).toBeGreaterThan(100);
  const problems: string[] = [];
  let withCard = 0;
  let withUnpublished = 0;
  for (const { name, k, state } of states) {
    const pv = publicView(state);
    const draw = todaysDraw(state);
    const shown = state.phase === 'day' && !!draw?.published;
    if (shown) {
      withCard += 1;
      if (pv.card !== draw?.card) problems.push(`${name}@${k} ${state.phase}: card ${String(pv.card)} != today's ${String(draw?.card)}`);
    } else if ('card' in pv) {
      problems.push(`${name}@${k} ${state.phase} day ${state.day?.n}: card ${String(pv.card)} shown, today's draw ${draw ? `${draw.card} published=${draw.published}` : 'none'}`);
    }
    const text = JSON.stringify(pv);
    for (const m of state.lastMoves) {
      if (m.published) continue;
      withUnpublished += 1;
      if (text.includes(m.card)) problems.push(`${name}@${k}: unpublished draw ${m.card} in the public view`);
    }
  }
  expect(problems).toEqual([]);
  expect(withCard).toBeGreaterThan(0);
  expect(withUnpublished).toBeGreaterThan(0);
});
