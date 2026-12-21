// Fixture games for the screenshot runner and the view tests (D9): one seeded game, cut at seven moments.
// `node tests/fixtures/games/build.ts` writes lobby, dealt, night, morning, day, vote and end .json as
// `{ events, clock, seed }`: `clock` is the server time to start at, `seed` the server's random seed after loading.
import { writeFileSync } from 'node:fs';
import { morningItems, speakingOrder, thresholds, type GameEvent, type RoleId, type Settings } from '../../../src/engine/index.ts';
import { at } from '../day.ts';
import { cmd, dealtGame, env, lobby, more, pid, seatedGame, T0 } from '../engine.ts';
import { BASE, confirm, night, who, type G } from '../night.ts';

export const FIXTURE_NAMES = ['lobby', 'dealt', 'night', 'morning', 'day', 'vote', 'end'] as const;
export type FixtureName = (typeof FIXTURE_NAMES)[number];
/** God-console moments (S9), kept apart from S8's seven. */
export const S9_FIXTURES = ['lobbyOpen', 'introManual'] as const;
export type S9FixtureName = (typeof S9_FIXTURES)[number];
/** Phone moments (S10). */
export const S10_FIXTURES = ['dealtManual'] as const;
export type S10FixtureName = (typeof S10_FIXTURES)[number];
/** Night and morning moments (S11). */
export const S11_FIXTURES = ['nightTwelve', 'nightCard', 'dayInsomnia', 'dealtManualFull'] as const;
export type S11FixtureName = (typeof S11_FIXTURES)[number];
/** Day and lobby moments (S13). */
export const S13_FIXTURES = ['lobbyAvatars', 'dayTen'] as const;
export type S13FixtureName = (typeof S13_FIXTURES)[number];
/** Day moments (S14). */
export const S14_FIXTURES = ['dayTimer'] as const;
export type S14FixtureName = (typeof S14_FIXTURES)[number];
export type FixtureGame = { events: GameEvent[]; clock: number; seed: number };

/** The seed of the deal, and of the server's random source after loading. */
export const FIXTURE_SEED = 7;
/** Ten seconds after the fixture's events (which all happen at T0). */
export const FIXTURE_CLOCK = T0 + 10_000;

const SETTINGS: Partial<Settings> = {
  roleList: BASE.filter((r) => r !== 'simpleCitizen'),
  cards: ['greenPath', 'beautifulMind', 'dizziness'],
};

/** Command ids renumbered in order of first use, so the output does not depend on earlier fixture calls. */
function renumber(events: GameEvent[]): GameEvent[] {
  const ids = new Map<string, string>();
  return events.map((e) => {
    if (!ids.has(e.commandId)) ids.set(e.commandId, `f${ids.size + 1}`);
    return { ...e, commandId: ids.get(e.commandId) as string };
  });
}

export function buildFixtureGames(): Record<FixtureName, FixtureGame> {
  // Lobby: ten players seated, the setup confirmed.
  const lobbyG = seatedGame(10, SETTINGS);
  // Dealt automatically with the fixture seed.
  const dealtG = more(lobbyG, [cmd('deal', {})], env(FIXTURE_SEED));
  // The introduction night, then day 1 from seat 1.
  let g: G = more(dealtG, [cmd('startNight', {})]);
  const intro = g.state.night?.steps.length ?? 0;
  g = more(g, [...Array.from({ length: intro }, () => cmd('advanceStep', {})), cmd('startDay', { startSeat: 1 })]);
  // Night 1: the mafia shoot a Simple citizen, the Psychiatrist silences the other, the Die-hard asks an inquiry.
  const shot = who(g, 'simpleCitizen', 0);
  const inputs = { mafia: shot, psychiatrist: who(g, 'simpleCitizen', 1), dieHard: 'use' as const };
  const nightG = night(g, { mafia: shot }, 'doctor');
  // Morning: the end of night and the dead published.
  const confirmed = confirm(night(g, inputs));
  const morningG = more(confirmed, [cmd('publishMorningItem', { item: 'end' }), cmd('publishMorningItem', { item: 'dead' })]);
  // Day 2: every item published, the first speaker's turn running.
  const rest = morningItems(confirmed.state)
    .map((m) => m.item)
    .filter((i) => i !== 'end' && i !== 'dead');
  let dayG = more(morningG, [...rest.map((item) => cmd('publishMorningItem', { item })), cmd('startDay', { startSeat: 1 })]);
  dayG = more(dayG, [cmd('startSpeaker', { playerId: speakingOrder(dayG.state)[0] })]);
  // The accusation vote open with counts entered (not posted).
  const accused = speakingOrder(dayG.state)[1];
  const voteG = more(dayG, [cmd('openVote', { kind: 'accusation' }), cmd('setVoteCounts', { counts: { [accused]: 3 } })]);
  // End: every mafia player leaves the table, God taps End game (citizens win).
  const mafia = dayG.state.players.filter((p) => ['godfather', 'drLecter', 'simpleMafia'].includes(p.role ?? '')).map((p) => p.id);
  const endG = more(dayG, [...mafia.map((playerId) => cmd('eliminate', { playerId, cause: 'other' })), cmd('endGame', {})]);

  const out = (x: G): FixtureGame => ({ events: renumber(x.events), clock: FIXTURE_CLOCK, seed: FIXTURE_SEED });
  return {
    lobby: out(lobbyG),
    dealt: out(dealtG),
    night: out(nightG),
    morning: out(morningG),
    day: out(dayG),
    vote: out(voteG),
    end: out(endG),
  };
}

