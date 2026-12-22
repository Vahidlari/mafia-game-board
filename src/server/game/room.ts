// The game room (S8): God's commands run as zod → server action or engine `decide` → append → save → `evolve`.
// A failed save refuses `saveFailed` and changes nothing. Views come only from `viewFor` (A3). Claims live in the
// sessions (decision 4); the room only tells them which players still exist. S17: `GameEnded` writes the history file
// before the game file, undoing it removes the file, and the views get the recap once the game has ended. S23: God's
// reveal (`RecapRevealed`) needs nothing here: the views read it from the game, and it writes no history.
import path from 'node:path';
import { decide, evolve, fold, roleOf, type Actor, type Command, type Game, type GameEvent, type Reason } from '../../engine/index.ts';
import { recap, type Recap } from '../../engine/recap.ts';
import type { Ack, JoinFrame } from '../../protocol/frames.ts';
import { parseGodCommand, type GodCommand, type ServerPayloads } from '../../protocol/game.ts';
import type { ServerKey } from '../../protocol/keys.ts';
import { viewFor, stepAt, type ViewCtx } from '../../views/index.ts';
import type { Audience, Env, JoinCtx, Room, RoomCommand, RoomCtx } from '../gateway/room.ts';
import { MAX_UNDONE, saveGame, scanGames, undoPlan, type GameFile } from '../store/game.ts';
import { loadHistory, localDate, removeHistory, writeHistory, type HistoryEntry } from '../store/history.ts';
import { loadPrefs, savePrefs, type Prefs } from '../store/prefs.ts';
import { loadProfiles, saveProfiles, type Profile } from '../store/profiles.ts';
import { cleanName, newId } from './commands.ts';

const MAX_ACKS = 500;

export type GameRoomLine = 'gameResumed' | 'gameFileBad' | 'profilesBad' | 'saveFailed';

export type GameRoomDeps = {
  dataDir: string;
  /** The join address and its QR code as SVG. */
  address: string;
  joinQrSvg: string;
  random: () => number;
  sessions: { revokePlayer(playerId: string): void; prune(playerIds: Iterable<string>): void };
  line: (key: GameRoomLine, vars?: Record<string, string>) => void;
};

export type GameRoom = Room & {
  /** The profile a player token belongs to, for photo uploads. */
  profileOfPlayer(playerId: string): string | null;
  /** A saved profile, or one of the current game's players. */
  hasProfile(profileId: string): boolean;
  currentAvatar(profileId: string): string | null;
  /** A photo was stored: the profile takes it, and a player of the game gets `AvatarChanged` (actor `system`). */
  setPhoto(profileId: string, avatar: string, env: Env): void;
};

type Refusal = Reason;
const refusal = (key: ServerKey | string, params?: Reason['params']): Refusal => (params ? { key, params } : { key });

