// Fixture games for the screenshot runner and the view tests (D9): one seeded game, cut at seven moments.
// `node tests/fixtures/games/build.ts` writes lobby, dealt, night, morning, day, vote and end .json as
// `{ events, clock, seed }`: `clock` is the server time to start at, `seed` the server's random seed after loading.
import { writeFileSync } from 'node:fs';
import { morningItems, speakingOrder, type GameEvent, type Settings } from '../../../src/engine/index.ts';
import { cmd, env, lobby, more, pid, seatedGame, T0 } from '../engine.ts';
import { BASE, confirm, night, who, type G } from '../night.ts';

export const FIXTURE_NAMES = ['lobby', 'dealt', 'night', 'morning', 'day', 'vote', 'end'] as const;
export type FixtureName = (typeof FIXTURE_NAMES)[number];
/** God-console moments (S9), kept apart from S8's seven. */
export const S9_FIXTURES = ['lobbyOpen', 'introManual'] as const;
export type S9FixtureName = (typeof S9_FIXTURES)[number];
/** Phone moments (S10). */
export const S10_FIXTURES = ['dealtManual'] as const;
export type S10FixtureName = (typeof S10_FIXTURES)[number];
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

export const fixtureFile = (name: FixtureName | S9FixtureName | S10FixtureName) => new URL(`./${name}.json`, import.meta.url);

if (import.meta.url === `file://${process.argv[1]}`) {
  const games = buildFixtureGames();
  for (const name of FIXTURE_NAMES) writeFileSync(fixtureFile(name), `${JSON.stringify(games[name], null, 1)}\n`);
  const s9 = buildS9FixtureGames();
  for (const name of S9_FIXTURES) writeFileSync(fixtureFile(name), `${JSON.stringify(s9[name], null, 1)}\n`);
  const s10 = buildS10FixtureGames();
  for (const name of S10_FIXTURES) writeFileSync(fixtureFile(name), `${JSON.stringify(s10[name], null, 1)}\n`);
}
