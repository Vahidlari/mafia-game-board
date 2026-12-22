// evolve(state, event) → the next state (A1). Applies what the event recorded; decides nothing; never mutates.
import { dayPowerHolder } from './day/mayor.ts';
import { challengeTimer, elapseTimer, extendTimer, pauseTimer, resumeTimer, startTimer } from './day/timer.ts';
import type { GameEvent } from './events.ts';
import { DAY_POWER } from './roles.ts';
import { DEFAULT_SETTINGS, mergeSettings } from './setup.ts';
import type { DayRecord, Game, LastMove, Player, Published, Timer } from './types.ts';
import { winCheck } from './win.ts';

const withSeats = (players: Player[], seats: string[]): Player[] =>
  players.map((p) => {
    const i = seats.indexOf(p.id);
    const seat = i === -1 ? null : i + 1;
    return p.seat === seat ? p : { ...p, seat };
  });

const updatePlayer = (state: Game, id: string, change: Partial<Player>): Player[] =>
  state.players.map((p) => (p.id === id ? { ...p, ...change } : p));

/** Lobby and settings changes drop a confirmed setup. */
const unconfirmed = (state: Game): Game => {
  if (!state.confirmed) return state;
  const next = { ...state };
  delete next.confirmed;
  return next;
};

/** R1: the private win hint, recomputed after a confirmed night and after every elimination (S6 decision 9). */
function withWinHint(state: Game): Game {
  const hint = winCheck(state);
  if (hint) return { ...state, winHint: hint };
  if (!state.winHint) return state;
  const next = { ...state };
  delete next.winHint;
  return next;
}

/** The state with this timer, or none. */
function withTimer(state: Game, timer: Timer | undefined): Game {
  const next = { ...state };
  if (timer) next.timer = timer;
  else delete next.timer;
  return next;
}

function needDay(state: Game, type: string): DayRecord {
  if (!state.day) throw new Error(`evolve: ${type} without a day`);
  return state.day;
}

const withDay = (state: Game, change: Partial<DayRecord>): Game => ({ ...state, day: { ...needDay(state, 'day'), ...change } });

/** The draws with a change to the latest one. */
function withLastMove(state: Game, change: Partial<LastMove>): LastMove[] {
  const last = state.lastMoves.at(-1);
  if (!last) throw new Error('evolve: a card event without a draw');
  return [...state.lastMoves.slice(0, -1), { ...last, ...change }];
}

function newGame(gameId: string, theme: Game['theme']): Game {
  return {
    id: gameId,
    seq: 0,
    theme,
    settings: structuredClone(DEFAULT_SETTINGS),
    phase: 'lobby',
    players: [],
    seats: [],
    deck: [],
    drawn: [],
    lastMoves: [],
    publicRoles: {},
    inquiryLists: [],
    published: { morning: [] },
  };
}

