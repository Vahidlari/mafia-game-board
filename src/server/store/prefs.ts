// data/prefs.json { lastTheme } (UX13): the theme pre-selected for the next game; the very first game gets B.
import { isThemeId, type ThemeId } from '../../engine/index.ts';
import { readJson, writeJsonAtomic } from './json.ts';

export type Prefs = { lastTheme: ThemeId };
export const DEFAULT_THEME: ThemeId = 'b';

export function loadPrefs(file: string): Prefs {
  try {
    const raw = readJson(file) as { lastTheme?: unknown } | undefined;
    return { lastTheme: isThemeId(raw?.lastTheme) ? raw.lastTheme : DEFAULT_THEME };
  } catch {
    return { lastTheme: DEFAULT_THEME };
  }
}

export function savePrefs(file: string, prefs: Prefs): void {
  writeJsonAtomic(file, { lastTheme: prefs.lastTheme });
}
