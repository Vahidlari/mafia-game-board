// Fixture games for the screenshot runner and the view tests (D9): one seeded game, cut at seven moments.
// `node tests/fixtures/games/build.ts` writes lobby, dealt, night, morning, day, vote and end .json as
// `{ events, clock, seed }`: `clock` is the server time to start at, `seed` the server's random seed after loading.
import { writeFileSync } from 'node:fs';
import { fold, morningItems, roleOf, speakingOrder, thresholds, type GameEvent, type RoleId, type Settings } from '../../../src/engine/index.ts';
import { recap } from '../../../src/engine/recap.ts';
import { at } from '../day.ts';
import { cmd, dealtGame, env, lobby, more, pid, seatedGame, T0 } from '../engine.ts';
import { draw, finishCard, outByVote, passNight } from '../cards.ts';
import { BASE, cast, confirm, night, who, type G } from '../night.ts';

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
/** Paper last-move cards (S25): a player is out and God is about to record his card. */
export const S25_FIXTURES = ['cardPick', 'cardPickLeft'] as const;
export type S25FixtureName = (typeof S25_FIXTURES)[number];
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

/** Recap moments (S17): a 12-player game with every special role and card, and a 20-player game of seven days. */
export const S17_FIXTURES = ['endRecap', 'endLong'] as const;
export type S17FixtureName = (typeof S17_FIXTURES)[number];

/** Every special role on 12 seats: p1 Godfather, p2 Dr. Lecter, p3 Joker, p4 Bodyguard, p5 Doctor, p6 Detective,
 * p7 Professional, p8 Die-hard, p9 Mayor, p10 Psychiatrist, p11 Seller, p12 Sleepwalker. No seat is left for the two
 * Simple roles. */
export const RECAP_ROLES: RoleId[] = ['godfather', 'drLecter', 'joker', 'bodyguard', 'doctor', 'detective', 'professional', 'dieHard', 'mayor', 'psychiatrist', 'seller', 'sleepwalker'];
/** The deck order endRecap needs: one card per draw day, in this order. */
const RECAP_DECK: Settings['cards'] = ['greenPath', 'insomnia', 'redCarpet', 'beautifulMind', 'dizziness', 'finalShot'];

/** `roles[i]` on seat i + 1, dealt manually with the first seed that shuffles the deck as `deck`, registered on the
 * introduction night, day 1 started from seat 1. */
function castWithDeck(roles: RoleId[], deck: Settings['cards']): G {
  const roleList = roles.filter((r) => r !== 'simpleCitizen');
  const settings: Partial<Settings> = { dealing: 'manual', roleList, cards: [...deck].sort() };
  let seed = 1;
  while (dealtGame(roles.length, settings, seed).state.deck.join() !== deck.join()) {
    seed += 1;
    if (seed > 50_000) throw new Error('no seed gives the deck order');
  }
  let g: G = more(dealtGame(roles.length, settings, seed), [cmd('startNight', {})]);
  g = more(
    g,
    roles.flatMap((r, i) => (r === 'simpleCitizen' ? [] : [cmd('registerRole', { playerId: pid(i), roleId: r })])),
  );
  return more(walk(g), [cmd('startDay', { startSeat: 1 })]);
}

/** Inputs by slot for the current night, walked and confirmed; the morning published and the next day started
 * unless `stay`. */
function playNight(g: G, inputs: Partial<Record<RoleId | 'mafia' | 'card', string | null | 'use'>>, stay = false): G {
  let s = g;
  const steps = s.state.night?.steps ?? [];
  steps.forEach((step, i) => {
    const slot = step.kind === 'mafia' || step.kind === 'card' ? step.kind : step.kind === 'role' ? step.roleId : null;
    const x = slot ? inputs[slot as RoleId | 'mafia' | 'card'] : undefined;
    const cmds = [];
    if (slot && x !== undefined) {
      const choice = x === 'use' ? { target: null, option: 'use' } : { target: x };
      cmds.push(cmd('setNightInput', { step: `${i}:${slot}`, choice }));
    }
    cmds.push(cmd('advanceStep', {}));
    s = more(s, cmds);
  });
  s = more(s, [cmd('confirmNight', {})]);
  if (stay) return s;
  const items = morningItems(s.state).map((m) => cmd('publishMorningItem', { item: m.item }));
  return more(s, [...items, cmd('startDay', { startSeat: 1 })]);
}

