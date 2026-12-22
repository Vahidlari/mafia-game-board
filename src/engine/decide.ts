// decide(state, command, env) → events or a refusal (A1). Pure: time and randomness come only through env.
import { planCards } from './cards/decide.ts';
import { NOT_YET_COMMANDS, type Command } from './commands.ts';
import { planDay } from './day/decide.ts';
import type { Actor, EventPayloads, EventType, GameEvent } from './events.ts';
import { isCardId, isRoleId, isThemeId, type PlayerId } from './ids.ts';
import { introScript } from './intro.ts';
import { planNight } from './night/decide.ts';
import { registrationIssues } from './registration.ts';
import { DEFAULT_NIGHT_ORDER } from './roles.ts';
import { moveSeat } from './seating.ts';
import { dealList, validateSetup } from './setup.ts';
import type { Game, Reason, Settings } from './types.ts';

export type Env = { now: number; random: () => number };

export type Decision = { ok: true; events: GameEvent[] } | { ok: false; refused: Reason };

type Draft = { [T in EventType]: { type: T; payload: EventPayloads[T] } }[EventType];

const MAX_NAME = 12;

const refuse = (refused: Reason): Decision => ({ ok: false, refused });
const draft = <T extends EventType>(type: T, payload: EventPayloads[T]) => ({ type, payload }) as Draft;

/** Fisher–Yates with env.random. */
function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const normName = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();
const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isPosInt = (x: unknown) => typeof x === 'number' && Number.isInteger(x) && x > 0;
const isId = (x: unknown): x is string => typeof x === 'string' && x.length > 0;

/** Shape check of a settings patch; true when every key is known and well formed. */
function patchOk(patch: unknown): patch is Partial<Settings> {
  if (!isObject(patch)) return false;
  for (const [k, v] of Object.entries(patch)) {
    switch (k) {
      case 'roleList':
        if (!Array.isArray(v) || !v.every(isRoleId)) return false;
        break;
      case 'dealing':
        if (v !== 'auto' && v !== 'manual') return false;
        break;
      case 'nightOrder': {
        if (!Array.isArray(v) || v.length !== DEFAULT_NIGHT_ORDER.length) return false;
        if (new Set(v).size !== v.length || !v.every((s) => DEFAULT_NIGHT_ORDER.includes(s))) return false;
        break;
      }
      case 'firstNight':
        if (v !== 'intro' && v !== 'full' && v !== 'introDay') return false;
        break;
      case 'cards':
        if (!Array.isArray(v) || !v.every(isCardId) || new Set(v).size !== v.length) return false;
        break;
      case 'timersSec': {
        if (!isObject(v)) return false;
        const keys = Object.keys(v);
        if (!keys.length || !keys.every((t) => ['long', 'challenge', 'defense'].includes(t))) return false;
        if (!Object.values(v).every(isPosInt)) return false;
        break;
      }
      case 'accusationVisibility':
        if (v !== 'open' && v !== 'closed') return false;
        break;
      case 'fastMode':
        if (typeof v !== 'boolean') return false;
        break;
      default:
        return false; // includes playerCount: it comes from the lobby (plan decision 2)
    }
  }
  return true;
}

function checkSeatOrder(state: Game, order: unknown, full: boolean): Reason | null {
  if (!Array.isArray(order) || !order.every(isId) || new Set(order).size !== order.length) return { key: 'badCommand' };
  if (!order.every((id) => state.players.some((p) => p.id === id))) return { key: 'unknownPlayer' };
  if (full && order.length !== state.players.length) {
    return { key: 'seatsIncomplete', params: { seated: order.length, total: state.players.length } };
  }
  return null;
}

