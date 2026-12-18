// Small helpers of the game room's own commands: server-made ids and profile names (UX9: 1 to 12 characters).
import { randomBytes } from 'node:crypto';
import { MAX_NAME } from '../../protocol/game.ts';

/** A short server-made id: a prefix and 8 hex characters (safe in file names). */
export const newId = (prefix: string): string => `${prefix}${randomBytes(4).toString('hex')}`;

/** The name trimmed with inner spaces folded, or null when it is empty or longer than 12 characters. */
export function cleanName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, ' ');
  const length = [...name].length;
  return length >= 1 && length <= MAX_NAME ? name : null;
}