/** The day's votes: these players to defense (each at the threshold), then the Mayor's call if due. */
function sendToDefense(g: G, ids: string[], mayor?: 'pass' | 'cancel'): G {
  let s = more(g, [cmd('openVote', { kind: 'accusation' })]);
  const need = thresholds(s.state).accusation;
  s = more(s, [cmd('setVoteCounts', { counts: Object.fromEntries(ids.map((id) => [id, need])) }), cmd('applyVote', {})]);
  if (mayor) s = more(s, [cmd('callMayor', { choice: mayor })]);
  return s;
}

/** The elimination vote with these counts. */
const eliminationVote = (g: G, counts: Record<string, number>): G =>
  more(g, [cmd('openVote', { kind: 'elimination' }), cmd('setVoteCounts', { counts }), cmd('applyVote', {})]);

/** One player alone in defense and voted out. */
function voteOutAlone(g: G, id: string): G {
  const s = sendToDefense(g, [id]);
  return eliminationVote(s, { [id]: Math.max(1, thresholds(s.state).elimination) });
}

function buildEndRecap(): G {
  let g = castWithDeck(RECAP_ROLES, RECAP_DECK);
  // Day 1: a challenge before the first speaker, then one between two turns (p1 spoke, God ended his turn).
  g = more(g, [
    cmd('startChallenge', { playerId: 'p3' }),
    cmd('timerElapsed', {}),
    cmd('startSpeaker', { playerId: 'p1' }),
    cmd('timerElapsed', {}),
    cmd('startChallenge', { playerId: 'p5' }),
    cmd('timerElapsed', {}),
  ]);
  // The Bodyguard is voted out and draws Green Path for the Detective.
  g = voteOutAlone(g, 'p4');
  g = more(g, [cmd('drawCard', { playerId: 'p4', card: 'greenPath' }), cmd('setCardChoice', { choice: { target: 'p6' } }), cmd('publishCard', {}), cmd('callNight', {})]);
  // Night 1: the Doctor saves the mafia's target, Dr. Lecter saves himself from the Professional, the Joker marks
  // himself, the Detective asks about the Godfather, the Psychiatrist silences the Professional, the Seller buys
  // Dr. Lecter, the Die-hard asks an inquiry.
  g = playNight(g, { mafia: 'p10', drLecter: 'p2', joker: 'p3', psychiatrist: 'p7', seller: 'p2', doctor: 'p10', detective: 'p1', professional: 'p2', dieHard: 'use' });
  // Day 2: Joker and Psychiatrist to defense, the Mayor passes, a tie, the paper lottery puts the Psychiatrist out;
  // he draws Insomnia.
  g = sendToDefense(g, ['p3', 'p10'], 'pass');
  g = eliminationVote(g, { p3: 3, p10: 3 });
  g = more(g, [cmd('pickLottery', { playerId: 'p10' }), cmd('drawCard', { playerId: 'p10', card: 'insomnia' }), cmd('publishCard', {}), cmd('callNight', {})]);
  // Night 2 is the Insomnia night; day 3: the Mayor cancels the vote.
  g = more(g, [cmd('startDay', { startSeat: 1 })]);
  g = sendToDefense(g, ['p6', 'p11'], 'cancel');
  g = more(g, [cmd('callNight', {})]);
  // Night 3: the Sleepwalker sacrifices himself; the mafia's shot is void.
  g = playNight(g, { sleepwalker: 'use', mafia: 'p5', doctor: 'p6', detective: 'p3' });
  // Day 4: the Detective stays.
  g = sendToDefense(g, ['p6']);
  g = eliminationVote(g, { p6: 0 });
  g = more(g, [cmd('callNight', {})]);
  // Night 4: the Die-hard's shield holds, the Joker marks the Doctor, the Professional shoots the Mayor and dies.
  g = playNight(g, { mafia: 'p8', joker: 'p5', doctor: 'p6', detective: 'p2', professional: 'p9' });
  // Day 5: the Joker is voted out and draws Red Carpet for the Godfather.
  g = voteOutAlone(g, 'p3');
  g = more(g, [cmd('drawCard', { playerId: 'p3', card: 'redCarpet' }), cmd('setCardChoice', { choice: { target: 'p1' } }), cmd('publishCard', {}), cmd('callNight', {})]);
  // Night 5: the Doctor saves himself, the Die-hard asks his second inquiry.
  g = playNight(g, { mafia: 'p5', doctor: 'p5', detective: 'p1', dieHard: 'use' });
  // Day 6: the Godfather (Red Carpet) and the Seller in defense; the spent Mayor passes; the Seller is voted out, draws
  // Beautiful Mind, names the Detective right and returns.
  g = sendToDefense(g, ['p11'], 'pass');
  g = eliminationVote(g, { p11: 3, p1: 1 });
  g = more(g, [cmd('drawCard', { playerId: 'p11', card: 'beautifulMind' }), cmd('setCardChoice', { choice: { target: 'p6', role: 'detective' } }), cmd('publishCard', {}), cmd('callNight', {})]);
  // Night 6: the Mayor is shot.
  g = playNight(g, { mafia: 'p9', doctor: 'p8', detective: 'p2' });
  // Day 7: the Die-hard is voted out and draws Dizziness.
  g = voteOutAlone(g, 'p8');
  g = more(g, [cmd('drawCard', { playerId: 'p8', card: 'dizziness' }), cmd('publishCard', {}), cmd('callNight', {})]);
  // Night 7: the drawer makes the Detective dizzy; his question has no effect; the Doctor saves the Seller.
  g = playNight(g, { card: 'p6', mafia: 'p11', doctor: 'p11', detective: 'p1' });
  // Day 8: Dr. Lecter alone in defense leaves the table during the vote: nobody is eliminated.
  g = sendToDefense(g, ['p2']);
  g = more(g, [cmd('openVote', { kind: 'elimination' }), cmd('eliminate', { playerId: 'p2', cause: 'other' }), cmd('applyVote', {}), cmd('callNight', {})]);
  // Night 8: no shot.
  g = playNight(g, { doctor: 'p6', detective: 'p1' });
  // Day 9: the Seller is voted out and draws the Final Shot.
  g = voteOutAlone(g, 'p11');
  g = more(g, [cmd('drawCard', { playerId: 'p11', card: 'finalShot' }), cmd('publishCard', {}), cmd('callNight', {})]);
  // Night 9: the Final Shot kills the Godfather; the citizens win.
  g = playNight(g, { card: 'p1', doctor: 'p6' }, true);
  return more(g, [cmd('endGame', {})]);
}