/** The events of one command, without envelopes. */
function plan(state: Game | null, command: Command, env: Env): Draft[] | Reason {
  const c = command;
  if (c.type === 'createGame') {
    if (state) return { key: 'gameExists' };
    if (!isObject(c.payload) || !isId(c.payload.gameId) || !isThemeId(c.payload.theme)) return { key: 'badCommand' };
    return [draft('GameCreated', { gameId: c.payload.gameId, theme: c.payload.theme })];
  }
  if (!state) return { key: 'noGame' };
  // S23: the reveal is the one command after the end, accepted once; in play it is out of turn.
  if (c.type === 'revealRecap') {
    if (!isObject(c.payload) || Object.keys(c.payload).length) return { key: 'badCommand' };
    if (!state.ended) return { key: 'wrongPhase' };
    if (state.ended.revealed) return { key: 'gameOver' };
    return [draft('RecapRevealed', {})];
  }
  // After God ends the game nothing else is accepted (UX1).
  if (state.ended) return { key: 'gameOver' };
  if ((NOT_YET_COMMANDS as readonly string[]).includes(c.type)) return { key: 'notYet' };
  if (!isObject(c.payload)) return { key: 'badCommand' };

  const lobby = state.phase === 'lobby';
  const player = (id: unknown) => state.players.find((p) => p.id === id);

  switch (c.type) {
    case 'changeTheme': {
      if (!lobby) return { key: 'themeLocked' };
      if (!isThemeId(c.payload.theme)) return { key: 'badCommand' };
      return [draft('ThemeChanged', { theme: c.payload.theme })];
    }
    case 'addPlayer': {
      if (!lobby) return { key: 'dealtAlready' };
      const { playerId, profile, hasPhone } = c.payload;
      if (!isId(playerId) || !isObject(profile) || !isId(profile.profileId) || typeof hasPhone !== 'boolean') {
        return { key: 'badCommand' };
      }
      if (typeof profile.name !== 'string' || !profile.name.trim() || [...profile.name.trim()].length > MAX_NAME) {
        return { key: 'badCommand' };
      }
      if (profile.avatar !== null && typeof profile.avatar !== 'string') return { key: 'badCommand' };
      if (player(playerId)) return { key: 'badCommand' };
      if (state.players.some((p) => p.profileId === profile.profileId)) return { key: 'profileInGame' };
      if (state.players.some((p) => normName(p.name) === normName(profile.name))) return { key: 'nameTaken' };
      const clean = { profileId: profile.profileId, name: profile.name.trim(), avatar: profile.avatar };
      return [draft('PlayerAdded', { playerId, profile: clean, hasPhone })];
    }
    case 'removePlayer': {
      if (!lobby) return { key: 'dealtAlready' };
      if (!player(c.payload.playerId)) return { key: 'unknownPlayer' };
      return [draft('PlayerRemoved', { playerId: c.payload.playerId })];
    }
    case 'releaseClaim': {
      if (!player(c.payload.playerId)) return { key: 'unknownPlayer' };
      return [draft('ClaimReleased', { playerId: c.payload.playerId })];
    }
    case 'changeAvatar': {
      if (!player(c.payload.playerId)) return { key: 'unknownPlayer' };
      const { avatar } = c.payload;
      if (avatar !== null && typeof avatar !== 'string') return { key: 'badCommand' };
      return [draft('AvatarChanged', { playerId: c.payload.playerId, avatar })];
    }
    case 'changeSettings': {
      if (!lobby) return { key: 'dealtAlready' };
      if (!patchOk(c.payload.patch)) return { key: 'badCommand' };
      return [draft('SettingsChanged', { patch: c.payload.patch })];
    }
    case 'confirmSetup': {
      if (!lobby) return { key: 'dealtAlready' };
      const { refusals, warnings } = validateSetup(state);
      if (refusals.length) return refusals[0];
      return [
        draft('SetupConfirmed', { settings: { ...state.settings, playerCount: state.players.length }, warnings }),
      ];
    }
    case 'setSeats': {
      const bad = checkSeatOrder(state, c.payload.order, !lobby);
      if (bad) return bad;
      return [draft('SeatsSet', { order: [...c.payload.order] })];
    }
    case 'moveSeat': {
      const { playerId, toSeat } = c.payload;
      if (!player(playerId)) return { key: 'unknownPlayer' };
      if (!state.seats.includes(playerId) || !isPosInt(toSeat) || toSeat > state.seats.length) return { key: 'badCommand' };
      return [draft('SeatsSet', { order: moveSeat(state.seats, playerId, toSeat) })];
    }
    case 'deal': {
      if (!lobby) return { key: 'dealtAlready' };
      if (!state.confirmed) return { key: 'setupNotConfirmed' };
      if (state.seats.length !== state.players.length) {
        return { key: 'seatsIncomplete', params: { seated: state.seats.length, total: state.players.length } };
      }
      const { refusals } = validateSetup(state);
      if (refusals.length) return refusals[0];
      const out: Draft[] = [];
      if (state.settings.dealing === 'auto') {
        const roles = shuffle(dealList(state.settings, state.players.length), env.random);
        const assignments: Record<PlayerId, (typeof roles)[number]> = {};
        state.seats.forEach((id, i) => (assignments[id] = roles[i]));
        out.push(draft('RolesDealt', { assignments }));
      }
      out.push(draft('DeckShuffled', { order: shuffle(state.settings.cards, env.random) }));
      return out;
    }
    case 'startNight': {
      // From dealing only: the introduction night (S3) or a full first night (S4). Later nights, and night 1
      // after an introduction day, are called from the day (callNight, S6).
      if (state.phase === 'dealt' && state.settings.firstNight === 'intro') {
        return [draft('NightStarted', { n: 0, script: introScript(state), fakeWakePausesMs: [] })];
      }
      return planNight(state, c, env) ?? { key: 'badCommand' };
    }
    case 'advanceStep':
    case 'setNightInput':
    case 'overrideOutcome':
    case 'confirmNight':
    case 'publishMorningItem':
      return planNight(state, c, env) ?? { key: 'badCommand' };
    case 'registerRole': {
      if (lobby) return { key: 'wrongPhase' };
      if (state.settings.dealing !== 'manual') return { key: 'notManual' };
      const { playerId, roleId } = c.payload;
      if (!player(playerId)) return { key: 'unknownPlayer' };
      if (roleId !== null && !isRoleId(roleId)) return { key: 'badCommand' };
      // Tapping a player on the mafia step registers a Simple mafia even with none in the list (S4 decision 8);
      // registrationIssues reports any leftover.
      if (roleId !== null && roleId !== 'simpleMafia' && !dealList(state.settings, state.players.length).includes(roleId)) {
        return { key: 'roleNotInGame', params: { role: roleId } };
      }
      return [draft('RoleRegistered', { playerId, roleId })];
    }
    case 'startDay': {
      // From the introduction night, from the morning after a confirmed night (items need not be done), or from
      // dealing with an introduction day (S6 decision 10: no registration check, roles are registered on night 1).
      const fromIntro = state.phase === 'night' && state.night?.n === 0;
      const introDay = state.phase === 'dealt' && state.settings.firstNight === 'introDay';
      if (!fromIntro && !introDay && state.phase !== 'morning') return { key: 'wrongPhase' };
      const { startSeat } = c.payload;
      if (!isPosInt(startSeat) || startSeat > state.seats.length) return { key: 'badCommand' };
      if (!introDay && registrationIssues(state).length) return { key: 'registrationMismatch' };
      return [draft('DayStarted', { startSeat })];
    }
    case 'drawCard':
    case 'setCardChoice':
    case 'publishCard':
      return planCards(state, c) ?? { key: 'badCommand' };
    default:
      return planDay(state, c, env) ?? { key: 'badCommand' };
  }
}

export function decide(state: Game | null, command: Command, env: Env): Decision {
  const result = plan(state, command, env);
  if (!Array.isArray(result)) return refuse(result);
  const base = state?.seq ?? 0;
  const actor: Actor = command.actor;
  const events = result.map(
    (d, i) => ({ seq: base + i, at: env.now, type: d.type, payload: d.payload, commandId: command.id, actor }) as GameEvent,
  );
  return { ok: true, events };
}

