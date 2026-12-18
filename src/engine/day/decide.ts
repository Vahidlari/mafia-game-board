// Day and end commands (S6): speakers, challenges, timers, both votes, the Mayor's call, the death lottery,
// eliminations, calling the night and ending the game. Returns event drafts or a refusal; decide.ts adds the
// envelopes. Time comes only through env.now; the lottery's red card through env.random.
import { cardPending } from '../cards/deck.ts';
import { noNightTonight } from '../cards/effects.ts';
import type { Command } from '../commands.ts';
import { DAY_POWER_CAUSE, type Actor, type EventPayloads, type EventType } from '../events.ts';
import { playerById } from '../night/abilities.ts';
import { insomniaNight, nightStarted, type Draft } from '../night/decide.ts';
import type { DayRecord, Game, MayorChoice, Reason } from '../types.ts';
import { mayorCall } from './mayor.ts';
import { dayTiles, defenseOrder, silencedToday } from './order.ts';
import { isPaused, isRunning } from './timer.ts';
import { accusationList, defaultVisibility, voteSheet } from './vote.ts';

type DayEnv = { now: number; random: () => number };

const draft = <T extends EventType>(type: T, payload: EventPayloads[T]) => ({ type, payload }) as Draft;
const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isId = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const isPosInt = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x > 0;
const isCount = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0;

/** The running day, or the refusal. */
const theDay = (state: Game): DayRecord | Reason => (state.phase === 'day' && state.day ? state.day : { key: 'wrongPhase' });
const isReason = (x: unknown): x is Reason => isObject(x) && typeof x.key === 'string';

function startSpeaker(state: Game, day: DayRecord, playerId: unknown): Draft[] | Reason {
  if (!isId(playerId)) return { key: 'badCommand' };
  const p = playerById(state, playerId);
  if (!p) return { key: 'unknownPlayer' };
  if (day.stage === 'speaking') {
    if (!p.alive || silencedToday(state, p) || day.spoke.includes(p.id)) return { key: 'notASpeaker' };
  } else if (day.stage === 'defense') {
    // A silenced defendant's defense timer runs without speech (R25).
    if (!defenseOrder(state).includes(p.id) || day.defended.includes(p.id)) return { key: 'notASpeaker' };
  } else {
    return { key: 'wrongStage' };
  }
  return [draft('SpeakerStarted', { playerId: p.id })];
}

function startChallenge(state: Game, day: DayRecord, playerId: unknown): Draft[] | Reason {
  if (day.stage !== 'speaking' || !day.speaker || !playerById(state, day.speaker)?.alive) return { key: 'wrongStage' };
  if (!isId(playerId)) return { key: 'badCommand' };
  if (!playerById(state, playerId)) return { key: 'unknownPlayer' };
  const tile = dayTiles(state).find((t) => t.playerId === playerId);
  if (!tile) return { key: 'notATarget' };
  if (tile.challenge.disabled) return { key: 'tileDisabled' };
  return [draft('ChallengeStarted', { playerId })];
}

function timerElapsed(state: Game, actor: Actor, now: number): Draft[] | Reason {
  const t = state.timer;
  if (!t) return { key: 'noRunningTimer' };
  // A system timeout must be due on a running timer (stale timeouts are refused); God may skip any time.
  if (actor === 'system') {
    if (!isRunning(t)) return { key: 'noRunningTimer' };
    if (now < t.endsAt) return { key: 'timerNotDue' };
  }
  return [draft('TimerElapsed', { kind: t.kind })];
}

function openVote(state: Game, day: DayRecord, payload: Record<string, unknown>): Draft[] | Reason {
  const { kind, visibility } = payload;
  if (kind !== 'accusation' && kind !== 'elimination') return { key: 'badCommand' };
  if (visibility !== undefined && visibility !== 'open' && visibility !== 'closed') return { key: 'badCommand' };
  if (day.intro) return { key: 'wrongStage' };
  const vote = day.vote;
  // Re-opening the same vote before its result or tally switches its visibility and clears the counts.
  const reopen = day.stage === kind && !!vote && vote.kind === kind && !vote.applied && !vote.posted;
  if (kind === 'accusation' && day.stage !== 'speaking' && !reopen) return { key: 'wrongStage' };
  if (kind === 'elimination' && day.stage !== 'defense' && !reopen) return { key: 'wrongStage' };
  if (kind === 'elimination' && mayorCall(state).due && !day.mayor) return { key: 'mayorFirst' };
  const accused = kind === 'accusation' ? accusationList(state) : defenseOrder(state);
  // Every defendant left the table: no elimination vote (R22); God calls the night.
  if (!accused.length) return { key: 'wrongStage' };
  const vis = visibility ?? defaultVisibility(state, kind, accused);
  return [draft('VoteOpened', { kind, visibility: vis, accused })];
}

