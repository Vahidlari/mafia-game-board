// Role mechanics as typed data (A2), from rules.md "Role data points". The resolver switches on action kinds
// and passives, never on role ids. Persian text lives in content/roles.json under the same ids.
import type { RoleId, Side } from './ids.ts';

export type ActionKind =
  | 'save'
  | 'saveMafia'
  | 'ask'
  | 'shoot'
  | 'inquiry'
  | 'silence'
  | 'buy'
  | 'sacrifice'
  | 'mark'
  | 'mayor';

/** The day power's action kind: day/ and night/ code find its holder by this kind, never by a role id. */
export const DAY_POWER: ActionKind = 'mayor';

export type Passive = 'readsCitizen' | 'mafiaShotShield' | 'redirectFromGodfather' | 'professionalShield' | 'finalSay';

export type Targets = 'living' | 'livingOthers' | 'livingMafia' | 'defendant' | 'none';

export type Action = {
  kind: ActionKind;
  /** Uses per game; null = every night. */
  uses: number | null;
  /** Uses on himself: null = not applicable, 0 = never, n = n times, 'markMafia' = counts as his mafia-side mark. */
  selfUses: number | null | 'markMafia';
  targets: Targets;
};

export type RoleData = {
  id: RoleId;
  side: Side;
  season: '1-3' | '4';
  /** Default night step; null = no step of its own (wakes with the mafia team, acts by day, or never). */
  nightStep: number | null;
  action: Action | null;
  passives: Passive[];
  /** Position in the fixed role order (inquiry and setup lists), from 1. */
  fixedOrder: number;
};

/** A night order slot: a role's own step or the mafia team step. */
export type NightSlot = RoleId | 'mafia';

export const FIXED_ROLE_ORDER: readonly RoleId[] = [
  'godfather',
  'drLecter',
  'joker',
  'bodyguard',
  'simpleMafia',
  'doctor',
  'detective',
  'professional',
  'dieHard',
  'mayor',
  'psychiatrist',
  'seller',
  'sleepwalker',
  'simpleCitizen',
];

/** Default night call order; the card drawer stays the fixed first step (S7). */
export const DEFAULT_NIGHT_ORDER: readonly NightSlot[] = [
  'sleepwalker',
  'mafia',
  'drLecter',
  'joker',
  'psychiatrist',
  'seller',
  'doctor',
  'detective',
  'professional',
  'dieHard',
];

const order = (id: RoleId) => FIXED_ROLE_ORDER.indexOf(id) + 1;

const role = (
  id: RoleId,
  side: Side,
  nightStep: number | null,
  action: Action | null,
  passives: Passive[] = [],
  season: '1-3' | '4' = '1-3',
): RoleData => ({ id, side, season, nightStep, action, passives, fixedOrder: order(id) });

export const ROLES: Readonly<Record<RoleId, RoleData>> = {
  simpleCitizen: role('simpleCitizen', 'citizen', null, null),
  doctor: role('doctor', 'citizen', 7, { kind: 'save', uses: null, selfUses: 1, targets: 'living' }),
  detective: role('detective', 'citizen', 8, { kind: 'ask', uses: null, selfUses: 0, targets: 'livingOthers' }),
  professional: role('professional', 'citizen', 9, { kind: 'shoot', uses: null, selfUses: 0, targets: 'livingOthers' }),
  dieHard: role('dieHard', 'citizen', 10, { kind: 'inquiry', uses: 2, selfUses: null, targets: 'none' }, ['mafiaShotShield']),
  mayor: role('mayor', 'citizen', null, { kind: 'mayor', uses: 1, selfUses: null, targets: 'defendant' }),
  psychiatrist: role('psychiatrist', 'citizen', 5, { kind: 'silence', uses: 2, selfUses: 0, targets: 'livingOthers' }),
  seller: role('seller', 'citizen', 6, { kind: 'buy', uses: 1, selfUses: 0, targets: 'livingOthers' }, [], '4'),
  sleepwalker: role('sleepwalker', 'citizen', 1, { kind: 'sacrifice', uses: 1, selfUses: null, targets: 'none' }, [], '4'),
  godfather: role('godfather', 'mafia', null, null, ['readsCitizen', 'finalSay']),
  drLecter: role('drLecter', 'mafia', 3, { kind: 'saveMafia', uses: null, selfUses: 1, targets: 'livingMafia' }),
  joker: role('joker', 'mafia', 4, { kind: 'mark', uses: 2, selfUses: 'markMafia', targets: 'living' }),
  simpleMafia: role('simpleMafia', 'mafia', null, null),
  bodyguard: role('bodyguard', 'mafia', null, null, ['redirectFromGodfather', 'professionalShield'], '4'),
};

export const sideOf = (id: RoleId): Side => ROLES[id].side;

/** Simple roles may appear any number of times; every other role at most once (R32). */
export const isSpecial = (id: RoleId) => id !== 'simpleCitizen' && id !== 'simpleMafia';

export const byFixedOrder = (a: RoleId, b: RoleId) => ROLES[a].fixedOrder - ROLES[b].fixedOrder;