function apply(state: Game | null, event: GameEvent): Game {
  if (event.type === 'GameCreated') return newGame(event.payload.gameId, event.payload.theme);
  if (!state) throw new Error(`evolve: ${event.type} before GameCreated`);

  switch (event.type) {
    case 'ThemeChanged':
      return { ...state, theme: event.payload.theme };
    case 'PlayerAdded': {
      const { playerId, profile, hasPhone } = event.payload;
      const player: Player = {
        id: playerId,
        profileId: profile.profileId,
        name: profile.name,
        avatar: profile.avatar,
        hasPhone,
        seat: null,
        alive: true,
        uses: {},
        shieldBroken: false,
        bought: false,
      };
      return unconfirmed({ ...state, players: [...state.players, player] });
    }
    case 'PlayerRemoved': {
      const seats = state.seats.filter((id) => id !== event.payload.playerId);
      const players = state.players.filter((p) => p.id !== event.payload.playerId);
      return unconfirmed({ ...state, seats, players: withSeats(players, seats) });
    }
    case 'ClaimReleased':
      return { ...state, players: updatePlayer(state, event.payload.playerId, { hasPhone: false }) };
    case 'AvatarChanged':
      return { ...state, players: updatePlayer(state, event.payload.playerId, { avatar: event.payload.avatar }) };
    case 'SettingsChanged':
      return unconfirmed({ ...state, settings: mergeSettings(state.settings, structuredClone(event.payload.patch)) });
    case 'SetupConfirmed': {
      const { playerCount, ...settings } = structuredClone(event.payload.settings);
      return { ...state, settings, confirmed: { warnings: structuredClone(event.payload.warnings), playerCount } };
    }
    case 'SeatsSet': {
      const seats = [...event.payload.order];
      return { ...state, seats, players: withSeats(state.players, seats) };
    }
    case 'RolesDealt': {
      const { assignments } = event.payload;
      const players = state.players.map((p) => (assignments[p.id] ? { ...p, role: assignments[p.id] } : p));
      return { ...state, phase: 'dealt', players };
    }
    case 'RoleRegistered': {
      const { playerId, roleId } = event.payload;
      const players = state.players.map((p) => {
        if (p.id !== playerId) return p;
        const next = { ...p };
        if (roleId === null) delete next.role;
        else next.role = roleId;
        return next;
      });
      return { ...state, players };
    }
    case 'DeckShuffled':
      return { ...state, phase: state.phase === 'lobby' ? 'dealt' : state.phase, deck: [...event.payload.order], drawn: [] };
    case 'NightStarted': {
      const { n, script, fakeWakePausesMs, insomnia } = structuredClone(event.payload);
      return {
        ...state,
        phase: 'night',
        night: { n, steps: script, cursor: 0, inputs: {}, overrides: {}, fakeWakePausesMs, ...(insomnia ? { insomnia } : {}) },
        published: { ...state.published, morning: [] },
      };
    }
    case 'NightInputSet': {
      if (!state.night) throw new Error('evolve: NightInputSet without a night');
      const inputs = { ...state.night.inputs, [event.payload.step]: structuredClone(event.payload.choice) };
      return { ...state, night: { ...state.night, inputs } };
    }
    case 'OutcomeOverridden': {
      if (!state.night) throw new Error('evolve: OutcomeOverridden without a night');
      const overrides = { ...state.night.overrides, [event.payload.line]: structuredClone(event.payload.outcome) };
      return { ...state, night: { ...state.night, overrides } };
    }
    case 'NightConfirmed': {
      if (!state.night) throw new Error('evolve: NightConfirmed without a night');
      const { effects, lines } = structuredClone(event.payload);
      // Decision 1: the silence covers the day after this night.
      const nextDay = (state.day?.n ?? 0) + 1;
      const players = state.players.map((p) => {
        const spent = effects.spentUses.filter((u) => u.playerId === p.id);
        const dies = effects.deaths.includes(p.id);
        const breaks = effects.shieldBreaks.includes(p.id);
        const silenced = effects.silenced.includes(p.id);
        const bought = effects.purchase === p.id;
        const dizzy = effects.dizziness === p.id;
        if (!spent.length && !dies && !breaks && !silenced && !bought && !dizzy) return p;
        const uses = { ...p.uses };
        for (const u of spent) uses[u.kind] = (uses[u.kind] ?? 0) + u.count;
        return {
          ...p,
          uses,
          alive: dies ? false : p.alive,
          shieldBroken: breaks || p.shieldBroken,
          bought: bought || p.bought,
          ...(silenced ? { silencedDay: nextDay } : {}),
          // R19: dizzy for this night (already resolved) and the day after.
          ...(dizzy ? { dizzyUntil: { night: state.night?.n ?? 0, day: nextDay } } : {}),
        };
      });
      return withWinHint({
        ...state,
        phase: 'morning',
        players,
        inquiryLists: effects.inquiry ? [...state.inquiryLists, effects.inquiry] : state.inquiryLists,
        night: { ...state.night, confirmed: { effects, lines } },
      });
    }
    case 'MorningItemPublished':
      return { ...state, published: { ...state.published, morning: [...state.published.morning, event.payload.item] } };
    case 'Eliminated': {
      const { playerId, cause } = event.payload;
      let next: Game = { ...state, players: updatePlayer(state, playerId, { alive: false }) };
      // The day's elimination (S7 draws its card) ends the day's votes.
      if (next.day && (cause === 'vote' || cause === 'lottery' || cause === 'mayor')) {
        next = withDay(next, { eliminated: { playerId, cause }, stage: 'over' });
      }
      return withWinHint(next);
    }
    case 'NightStepAdvanced':
      if (!state.night) throw new Error('evolve: NightStepAdvanced without a night');
      return { ...state, night: { ...state.night, cursor: state.night.cursor + 1 } };
    case 'DayStarted': {
      const day: DayRecord = {
        n: (state.day?.n ?? 0) + 1,
        startSeat: event.payload.startSeat,
        // Day 1 straight from dealing is the introduction day (R30).
        intro: state.phase === 'dealt',
        stage: 'speaking',
        spoke: [],
        granted: [],
        taken: [],
        defense: [],
        defended: [],
      };
      const published: Published = { morning: state.published.morning };
      if (state.published.card) published.card = state.published.card;
      return withTimer({ ...state, phase: 'day', day, published }, undefined);
    }
    case 'SpeakerStarted': {
      const day = needDay(state, event.type);
      const { playerId } = event.payload;
      const kind = day.stage === 'defense' ? 'defense' : 'long';
      const timer = startTimer(kind, playerId, state.settings.timersSec[kind] * 1000, event.at);
      const change: Partial<DayRecord> =
        kind === 'defense' ? { speaker: playerId, defended: [...day.defended, playerId] } : { speaker: playerId, spoke: [...day.spoke, playerId] };
      return withTimer(withDay(state, change), timer);
    }
    case 'ChallengeStarted': {
      // S22: any time in the speaking stage; a long turn in progress waits in the challenge.
      const day = needDay(state, event.type);
      const { playerId } = event.payload;
      const timer = challengeTimer(state.timer, playerId, state.settings.timersSec.challenge * 1000, event.at);
      return withTimer(withDay(state, { taken: [...day.taken, playerId] }), timer);
    }
    case 'TimerPaused':
      return withTimer(state, state.timer && pauseTimer(state.timer, event.at));
    case 'TimerResumed':
      return withTimer(state, state.timer && resumeTimer(state.timer, event.at));
    case 'TimerExtended':
      return withTimer(state, state.timer && extendTimer(state.timer, event.payload.ms));
    case 'TimerElapsed':
      return withTimer(state, state.timer && elapseTimer(state.timer, event.at));
    case 'VoteOpened': {
      needDay(state, event.type);
      const { kind, visibility, accused } = event.payload;
      const vote = { id: event.seq, kind, visibility, accused: [...accused], counts: {}, posted: false, applied: false };
      const published: Published = { ...state.published };
      delete published.tally;
      return { ...withDay(state, { vote, stage: kind }), published };
    }
    case 'VoteCountsSet': {
      const vote = needDay(state, event.type).vote;
      if (!vote) throw new Error('evolve: VoteCountsSet without a vote');
      return withDay(state, { vote: { ...vote, counts: { ...vote.counts, ...event.payload.counts } } });
    }
    case 'TallyPosted': {
      const vote = needDay(state, event.type).vote;
      if (!vote) throw new Error('evolve: TallyPosted without a vote');
      const tally = Object.fromEntries(vote.accused.map((id) => [id, vote.counts[id] ?? 0]));
      return { ...withDay(state, { vote: { ...vote, posted: true } }), published: { ...state.published, tally } };
    }
    case 'VoteApplied': {
      const day = needDay(state, event.type);
      if (!day.vote) throw new Error('evolve: VoteApplied without a vote');
      const outcome = structuredClone(event.payload.outcome);
      const published: Published = { ...state.published, outcome };
      const change: Partial<DayRecord> = { vote: { ...day.vote, applied: true }, stage: 'over' };
      if (outcome.kind === 'defense') {
        change.stage = 'defense';
        change.defense = [...outcome.players];
      } else if (outcome.kind === 'tie') {
        change.stage = 'lottery';
        change.lottery = { tied: [...outcome.players], picks: [] };
        published.lottery = { tied: [...outcome.players], picks: [] };
      }
      return { ...withDay(state, change), published };
    }
    case 'MayorCalled': {
      needDay(state, event.type);
      const { choice, effective, spent } = structuredClone(event.payload);
      let next = withDay(state, { mayor: { choice, effective } });
      const holder = dayPowerHolder(state);
      // A dizzy Mayor's cancel or elimination has no effect but spends the power (R19).
      if (spent && holder) {
        return { ...next, players: updatePlayer(next, holder.id, { uses: { ...holder.uses, [DAY_POWER]: (holder.uses[DAY_POWER] ?? 0) + 1 } }) };
      }
      if (!effective || choice === 'pass') return next;
      // An effective cancel or elimination spends the power; the elimination itself is the next event.
      if (holder) {
        next = { ...next, players: updatePlayer(next, holder.id, { uses: { ...holder.uses, [DAY_POWER]: (holder.uses[DAY_POWER] ?? 0) + 1 } }) };
      }
      if (choice === 'cancel') {
        return { ...withDay(next, { stage: 'over' }), published: { ...next.published, outcome: { kind: 'mayorCancel' } } };
      }
      return { ...next, published: { ...next.published, outcome: { kind: 'mayorEliminated', playerId: choice.eliminate } } };
    }
    case 'LotteryShuffled': {
      const lottery = needDay(state, event.type).lottery;
      if (!lottery) throw new Error('evolve: LotteryShuffled without a lottery');
      return withDay(state, { lottery: { ...lottery, redIndex: event.payload.redIndex } });
    }
    case 'LotteryPicked': {
      const lottery = needDay(state, event.type).lottery;
      if (!lottery) throw new Error('evolve: LotteryPicked without a lottery');
      const pick = { ...event.payload };
      const picks = [...lottery.picks, pick];
      const published: Published = { ...state.published, lottery: { tied: [...lottery.tied], picks: picks.map((p) => ({ ...p })) } };
      return { ...withDay(state, { lottery: { ...lottery, picks } }), published };
    }
    case 'NightCalled':
      return withTimer(withDay(state, { stage: 'over' }), undefined);
    case 'CardDrawn': {
      const { playerId, card } = event.payload;
      const draw: LastMove = { day: needDay(state, event.type).n, playerId, card, published: false };
      return { ...state, drawn: [...state.drawn, card], lastMoves: [...state.lastMoves, draw] };
    }
    case 'CardChoiceSet':
      return { ...state, lastMoves: withLastMove(state, { choice: structuredClone(event.payload.choice) }) };
    case 'CardPublished': {
      const last = state.lastMoves.at(-1);
      if (!last) throw new Error('evolve: CardPublished without a draw');
      const next: Game = {
        ...state,
        lastMoves: withLastMove(state, { published: true }),
        published: { ...state.published, card: last.card },
      };
      const { returns, reveals } = event.payload;
      if (!returns) return next;
      // R20: a right guess brings the drawer back and makes the named role public; the win check runs again (R1).
      const publicRoles = reveals ? { ...state.publicRoles, [reveals.playerId]: reveals.role } : state.publicRoles;
      return withWinHint({ ...next, players: updatePlayer(next, returns, { alive: true }), publicRoles });
    }
    case 'GameEnded':
      return withTimer({ ...state, ended: { winner: event.payload.winner } }, undefined);
    case 'RecapRevealed':
      return state.ended ? { ...state, ended: { winner: state.ended.winner, revealed: true } } : state;
  }
}

export function evolve(state: Game | null, event: GameEvent): Game {
  const next = apply(state, event);
  return { ...next, seq: event.seq + 1 };
}
