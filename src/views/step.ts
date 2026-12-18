// The step key a God command's `at` must name (S8 decision 7). Taps within one step queue; a tap made on an
// earlier step is refused `stale`.
import type { Game } from '../engine/index.ts';

export function stepAt(game: Game | null): string {
  if (!game) return 'none';
  const g = game.id;
  if (game.ended) return `${g}:ended`;
  switch (game.phase) {
    case 'lobby':
    case 'dealt':
      return `${g}:${game.phase}`;
    case 'night':
      return `${g}:night:${game.night?.n ?? 0}:${game.night?.cursor ?? 0}`;
    case 'morning':
      return `${g}:morning:${game.night?.n ?? 0}`;
    case 'day': {
      const d = game.day;
      return `${g}:day:${d?.n ?? 0}:${d?.stage ?? '-'}:${d?.speaker ?? '-'}:${d?.vote?.id ?? '-'}`;
    }
  }
}