export function createGameRoom(deps: GameRoomDeps): GameRoom {
  const gamesDir = path.join(deps.dataDir, 'games');
  const profilesFile = path.join(deps.dataDir, 'profiles.json');
  const prefsFile = path.join(deps.dataDir, 'prefs.json');
  const historyDir = path.join(deps.dataDir, 'history');

  const scan = scanGames(gamesDir);
  for (const file of scan.bad) deps.line('gameFileBad', { file });
  let events: GameEvent[] = scan.current?.file.events ?? [];
  let undone: string[] = scan.current?.file.undone ?? [];
  let game: Game | null = scan.current?.game ?? null;
  if (game) deps.line('gameResumed', { game: game.id });

  const loadedProfiles = loadProfiles(profilesFile);
  if (loadedProfiles.bad) deps.line('profilesBad');
  let profiles: Profile[] = loadedProfiles.profiles;
  let prefs: Prefs = loadPrefs(prefsFile);
  const acks = new Map<string, Ack>();
  let history: HistoryEntry[] = loadHistory(historyDir);
  /** The recap of the current log, computed once per log after the end. */
  let recapMemo: { events: GameEvent[]; recap: Recap } | null = null;
  const currentRecap = (): Recap | undefined => {
    if (!game?.ended) return undefined;
    if (recapMemo?.events !== events) recapMemo = { events, recap: recap(events) };
    return recapMemo.recap;
  };
  const gamesByProfile = (): Record<string, number> => {
    const count: Record<string, number> = {};
    for (const h of history) for (const p of h.players) count[p.profileId] = (count[p.profileId] ?? 0) + 1;
    return count;
  };
  /** The history summary of an ended game (decision 7). */
  const summary = (g: Game, log: GameEvent[], at: number): HistoryEntry => ({
    format: 1,
    gameId: g.id,
    date: localDate(at),
    endedAt: at,
    theme: g.theme,
    winner: g.ended?.winner ?? 'citizen',
    players: g.players
      .slice()
      .sort((a, b) => (a.seat ?? Infinity) - (b.seat ?? Infinity))
      .map((p) => ({ id: p.id, profileId: p.profileId, name: p.name, avatar: p.avatar, seat: p.seat, alive: p.alive, role: roleOf(g, p.id) })),
    recap: recap(log),
  });
  /** Removes an undone end's history file; the terminal says so if that fails. */
  const dropHistory = (gameId: string) => {
    try {
      removeHistory(historyDir, gameId);
    } catch {
      deps.line('saveFailed');
    }
    history = history.filter((h) => h.gameId !== gameId);
  };

  const syncClaims = () => deps.sessions.prune(game ? game.players.map((p) => p.id) : []);
  syncClaims();

  const remember = (ack: Ack): Ack => {
    acks.set(ack.id, ack);
    while (acks.size > MAX_ACKS) acks.delete(acks.keys().next().value as string);
    return ack;
  };
  const ok = (id: string): Ack => ({ id, ok: true });
  const refused = (id: string, r: Refusal): Ack => ({ id, ok: false, refused: r.params ? { key: r.key, params: r.params } : { key: r.key } });

  /** Writes the game file; false when it failed (the terminal says so). */
  const persist = (gameId: string, file: GameFile): boolean => {
    try {
      saveGame(gamesDir, gameId, file);
      return true;
    } catch {
      deps.line('saveFailed');
      return false;
    }
  };
  const saveProfilesSafe = () => {
    try {
      saveProfiles(profilesFile, profiles);
    } catch {
      deps.line('saveFailed');
    }
  };
  const setLastTheme = (theme: Prefs['lastTheme']) => {
    prefs = { lastTheme: theme };
    try {
      savePrefs(prefsFile, prefs);
    } catch {
      deps.line('saveFailed');
    }
  };

  /** Runs one engine command: decide → save → evolve. A game that ended is replaced by a new log on `createGame`. */
  const run = (id: string, command: Omit<Command, 'id' | 'actor'>, actor: Actor, env: Env): Refusal | null => {
    const fresh = command.type === 'createGame' && !!game?.ended;
    const base = fresh ? null : game;
    const decision = decide(base, { ...command, id, actor } as Command, { now: env.now, random: deps.random });
    if (!decision.ok) return decision.refused;
    const nextEvents = base ? [...events, ...decision.events] : decision.events;
    const nextUndone = base ? undone : [];
    let next = base;
    for (const e of decision.events) next = evolve(next, e);
    if (!next) return refusal('badCommand');
    // The end: the history file first; if it cannot be written nothing changes; if the game file then fails, it goes.
    const ended = decision.events.find((e) => e.type === 'GameEnded');
    const entry = ended ? summary(next, nextEvents, ended.at) : null;
    if (entry) {
      try {
        writeHistory(historyDir, entry);
      } catch {
        deps.line('saveFailed');
        return refusal('saveFailed');
      }
    }
    if (!persist(next.id, { format: 1, events: nextEvents, undone: nextUndone })) {
      if (entry) dropHistory(entry.gameId);
      return refusal('saveFailed');
    }
    if (entry) history = [entry, ...history.filter((h) => h.gameId !== entry.gameId)];
    events = nextEvents;
    undone = nextUndone;
    game = next;
    syncClaims();
    return null;
  };

  const profileById = (profileId: string) => profiles.find((p) => p.profileId === profileId);
  const inUnfinishedGame = (profileId: string) => !!game && !game.ended && game.players.some((p) => p.profileId === profileId);

  /** A new profile from a typed name and an emblem avatar; a refusal for a bad name. */
  const draftProfile = (raw: { name: string; avatar: string | null }): Profile | Refusal => {
    const name = cleanName(raw.name);
    if (name === null) return refusal('badName');
    return { profileId: newId('pr'), name, avatar: raw.avatar };
  };
  const isRefusal = (x: Profile | Refusal): x is Refusal => 'key' in x;

  /** addPlayer with the server's ids: an existing profile or a new one, no phone (decision 10). */
  const addPlayer = (id: string, payload: ServerPayloads['addPlayer'], actor: Actor, env: Env, hasPhone: boolean): { refusal: Refusal | null; playerId?: string } => {
    let profile: Profile;
    let created = false;
    if ('profileId' in payload) {
      const found = profileById(payload.profileId);
      if (!found) return { refusal: refusal('unknownProfile') };
      profile = found;
    } else {
      const drafted = draftProfile(payload.newProfile);
      if (isRefusal(drafted)) return { refusal: drafted };
      profile = drafted;
      created = true;
    }
    const playerId = newId('p');
    const r = run(id, { type: 'addPlayer', payload: { playerId, profile: { ...profile }, hasPhone } }, actor, env);
    if (r) return { refusal: r };
    if (created) {
      profiles = [...profiles, profile];
      saveProfilesSafe();
    }
    return { refusal: null, playerId };
  };

  const serverCommand = (id: string, c: Extract<GodCommand, { kind: 'server' }>, actor: Actor, env: Env): Refusal | null => {
    switch (c.type) {
      case 'createGame': {
        const r = run(id, { type: 'createGame', payload: { gameId: newId('g'), theme: c.payload.theme } }, actor, env);
        if (!r) setLastTheme(c.payload.theme);
        return r;
      }
      case 'addPlayer':
        return addPlayer(id, c.payload, actor, env, false).refusal;
      case 'undo': {
        const plan = undoPlan(events);
        if (!game || !plan) return refusal('nothingToUndo');
        const nextUndone = [...undone, id].slice(-MAX_UNDONE);
        if (!persist(game.id, { format: 1, events: plan.keep, undone: nextUndone })) return refusal('saveFailed');
        const unended = !!game.ended && !plan.keep.some((e) => e.type === 'GameEnded');
        if (unended) dropHistory(game.id);
        events = plan.keep;
        undone = nextUndone;
        game = fold(events);
        syncClaims();
        return null;
      }
      case 'closeGame': {
        if (!game) return refusal('noGame');
        if (!persist(game.id, { format: 1, events, undone, closedAt: env.now })) return refusal('saveFailed');
        game = null;
        events = [];
        undone = [];
        syncClaims();
        return null;
      }
      case 'editProfile': {
        const p = profileById(c.payload.profileId);
        if (!p) return refusal('unknownProfile');
        const name = c.payload.name === undefined ? p.name : cleanName(c.payload.name);
        if (name === null) return refusal('badName');
        const avatar = c.payload.avatar === undefined ? p.avatar : c.payload.avatar;
        const player = game && !game.ended ? game.players.find((x) => x.profileId === p.profileId) : undefined;
        if (player && avatar !== player.avatar) {
          const r = run(id, { type: 'changeAvatar', payload: { playerId: player.id, avatar } }, actor, env);
          if (r) return r;
        }
        profiles = profiles.map((x) => (x.profileId === p.profileId ? { profileId: p.profileId, name, avatar } : x));
        saveProfilesSafe();
        return null;
      }
      case 'deleteProfile': {
        if (!profileById(c.payload.profileId)) return refusal('unknownProfile');
        if (inUnfinishedGame(c.payload.profileId)) return refusal('profileInGame');
        profiles = profiles.filter((x) => x.profileId !== c.payload.profileId);
        saveProfilesSafe();
        return null;
      }
    }
  };

  const viewCtx = (ctx: RoomCtx, god: boolean): ViewCtx => ({
    address: deps.address,
    joinQrSvg: deps.joinQrSvg,
    profiles,
    claimed: ctx.claimed,
    lastTheme: prefs.lastTheme,
    pairRequests: ctx.pairRequests,
    connected: ctx.connected,
    log: god ? events : [],
    undoable: god && game ? (undoPlan(events)?.removed ?? null) : null,
    // S17: the views add the recap only after the end, the history only for God with no game open.
    recap: currentRecap(),
    history: god ? history : [],
    gamesByProfile: god ? gamesByProfile() : {},
  });

  const room: GameRoom = {
    stepKey: () => stepAt(game),

    viewFor: (audience: Audience, ctx: RoomCtx) => viewFor(game, audience, viewCtx(ctx, audience.kind === 'god')),

    handle(command: RoomCommand, env: Env, actor: string): Ack {
      const parsed = parseGodCommand(command.type, command.payload);
      if (!parsed) return remember(refused(command.id, refusal('badCommand')));
      // Timer ends come from the server's timer service only (decision 10).
      if (parsed.type === 'timerElapsed') return remember(refused(command.id, refusal('notAllowed')));
      const who = actor as Actor;
      let r: Refusal | null;
      if (parsed.kind === 'server') r = serverCommand(command.id, parsed, who, env);
      else {
        r = run(command.id, { type: parsed.type, payload: parsed.payload } as Omit<Command, 'id' | 'actor'>, who, env);
        if (!r && parsed.type === 'changeTheme') setLastTheme(parsed.payload.theme);
        if (!r && parsed.type === 'releaseClaim') deps.sessions.revokePlayer(parsed.payload.playerId);
      }
      return remember(r ? refused(command.id, r) : ok(command.id));
    },

    join(frame: JoinFrame, env: Env, ctx: JoinCtx) {
      const no = (key: string) => ({ ack: refused(frame.id, refusal(key)) });
      if (!game) return no('noGame');
      if (ctx.current && game.players.some((p) => p.id === ctx.current)) return no('alreadyJoined');
      const byProfile = 'profileId' in frame ? game.players.find((p) => p.profileId === frame.profileId) : undefined;
      if ('profileId' in frame && !byProfile && !profileById(frame.profileId)) return no('unknownProfile');
      if (byProfile) {
        if (ctx.claimed.has(byProfile.id)) return no('profileClaimed');
        return { ack: ok(frame.id), playerId: byProfile.id };
      }
      // After dealing only this game's unclaimed players can be claimed (decision 8).
      if (game.phase !== 'lobby' || game.ended) return no('joinClosed');
      const payload = 'profileId' in frame ? { profileId: frame.profileId } : { newProfile: frame.newProfile };
      const added = addPlayer(frame.id, payload, 'system', env, true);
      if (added.refusal) return { ack: refused(frame.id, added.refusal) };
      return { ack: ok(frame.id), playerId: added.playerId };
    },

    storedAck(id) {
      const stored = acks.get(id);
      if (stored) return stored;
      // After a restart: every applied command and every applied undo count as ok (A4).
      if (undone.includes(id) || events.some((e) => e.commandId === id)) return ok(id);
      return undefined;
    },

    runningTimer: () => (game && !game.ended && game.timer?.endsAt !== undefined ? { endsAt: game.timer.endsAt } : null),

    elapse(env: Env) {
      const t = game?.timer;
      if (!game || game.ended || t?.endsAt === undefined || t.endsAt > env.now) return;
      run(newId('timer'), { type: 'timerElapsed', payload: {} }, 'system', env);
    },

    profileOfPlayer: (playerId) => game?.players.find((p) => p.id === playerId)?.profileId ?? null,
    hasProfile: (profileId) => !!profileById(profileId) || !!game?.players.some((p) => p.profileId === profileId),
    currentAvatar: (profileId) => profileById(profileId)?.avatar ?? game?.players.find((p) => p.profileId === profileId)?.avatar ?? null,

    setPhoto(profileId, avatar, env) {
      const player = game && !game.ended ? game.players.find((p) => p.profileId === profileId) : undefined;
      if (profileById(profileId)) profiles = profiles.map((p) => (p.profileId === profileId ? { profileId, name: p.name, avatar } : p));
      else if (player) profiles = [...profiles, { profileId, name: player.name, avatar }];
      saveProfilesSafe();
      if (player) run(newId('photo'), { type: 'changeAvatar', payload: { playerId: player.id, avatar } }, 'system', env);
    },
  };
  return room;
}
