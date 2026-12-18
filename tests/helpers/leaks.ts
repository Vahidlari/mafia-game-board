// Leak detectors for player and public views (S8): role ids, sides and secret keys. Each returns the paths it
// flags; an empty list means the view passes. They read only the serialized view, never how it was built.
import { isRoleId, roleOf, type Game, type RoleId } from '../../src/engine/index.ts';

/** Keys that must never appear in a player or public view, at any depth. */
export const SECRET_KEYS = [
  'role',
  'roleList',
  'nightOrder',
  'settings',
  'dizzy',
  'dizzyUntil',
  'shield',
  'shieldBroken',
  'uses',
  'bought',
  'silencedDay',
  'inputs',
  'marks',
  'steps',
  'script',
  'lines',
  'effects',
  'overrides',
  'fakeWakePausesMs',
  'confirmed',
  'deck',
  'drawn',
  'lastMoves',
  'choice',
  'redIndex',
  'counts',
  'mayor',
  'effective',
  'spent',
  'uncounted',
  'winHint',
  'inquiryLists',
  'publicRoles',
  'chips',
  'log',
  'events',
  'step',
  'pairRequests',
  'token',
  'commandId',
  'actor',
  'seq',
  'hasPhone',
] as const;

/** What a view may hold about roles: the owner's role (players), the public roles, and every role after the end. */
export type Allowed = { own: RoleId | null; publicRoles: Record<string, RoleId>; all: Record<string, RoleId> | null };

/** The roles a client may see in a game, as God's state says. `playerId` null = the public screen. */
export function allowedIn(game: Game | null, playerId: string | null): Allowed {
  if (!game) return { own: null, publicRoles: {}, all: null };
  const all: Record<string, RoleId> = {};
  for (const p of game.players) {
    const r = roleOf(game, p.id);
    if (r) all[p.id] = r;
  }
  return {
    own: playerId ? (roleOf(game, playerId) ?? null) : null,
    publicRoles: { ...game.publicRoles },
    all: game.ended ? all : null,
  };
}

type Node = unknown;
const isObj = (x: Node): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/**
 * Role-id strings anywhere outside `ownRole`, `publicRole` and a published inquiry entry, or not allowed there:
 * `ownRole` must be the owner's role; a roster `publicRole` must be that player's public role (or, after the end,
 * his role).
 */
export function roleLeaks(view: unknown, allowed: Allowed): string[] {
  const out: string[] = [];
  const walk = (node: Node, path: string, parent: Record<string, unknown> | null, key: string | null) => {
    if (typeof node === 'string') {
      if (!isRoleId(node)) return;
      if (key === 'ownRole') {
        if (node !== allowed.own) out.push(`${path}: ownRole ${node} is not the owner's role`);
        return;
      }
      if (key === 'publicRole') {
        const id = parent && typeof parent.id === 'string' ? parent.id : '';
        const expected = allowed.publicRoles[id] ?? allowed.all?.[id];
        if (node !== expected) out.push(`${path}: publicRole ${node} of ${id} is not public`);
        return;
      }
      out.push(`${path}: role ${node}`);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((v, i) => walk(v, `${path}[${i}]`, parent, key));
      return;
    }
    if (!isObj(node)) return;
    for (const [k, v] of Object.entries(node)) {
      // A published inquiry entry lists roles without names (R28).
      if (k === 'roles' && node.item === 'inquiry') {
        if (!Array.isArray(v) || !v.every(isRoleId)) out.push(`${path}.roles: not a role list`);
        continue;
      }
      walk(v, `${path}.${k}`, node, k);
    }
  };
  walk(view, '$', null, null);
  return out;
}

/** `'mafia'` or `'citizen'` values before the end. */
export function sideLeaks(view: unknown, ended: boolean): string[] {
  if (ended) return [];
  const out: string[] = [];
  const walk = (node: Node, path: string) => {
    if (node === 'mafia' || node === 'citizen') out.push(`${path}: side ${node}`);
    else if (Array.isArray(node)) node.forEach((v, i) => walk(v, `${path}[${i}]`));
    else if (isObj(node)) for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`);
  };
  walk(view, '$');
  return out;
}

/** Any secret key, at any depth. */
export function secretKeys(view: unknown): string[] {
  const out: string[] = [];
  const secret = new Set<string>(SECRET_KEYS);
  const walk = (node: Node, path: string) => {
    if (Array.isArray(node)) node.forEach((v, i) => walk(v, `${path}[${i}]`));
    else if (isObj(node)) {
      for (const [k, v] of Object.entries(node)) {
        if (secret.has(k)) out.push(`${path}.${k}: secret key`);
        walk(v, `${path}.${k}`);
      }
    }
  };
  walk(view, '$');
  return out;
}

/** Every check at once, against God's state at that moment. */
export function leaks(view: unknown, game: Game | null, playerId: string | null): string[] {
  return [...roleLeaks(view, allowedIn(game, playerId)), ...sideLeaks(view, !!game?.ended), ...secretKeys(view)];
}
