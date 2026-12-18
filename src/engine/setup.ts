// Setup: default settings, the deal list and R32 validation.
import type { RoleId } from './ids.ts';
import { DEFAULT_NIGHT_ORDER, byFixedOrder, isSpecial, sideOf } from './roles.ts';
import type { Game, Reason, Settings } from './types.ts';

export const MIN_PLAYERS = 6;
export const MAX_PLAYERS = 20;

/** Spec 3's 12-player list; rules.md R26 timers; R24 open accusation votes; every card on (R16). */
export const DEFAULT_SETTINGS: Settings = {
  roleList: ['godfather', 'drLecter', 'simpleMafia', 'simpleMafia', 'doctor', 'detective', 'professional', 'dieHard', 'mayor', 'psychiatrist'],
  dealing: 'auto',
  nightOrder: [...DEFAULT_NIGHT_ORDER],
  firstNight: 'intro',
  cards: ['greenPath', 'redCarpet', 'beautifulMind', 'insomnia', 'dizziness', 'finalShot'],
  timersSec: { long: 60, challenge: 30, defense: 60 },
  accusationVisibility: 'open',
  fastMode: false,
};

export const mergeSettings = (settings: Settings, patch: Partial<Settings>): Settings => ({
  ...settings,
  ...patch,
  timersSec: { ...settings.timersSec, ...(patch.timersSec ?? {}) },
});

export const suggestedMafia = (players: number) => Math.floor(players / 3);

/** The roles dealt to n players: the role list, then Simple citizens for the remaining seats. */
export const dealList = (settings: Settings, players: number): RoleId[] => [
  ...settings.roleList,
  ...Array.from({ length: Math.max(0, players - settings.roleList.length) }, () => 'simpleCitizen' as const),
];

export const mafiaCount = (settings: Settings) => settings.roleList.filter((r) => sideOf(r) === 'mafia').length;

/** R32: refusals (setup cannot finish) in a fixed order, and warnings. */
export function validateSetup(state: Game, settings: Settings = state.settings): { refusals: Reason[]; warnings: Reason[] } {
  const players = state.players.length;
  const mafia = mafiaCount(settings);
  const citizens = players - mafia;
  const has = (r: RoleId) => settings.roleList.includes(r);
  const refusals: Reason[] = [];
  const warnings: Reason[] = [];

  if (players < MIN_PLAYERS) refusals.push({ key: 'tooFewPlayers', params: { min: MIN_PLAYERS, players } });
  if (players > MAX_PLAYERS) refusals.push({ key: 'tooManyPlayers', params: { max: MAX_PLAYERS, players } });
  if (mafia === 0) refusals.push({ key: 'noMafia' });
  else if (mafia >= citizens) refusals.push({ key: 'mafiaNotFewer', params: { mafia, citizens } });
  const twice = [...new Set(settings.roleList)]
    .filter((r) => isSpecial(r) && settings.roleList.filter((x) => x === r).length > 1)
    .sort(byFixedOrder);
  for (const role of twice) refusals.push({ key: 'roleTwice', params: { role } });
  if (settings.roleList.length > players) {
    refusals.push({ key: 'tooManyRoles', params: { roles: settings.roleList.length, players } });
  }
  if (settings.nightOrder.indexOf('detective') < settings.nightOrder.indexOf('joker')) {
    refusals.push({ key: 'detectiveBeforeJoker' });
  }

  const suggested = suggestedMafia(players);
  if (Math.abs(mafia - suggested) >= 2) warnings.push({ key: 'mafiaSuggestion', params: { suggested, players } });
  if (has('bodyguard') && !has('godfather')) warnings.push({ key: 'bodyguardWithoutGodfather' });
  if (has('joker') && !has('detective')) warnings.push({ key: 'jokerWithoutDetective' });
  if (has('drLecter') && !has('professional')) warnings.push({ key: 'lecterWithoutProfessional' });

  return { refusals, warnings };
}
