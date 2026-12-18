// Ids (architecture "Data and event schema"). Content files check their ids against these lists.

export type PlayerId = string;
export type ProfileId = string;

export const ROLE_IDS = [
  'simpleCitizen',
  'doctor',
  'detective',
  'professional',
  'dieHard',
  'mayor',
  'psychiatrist',
  'seller',
  'sleepwalker',
  'godfather',
  'drLecter',
  'joker',
  'simpleMafia',
  'bodyguard',
] as const;
export type RoleId = (typeof ROLE_IDS)[number];

export const CARD_IDS = ['greenPath', 'redCarpet', 'beautifulMind', 'insomnia', 'dizziness', 'finalShot'] as const;
export type CardId = (typeof CARD_IDS)[number];

export const THEME_IDS = ['a', 'b', 'c'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export type Side = 'citizen' | 'mafia';

export const isRoleId = (x: unknown): x is RoleId => typeof x === 'string' && (ROLE_IDS as readonly string[]).includes(x);
export const isCardId = (x: unknown): x is CardId => typeof x === 'string' && (CARD_IDS as readonly string[]).includes(x);
export const isThemeId = (x: unknown): x is ThemeId =>
  typeof x === 'string' && (THEME_IDS as readonly string[]).includes(x);
