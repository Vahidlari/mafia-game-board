// evolve(state, event) → the next state (A1). Applies what the event recorded; decides nothing; never mutates.
import type { GameEvent } from './events.ts';
import { DEFAULT_SETTINGS, mergeSettings } from './setup.ts';
import type { Game, Player } from './types.ts';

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
      const { n, script, fakeWakePausesMs } = structuredClone(event.payload);
      return {
        ...state,
        phase: 'night',
        night: { n, steps: script, cursor: 0, inputs: {}, overrides: {}, fakeWakePausesMs },
      };
    }
    case 'NightStepAdvanced':
      if (!state.night) throw new Error('evolve: NightStepAdvanced without a night');
      return { ...state, night: { ...state.night, cursor: state.night.cursor + 1 } };
    case 'DayStarted':
      return { ...state, phase: 'day', day: { n: (state.day?.n ?? 0) + 1, startSeat: event.payload.startSeat } };
    default:
      // Night actions, morning, day, cards and end come in S4, S6, S7.
      throw new Error(`evolve: ${event.type} is not implemented yet`);
  }
}

export function evolve(state: Game | null, event: GameEvent): Game {
  const next = apply(state, event);
  return { ...next, seq: event.seq + 1 };
}