function setVoteCounts(state: Game, day: DayRecord, counts: unknown): Draft[] | Reason {
  const vote = day.vote;
  if (!vote || vote.applied || day.stage !== vote.kind) return { key: 'wrongStage' };
  if (!isObject(counts)) return { key: 'badCommand' };
  for (const [id, n] of Object.entries(counts)) if (!vote.accused.includes(id) || !isCount(n)) return { key: 'badCommand' };
  for (const id of Object.keys(counts)) if (!playerById(state, id)?.alive) return { key: 'notATarget' };
  return [draft('VoteCountsSet', { counts: { ...(counts as Record<string, number>) } })];
}

function applyVote(state: Game, day: DayRecord): Draft[] | Reason {
  const vote = day.vote;
  const sheet = voteSheet(state);
  if (!vote || !sheet || vote.applied || day.stage !== vote.kind) return { key: 'wrongStage' };
  const out: Draft[] = [draft('VoteApplied', { outcome: sheet.outcome })];
  if (vote.kind === 'elimination' && sheet.outcome.kind === 'eliminated') {
    out.push(draft('Eliminated', { playerId: sheet.outcome.playerId, cause: 'vote' }));
  }
  return out;
}

function callMayor(state: Game, day: DayRecord, choice: unknown): Draft[] | Reason {
  let clean: MayorChoice;
  if (choice === 'pass' || choice === 'cancel') clean = choice;
  else if (isObject(choice) && isId(choice.eliminate) && Object.keys(choice).length === 1) clean = { eliminate: choice.eliminate };
  else return { key: 'badCommand' };
  const call = mayorCall(state);
  if (day.stage !== 'defense' || !call.due || day.mayor) return { key: 'wrongStage' };
  if (typeof clean === 'object' && !defenseOrder(state).includes(clean.eliminate)) return { key: 'notATarget' };
  // A dizzy Mayor's cancel or elimination has no effect and spends the power (R19); a pass spends nothing.
  const spent = call.dizzy && clean !== 'pass';
  const out: Draft[] = [draft('MayorCalled', { choice: clean, effective: call.effective, ...(spent ? { spent: true as const } : {}) })];
  if (call.effective && typeof clean === 'object') out.push(draft('Eliminated', { playerId: clean.eliminate, cause: DAY_POWER_CAUSE }));
  return out;
}

function shuffleLottery(day: DayRecord, random: () => number): Draft[] | Reason {
  const lottery = day.lottery;
  if (day.stage !== 'lottery' || !lottery || lottery.picks.length) return { key: 'wrongStage' };
  return [draft('LotteryShuffled', { redIndex: 1 + Math.floor(random() * lottery.tied.length) })];
}

function pickLottery(state: Game, day: DayRecord, payload: Record<string, unknown>): Draft[] | Reason {
  const lottery = day.lottery;
  if (day.stage !== 'lottery' || !lottery) return { key: 'wrongStage' };
  const { playerId, card } = payload;
  if (!isId(playerId)) return { key: 'badCommand' };
  if (!lottery.tied.includes(playerId) || lottery.picks.some((p) => p.playerId === playerId)) return { key: 'notATarget' };
  if (!playerById(state, playerId)?.alive) return { key: 'notATarget' };
  let picked: { card: number | null; red: boolean };
  if (card === undefined) {
    // Physical cards: God taps the player who drew red. Once the app has shuffled, its cards decide.
    if (lottery.redIndex !== undefined) return { key: 'wrongStage' };
    picked = { card: null, red: true };
  } else {
    if (!isPosInt(card) || card > lottery.tied.length) return { key: 'badCommand' };
    if (lottery.redIndex === undefined) return { key: 'wrongStage' };
    if (lottery.picks.some((p) => p.card === card)) return { key: 'cardTaken' };
    picked = { card, red: card === lottery.redIndex };
  }
  const out: Draft[] = [draft('LotteryPicked', { playerId, ...picked })];
  if (picked.red) out.push(draft('Eliminated', { playerId, cause: 'lottery' }));
  return out;
}