export function buildS9FixtureGames(): Record<S9FixtureName, FixtureGame> {
  // Lobby: twelve players, seven seated, the setup not confirmed.
  const open = lobby(12);
  const openG = more(open, [cmd('setSeats', { order: open.state.players.slice(0, 7).map((p) => p.id) })]);
  // Manual dealing: the introduction night at the mafia step, three of four mafia registered.
  const introG = more(seatedGame(12, { dealing: 'manual' }), [
    cmd('deal', {}),
    cmd('startNight', {}),
    ...[2, 5, 9].map((i) => cmd('registerRole', { playerId: pid(i), roleId: 'simpleMafia' as const })),
  ]);
  const out = (x: G): FixtureGame => ({ events: renumber(x.events), clock: FIXTURE_CLOCK, seed: FIXTURE_SEED });
  return { lobbyOpen: out(openG), introManual: out(introG) };
}

export function buildS10FixtureGames(): Record<S10FixtureName, FixtureGame> {
  // Paper cards dealt, no role registered yet.
  const g = more(seatedGame(12, { dealing: 'manual' }), [cmd('deal', {})]);
  return { dealtManual: { events: renumber(g.events), clock: FIXTURE_CLOCK, seed: FIXTURE_SEED } };
}

/** Twelve players, one of each S11 night role and two Simple citizens. */
const TWELVE: RoleId[] = ['godfather', 'drLecter', 'joker', 'simpleMafia', 'doctor', 'detective', 'professional', 'dieHard', 'psychiatrist', 'seller'];

/** The day's votes put one player out, and he draws the card. */
function voteOut(start: G, drawer: string): G {
  let g = start;
  for (const kind of ['accusation', 'elimination'] as const) {
    g = more(g, [cmd('openVote', { kind })]);
    g = more(g, [cmd('setVoteCounts', { counts: { [drawer]: Math.max(1, thresholds(g.state)[kind]) } })]);
    g = more(g, [cmd('applyVote', {})]);
  }
  return more(g, [cmd('drawCard', { playerId: drawer })]);
}

export function buildS11FixtureGames(): Record<S11FixtureName, FixtureGame> {
  const out = (x: G): FixtureGame => ({ events: renumber(x.events), clock: FIXTURE_CLOCK, seed: FIXTURE_SEED });
  // Automatic dealing, night 1, step 0.
  const twelve = more(dealtGame(12, { roleList: TWELVE, firstNight: 'full' }, FIXTURE_SEED), [cmd('startNight', {})]);
  // A Final Shot night: the drawer's step.
  let day: G = more(dealtGame(10, { ...SETTINGS, cards: ['finalShot'] }, FIXTURE_SEED), [cmd('startNight', {})]);
  day = more(walk(day), [cmd('startDay', { startSeat: 1 })]);
  const card = more(voteOut(day, who(day, 'simpleCitizen', 0)), [cmd('callNight', {})]);
  // Day 2 with Insomnia published: the next call has no night.
  // Day 1 ends without a card; night 1 is walked empty, then the card is drawn on day 2.
  let dayTwo: G = more(dealtGame(10, { ...SETTINGS, cards: ['insomnia'] }, FIXTURE_SEED), [cmd('startNight', {})]);
  dayTwo = more(walk(dayTwo), [cmd('startDay', { startSeat: 1 }), cmd('callNight', {})]);
  dayTwo = more(confirm(walk(dayTwo)), [cmd('startDay', { startSeat: 1 })]);
  dayTwo = voteOut(dayTwo, who(dayTwo, 'simpleCitizen', 0));
  dayTwo = more(dayTwo, [cmd('publishCard', {})]);
  // Paper cards, a full first night: the registration steps come first.
  const paper = more(seatedGame(12, { dealing: 'manual', firstNight: 'full' }), [cmd('deal', {}), cmd('startNight', {})]);
  return { nightTwelve: out(twelve), nightCard: out(card), dayInsomnia: out(dayTwo), dealtManualFull: out(paper) };
}