/** Paper cards, twelve players by seat (TWELVE, then two Simple citizens). `cardPick`: day 1, p4 out, all six cards to
 * pick from. `cardPickLeft`: Final Shot switched off, Green Path recorded on day 1, day 2, p12 out, four cards left. */
export function buildS25FixtureGames(): Record<S25FixtureName, FixtureGame> {
  const out = (x: G): FixtureGame => ({ events: renumber(x.events), clock: FIXTURE_CLOCK, seed: FIXTURE_SEED });
  const seats: RoleId[] = [...TWELVE, 'simpleCitizen', 'simpleCitizen'];
  const six: Settings['cards'] = ['greenPath', 'redCarpet', 'beautifulMind', 'insomnia', 'dizziness', 'finalShot'];
  const pick = outByVote(cast(seats, { cards: six }), 'p4');
  const dayOne = finishCard(draw(outByVote(cast(seats, { cards: six.filter((c) => c !== 'finalShot') }), 'p4'), 'greenPath'));
  const left = outByVote(passNight(dayOne, { mafia: null }), 'p12');
  return { cardPick: out(pick), cardPickLeft: out(left) };
}

/** Twenty players, seven days: every living player takes a challenge each day; mafia shots each night. */
function buildEndLong(): G {
  const roleList: RoleId[] = ['godfather', 'drLecter', 'simpleMafia', 'simpleMafia', 'doctor', 'detective', 'professional', 'psychiatrist'];
  let g: G = more(dealtGame(20, { roleList, cards: [] }, FIXTURE_SEED), [cmd('startNight', {})]);
  g = more(walk(g), [cmd('startDay', { startSeat: 1 })]);
  const side = (id: string) => (['godfather', 'drLecter', 'simpleMafia'].includes(g.state.players.find((p) => p.id === id)?.role ?? '') ? 'mafia' : 'citizen');
  const living = () => g.state.seats.filter((id) => g.state.players.find((p) => p.id === id)?.alive);
  const holder = (role: RoleId) => g.state.players.find((p) => p.role === role && p.alive)?.id ?? null;
  for (let day = 1; day <= 7; day++) {
    for (const id of living()) g = more(g, [cmd('startChallenge', { playerId: id }), cmd('timerElapsed', {})]);
    // Days 1 to 3 put a citizen out, days 4 to 7 a mafia player.
    const pick = living().find((id) => (day <= 3 ? side(id) === 'citizen' && id !== holder('doctor') && id !== holder('detective') : side(id) === 'mafia'));
    if (!pick) throw new Error(`endLong: nobody to put out on day ${day}`);
    g = voteOutAlone(g, pick);
    if (day === 7) break;
    g = more(g, [cmd('callNight', {})]);
    const target = living().filter((id) => side(id) === 'citizen' && id !== holder('doctor') && id !== holder('detective'))[0];
    const mafiaLeft = living().filter((id) => side(id) === 'mafia');
    g = playNight(g, { mafia: target, doctor: mafiaLeft[0] ?? null, detective: mafiaLeft[0] ?? null });
  }
  return more(g, [cmd('endGame', {})]);
}

