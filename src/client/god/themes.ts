import type { ThemeId } from './types.ts';

export const THEMES: readonly ThemeId[] = ['a', 'b', 'c'];
/** Themes whose layouts exist. */
export const isBuilt = (theme: ThemeId): boolean => theme === 'a' || theme === 'b' || theme === 'c';
