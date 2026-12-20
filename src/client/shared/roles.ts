// The client's copy of the role order and sides: player and public code may not import the engine.
// A test pins both to the engine's tables.
import type { RoleId, Side } from '../../engine/index.ts';

export type { RoleId };

export const ROLE_ORDER: readonly RoleId[] = [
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

export const ROLE_SIDE: Readonly<Record<RoleId, Side>> = {
  godfather: 'mafia',
  drLecter: 'mafia',
  joker: 'mafia',
  bodyguard: 'mafia',
  simpleMafia: 'mafia',
  doctor: 'citizen',
  detective: 'citizen',
  professional: 'citizen',
  dieHard: 'citizen',
  mayor: 'citizen',
  psychiatrist: 'citizen',
  seller: 'citizen',
  sleepwalker: 'citizen',
  simpleCitizen: 'citizen',
};