export function buildS17FixtureGames(): Record<S17FixtureName, FixtureGame> {
  const out = (x: G): FixtureGame => ({ events: renumber(x.events), clock: FIXTURE_CLOCK, seed: FIXTURE_SEED });
  return { endRecap: out(buildEndRecap()), endLong: out(buildEndLong()) };
}

/** S17: three finished games for God's history list (endRecap, end and endLong), one per theme, a day apart. */
export const HISTORY_FIXTURES = ['h1', 'h2', 'h3'] as const;
export function buildHistoryFixtures(): Record<(typeof HISTORY_FIXTURES)[number], unknown> {
  const DAY = 86_400_000;
  const make = (gameId: string, theme: 'a' | 'b' | 'c', events: GameEvent[], endedAt: number) => {
    const g = fold(events);
    if (!g?.ended) throw new Error(`${gameId}: the game did not end`);
    const two = (n: number) => String(n).padStart(2, '0');
    const d = new Date(endedAt);
    return {
      format: 1,
      gameId,
      date: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`,
      endedAt,
      theme,
      winner: g.ended.winner,
      players: [...g.players]
        .sort((a, b) => (a.seat ?? Infinity) - (b.seat ?? Infinity))
        .map((p) => ({ id: p.id, profileId: p.profileId, name: p.name, avatar: p.avatar, seat: p.seat, alive: p.alive, role: roleOf(g, p.id) })),
      recap: recap(events),
    };
  };
  const s17 = buildS17FixtureGames();
  const s8 = buildFixtureGames();
  return {
    h1: make('h1', 'c', s17.endRecap.events, T0 - DAY),
    h2: make('h2', 'b', s8.end.events, T0 - 3 * DAY),
    h3: make('h3', 'a', s17.endLong.events, T0 - 9 * DAY),
  };
}
export const historyFixtureFile = (name: (typeof HISTORY_FIXTURES)[number]) => new URL(`./history/${name}.json`, import.meta.url);

export const fixtureFile = (name: FixtureName | S9FixtureName | S10FixtureName | S11FixtureName | S13FixtureName | S14FixtureName | S17FixtureName | S25FixtureName) => new URL(`./${name}.json`, import.meta.url);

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
  const s17 = buildS17FixtureGames();
  for (const name of S17_FIXTURES) writeFileSync(fixtureFile(name), `${JSON.stringify(s17[name], null, 1)}\n`);
  const s25 = buildS25FixtureGames();
  for (const name of S25_FIXTURES) writeFileSync(fixtureFile(name), `${JSON.stringify(s25[name], null, 1)}\n`);
  const history = buildHistoryFixtures();
  for (const name of HISTORY_FIXTURES) writeFileSync(historyFixtureFile(name), `${JSON.stringify(history[name], null, 1)}\n`);
}