/** The ten portrait avatars (S12), then one drawn avatar and one player without. */
/** Avatars by seat order so that a portrait matches the name: the names alternate woman, man (see `NAMES`). */
const MATCHED = ['laugher', 'gasper', 'winker', 'smirker', 'braid', 'hushed', 'grandma', 'grumpy', 'cat', 'moustache', null, 'sideeye'].map((a) => (a ? `set:${a}` : null));

/** Day 2 of ten: the Mayor and the Psychiatrist, Dizziness drawn on day 1 (Beautiful Mind left in the deck), one
 * Simple citizen dizzy and another silenced. */
function dayTenGame(publish = false): G {
  const roleList: RoleId[] = ['godfather', 'drLecter', 'simpleMafia', 'doctor', 'detective', 'mayor', 'psychiatrist'];
  const settings = { roleList, cards: ['dizziness', 'beautifulMind'] as Settings['cards'] };
  let seed = 1;
  while (dealtGame(10, settings, seed).state.deck[0] !== 'dizziness') seed += 1;
  let g: G = more(dealtGame(10, settings, seed), [...MATCHED.slice(0, 10).map((avatar, i) => cmd('changeAvatar', { playerId: pid(i), avatar })), cmd('startNight', {})]);
  g = more(walk(g), [cmd('startDay', { startSeat: 1 })]);
  g = voteOut(g, who(g, 'simpleCitizen', 0));
  const confirmed = confirm(night(g, { card: who(g, 'simpleCitizen', 1), psychiatrist: who(g, 'simpleCitizen', 2) }));
  // S14: God has published every morning item before the day (the silenced player's phone knows).
  const items = publish ? morningItems(confirmed.state).map((m) => cmd('publishMorningItem', { item: m.item })) : [];
  g = more(confirmed, [...items, cmd('startDay', { startSeat: 1 })]);
  return g;
}

export function buildS13FixtureGames(): Record<S13FixtureName, FixtureGame> {
  const out = (x: G): FixtureGame => ({ events: renumber(x.events), clock: FIXTURE_CLOCK, seed: FIXTURE_SEED });
  // A lobby of twelve: ten portraits, one drawn avatar, one player with none; four hold a phone.
  const base = lobby(12);
  const lobbyG = more(base, MATCHED.map((avatar, i) => cmd('changeAvatar', { playerId: pid(i), avatar })));
  return { lobbyAvatars: out(lobbyG), dayTen: out(dayTenGame()) };
}

/** Day moments (S14): dayTen's day with p3's long turn paused when 11 000 ms are left (a paused timer needs no clock). */
export function buildS14FixtureGames(): Record<S14FixtureName, FixtureGame> {
  const out = (x: G): FixtureGame => ({ events: renumber(x.events), clock: FIXTURE_CLOCK, seed: FIXTURE_SEED });
  const g = dayTenGame(true);
  if (!speakingOrder(g.state).includes('p3')) throw new Error('dayTimer: p3 is not a speaker on dayTen');
  const long = g.state.settings.timersSec.long * 1000;
  const started = at(g, 0, [cmd('startSpeaker', { playerId: 'p3' })]);
  return { dayTimer: out(at(started, long - 11_000, [cmd('pauseTimer', {})])) };
}

/** Walks the current night's remaining steps without any input. */
function walk(g: G): G {
  const n = g.state.night?.steps.length ?? 0;
  return more(g, Array.from({ length: n }, () => cmd('advanceStep', {})));
}

export const fixtureFile = (name: FixtureName | S9FixtureName | S10FixtureName | S11FixtureName | S13FixtureName | S14FixtureName) => new URL(`./${name}.json`, import.meta.url);

if (import.meta.url === `file://${process.argv[1]}`) {
  const games = buildFixtureGames();
  for (const name of FIXTURE_NAMES) writeFileSync(fixtureFile(name), `${JSON.stringify(games[name], null, 1)}\n`);
  const s9 = buildS9FixtureGames();
  for (const name of S9_FIXTURES) writeFileSync(fixtureFile(name), `${JSON.stringify(s9[name], null, 1)}\n`);
  const s10 = buildS10FixtureGames();
  for (const name of S10_FIXTURES) writeFileSync(fixtureFile(name), `${JSON.stringify(s10[name], null, 1)}\n`);
  const s11 = buildS11FixtureGames();
  for (const name of S11_FIXTURES) writeFileSync(fixtureFile(name), `${JSON.stringify(s11[name], null, 1)}\n`);
  const s13 = buildS13FixtureGames();
  for (const name of S13_FIXTURES) writeFileSync(fixtureFile(name), `${JSON.stringify(s13[name], null, 1)}\n`);
  const s14 = buildS14FixtureGames();
  for (const name of S14_FIXTURES) writeFileSync(fixtureFile(name), `${JSON.stringify(s14[name], null, 1)}\n`);
}