function eliminate(state: Game, payload: Record<string, unknown>): Draft[] | Reason {
  const day = theDay(state);
  if (isReason(day)) return day;
  const { playerId, cause } = payload;
  // Votes, the lottery and the Mayor eliminate through their own commands; `other` is a player leaving the table.
  if (cause !== 'other' || !isId(playerId)) return { key: 'badCommand' };
  const p = playerById(state, playerId);
  if (!p) return { key: 'unknownPlayer' };
  if (!p.alive) return { key: 'notATarget' };
  return [draft('Eliminated', { playerId, cause: 'other' })];
}

function callNight(state: Game, day: DayRecord, env: DayEnv): Draft[] | Reason {
  // A tie must be settled first (R22); any other stage may be cut short by God. If a tied player left the
  // table the lottery may be unable to finish, so God decides (no rule is guessed here).
  if (day.stage === 'lottery' && (day.lottery?.tied ?? []).every((id) => playerById(state, id)?.alive)) {
    return { key: 'wrongStage' };
  }
  // The night waits for the day's card (S7 decision 4); an Insomnia night is skipped in the same tap (R15).
  const pending = cardPending(state);
  if (pending) return pending;
  if (noNightTonight(state)) return [draft('NightCalled', {}), ...insomniaNight(state)];
  return [draft('NightCalled', {}), nightStarted(state, env)];
}

/** The day and end commands; null for any other command. */
export function planDay(state: Game, command: Command, env: DayEnv): Draft[] | Reason | null {
  const payload = command.payload as Record<string, unknown>;
  switch (command.type) {
    case 'endGame':
      // The only writer of GameEnded (R1, UX1): God's tap on the private hint.
      if (!state.winHint) return { key: 'noWin' };
      return [draft('GameEnded', { winner: state.winHint })];
    case 'eliminate':
      return eliminate(state, payload);
    case 'pauseTimer':
      if (!isRunning(state.timer)) return { key: 'noRunningTimer' };
      return [draft('TimerPaused', {})];
    case 'resumeTimer':
      if (!isPaused(state.timer)) return { key: 'noRunningTimer' };
      return [draft('TimerResumed', {})];
    case 'extendTimer':
      if (!isPosInt(payload.ms)) return { key: 'badCommand' };
      if (!state.timer) return { key: 'noRunningTimer' };
      return [draft('TimerExtended', { ms: payload.ms })];
    case 'timerElapsed':
      return timerElapsed(state, command.actor, env.now);
    default:
      break;
  }
  const dayCommands = [
    'startSpeaker',
    'startChallenge',
    'openVote',
    'setVoteCounts',
    'applyVote',
    'postTally',
    'callMayor',
    'shuffleLottery',
    'pickLottery',
    'callNight',
  ];
  if (!dayCommands.includes(command.type)) return null;
  const day = theDay(state);
  if (isReason(day)) return day;
  switch (command.type) {
    case 'startSpeaker':
      return startSpeaker(state, day, payload.playerId);
    case 'startChallenge':
      return startChallenge(state, day, payload.playerId);
    case 'openVote':
      return openVote(state, day, payload);
    case 'setVoteCounts':
      return setVoteCounts(state, day, payload.counts);
    case 'applyVote':
      return applyVote(state, day);
    case 'postTally': {
      const vote = day.vote;
      if (!vote) return { key: 'wrongStage' };
      if (vote.visibility === 'closed') return { key: 'voteClosed' };
      return [draft('TallyPosted', {})];
    }
    case 'callMayor':
      return callMayor(state, day, payload.choice);
    case 'shuffleLottery':
      return shuffleLottery(day, env.random);
    case 'pickLottery':
      return pickLottery(state, day, payload);
    case 'callNight':
      return callNight(state, day, env);
    default:
      return null;
  }
}
